use std::collections::HashSet;
use std::sync::OnceLock;

use chrono::{DateTime, Utc};
use regex::Regex;
use serde::de::DeserializeOwned;
use serde_json::Value;
use unicode_normalization::UnicodeNormalization;
use unicode_segmentation::UnicodeSegmentation;

use crate::contract::{
    ActivityOutcome, AppliedOutcome, CompletionReceipt, GameState, SaveEnvelope, TimedActivity,
    TransitionKind, MAX_JSON_DEPTH, MAX_LEDGER_ENTRIES, MAX_RECEIPTS, MAX_SAFE_INTEGER,
    MAX_SAVE_BYTES, SCHEMA_VERSION,
};

const ABILITY_KEYS: [&str; 10] = [
    "velocity",
    "control",
    "movement",
    "pitcherFielding",
    "pitchingStamina",
    "contact",
    "power",
    "fielding",
    "throwing",
    "speed",
];
const CONDITION_KEYS: [&str; 3] = ["health", "mood", "energy"];
const PROTOTYPE_VALUE_MIN: i64 = 0;
const PROTOTYPE_VALUE_MAX: i64 = 100;

// Current-schema allowlists are deliberately data-only boundary metadata. They
// validate identifiers and versions supplied by the webview without teaching
// Rust any duration, eligibility, reward, cost, or clamping formula.
const SCHEMA_V1_BODY_PRESET_IDS: [&str; 2] = ["body.preset-rookie", "body.preset-veteran"];
const SCHEMA_V1_BODY_TYPE_IDS: [&str; 2] = ["body.type-compact", "body.type-tall"];
const SCHEMA_V1_COLOR_IDS: [&str; 3] = ["color.sunset", "color.sky", "color.field"];
const SCHEMA_V1_HAIR_IDS: [&str; 3] = ["hair.short-side-part", "hair.curly-crop", "hair.ponytail"];
const SCHEMA_V1_FACE_IDS: [&str; 2] = ["face.cheerful", "face.calm"];
const SCHEMA_V1_EYES_IDS: [&str; 2] = ["eyes.round", "eyes.keen"];
const SCHEMA_V1_LIPS_IDS: [&str; 2] = ["lips.smile", "lips.neutral"];
const SCHEMA_V1_JERSEY_IDS: [&str; 2] = ["costume.jersey-home", "costume.jersey-away"];
const SCHEMA_V1_CAP_IDS: [&str; 2] = ["costume.cap-navy", "costume.cap-none"];
const SCHEMA_V1_HANDHELD_IDS: [&str; 3] = [
    "costume.handheld-glove",
    "costume.handheld-ball",
    "costume.handheld-none",
];

#[derive(Clone, Copy)]
struct ActivityDefinitionV1 {
    id: &'static str,
    kind: crate::contract::TimedActivityKind,
    version: u32,
    presentation_id: &'static str,
}

const SCHEMA_V1_ACTIVITY_DEFINITIONS: [ActivityDefinitionV1; 6] = [
    ActivityDefinitionV1 {
        id: "bullpen-pitching",
        kind: crate::contract::TimedActivityKind::Training,
        version: 1,
        presentation_id: "result.bullpen",
    },
    ActivityDefinitionV1 {
        id: "tee-batting",
        kind: crate::contract::TimedActivityKind::Training,
        version: 1,
        presentation_id: "result.tee",
    },
    ActivityDefinitionV1 {
        id: "fungo-drill",
        kind: crate::contract::TimedActivityKind::Training,
        version: 1,
        presentation_id: "result.fungo",
    },
    ActivityDefinitionV1 {
        id: "conditioning",
        kind: crate::contract::TimedActivityKind::Training,
        version: 1,
        presentation_id: "result.conditioning",
    },
    ActivityDefinitionV1 {
        id: "care-play",
        kind: crate::contract::TimedActivityKind::Play,
        version: 1,
        presentation_id: "result.play",
    },
    ActivityDefinitionV1 {
        id: "care-rest",
        kind: crate::contract::TimedActivityKind::Rest,
        version: 1,
        presentation_id: "result.rest",
    },
];

#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum ValidationError {
    Size,
    Depth,
    Shape,
    NewerSchema(u32),
}

pub fn decode_bounded<T: DeserializeOwned>(value: Value) -> Result<T, ValidationError> {
    let bytes = serde_json::to_vec(&value).map_err(|_| ValidationError::Shape)?;
    validate_preparse(&bytes)?;
    serde_json::from_value(value).map_err(|_| ValidationError::Shape)
}

pub fn decode_save(bytes: &[u8]) -> Result<SaveEnvelope, ValidationError> {
    validate_preparse(bytes)?;
    let value: Value = serde_json::from_slice(bytes).map_err(|_| ValidationError::Shape)?;
    if let Some(version) = value.get("schemaVersion").and_then(Value::as_u64) {
        if version > u64::from(SCHEMA_VERSION) {
            return Err(ValidationError::NewerSchema(
                u32::try_from(version).unwrap_or(u32::MAX),
            ));
        }
    }
    let envelope: SaveEnvelope =
        serde_json::from_value(value).map_err(|_| ValidationError::Shape)?;
    validate_envelope(&envelope)?;
    Ok(envelope)
}

pub fn validate_serialized_save(envelope: &SaveEnvelope) -> Result<Vec<u8>, ValidationError> {
    validate_envelope(envelope)?;
    let bytes = serde_json::to_vec(envelope).map_err(|_| ValidationError::Shape)?;
    validate_preparse(&bytes)?;
    Ok(bytes)
}

pub fn validate_preparse(bytes: &[u8]) -> Result<(), ValidationError> {
    if bytes.len() > MAX_SAVE_BYTES {
        return Err(ValidationError::Size);
    }
    if json_depth(bytes)? > MAX_JSON_DEPTH {
        return Err(ValidationError::Depth);
    }
    Ok(())
}

pub fn json_depth(bytes: &[u8]) -> Result<usize, ValidationError> {
    let mut depth = 0usize;
    let mut maximum = 0usize;
    let mut in_string = false;
    let mut escaped = false;

    for byte in bytes {
        if in_string {
            if escaped {
                escaped = false;
            } else if *byte == b'\\' {
                escaped = true;
            } else if *byte == b'"' {
                in_string = false;
            }
            continue;
        }

        match *byte {
            b'"' => in_string = true,
            b'{' | b'[' => {
                depth = depth.checked_add(1).ok_or(ValidationError::Depth)?;
                maximum = maximum.max(depth);
            }
            b'}' | b']' => {
                depth = depth.checked_sub(1).ok_or(ValidationError::Shape)?;
            }
            _ => {}
        }
    }

    if in_string || depth != 0 {
        return Err(ValidationError::Shape);
    }
    Ok(maximum)
}

pub fn normalize_game_names(game: &mut GameState) {
    if let Some(pet) = game.pet.as_mut() {
        pet.name = pet.name.nfc().collect::<String>().trim().to_owned();
    }
}

pub fn validate_envelope(envelope: &SaveEnvelope) -> Result<(), ValidationError> {
    if envelope.schema_version != SCHEMA_VERSION
        || envelope.revision > MAX_SAFE_INTEGER
        || envelope.ledger_floor_revision > envelope.revision
        || envelope.commit_ledger.len() > MAX_LEDGER_ENTRIES
    {
        return Err(ValidationError::Shape);
    }
    parse_utc(&envelope.written_at)?;
    validate_game(&envelope.game, false)?;

    let mut transition_ids = HashSet::new();
    for entry in &envelope.commit_ledger {
        validate_stable_id(&entry.transition_id)?;
        if !transition_ids.insert(entry.transition_id.as_str())
            || entry.revision > envelope.revision
            || entry.committed.revision != entry.revision
            || !is_lower_hex_64(&entry.request_digest)
        {
            return Err(ValidationError::Shape);
        }
        if let Some(subject) = entry.subject_activity_id.as_deref() {
            validate_stable_id(subject)?;
        }
        parse_utc(&entry.committed.written_at)?;
        validate_game(&entry.committed.game, false)?;
        if let Some(outcome) = &entry.committed.outcome {
            validate_applied_outcome(outcome)?;
        }

        if entry_is_required_pinned(
            entry.kind,
            entry.subject_activity_id.as_deref(),
            &envelope.game,
        ) && !entry.pinned
        {
            return Err(ValidationError::Shape);
        }
    }
    Ok(())
}

pub fn validate_game(
    game: &GameState,
    allow_one_receipt_overage: bool,
) -> Result<(), ValidationError> {
    let max_receipts = MAX_RECEIPTS + if allow_one_receipt_overage { 1 } else { 0 };
    if game.completion_receipts.len() > max_receipts {
        return Err(ValidationError::Shape);
    }

    if let Some(pet) = &game.pet {
        validate_stable_id(&pet.id)?;
        validate_pet_name(&pet.name)?;
        validate_known_id(&pet.appearance.body_preset_id, &SCHEMA_V1_BODY_PRESET_IDS)?;
        validate_known_id(&pet.appearance.body_type_id, &SCHEMA_V1_BODY_TYPE_IDS)?;
        validate_known_id(&pet.appearance.color_id, &SCHEMA_V1_COLOR_IDS)?;
        validate_known_id(&pet.appearance.hair_id, &SCHEMA_V1_HAIR_IDS)?;
        validate_known_id(&pet.appearance.face_id, &SCHEMA_V1_FACE_IDS)?;
        validate_known_id(&pet.appearance.eyes_id, &SCHEMA_V1_EYES_IDS)?;
        validate_known_id(&pet.appearance.lips_id, &SCHEMA_V1_LIPS_IDS)?;
        validate_costume_slots(&pet.appearance.costume_slots)?;
        for value in [
            pet.conditions.health,
            pet.conditions.mood,
            pet.conditions.energy,
            pet.abilities.pitching.velocity,
            pet.abilities.pitching.control,
            pet.abilities.pitching.movement,
            pet.abilities.pitching.pitcher_fielding,
            pet.abilities.pitching.pitching_stamina,
            pet.abilities.position_player.contact,
            pet.abilities.position_player.power,
            pet.abilities.position_player.fielding,
            pet.abilities.position_player.throwing,
            pet.abilities.position_player.speed,
        ] {
            validate_prototype_value(value)?;
        }
    }

    if let Some(activity) = &game.active_activity {
        if game.pet.is_none() {
            return Err(ValidationError::Shape);
        }
        validate_activity(activity)?;
    }
    if game.pet.is_none() && !game.completion_receipts.is_empty() {
        return Err(ValidationError::Shape);
    }

    let mut receipt_ids = HashSet::new();
    for receipt in &game.completion_receipts {
        validate_receipt(receipt)?;
        if !receipt_ids.insert(receipt.activity_id.as_str()) {
            return Err(ValidationError::Shape);
        }
    }
    if let Some(activity) = &game.active_activity {
        if receipt_ids.contains(activity.id.as_str()) {
            return Err(ValidationError::Shape);
        }
    }
    Ok(())
}

fn validate_activity(activity: &TimedActivity) -> Result<(), ValidationError> {
    validate_stable_id(&activity.id)?;
    let Some(definition) = SCHEMA_V1_ACTIVITY_DEFINITIONS
        .iter()
        .find(|definition| definition.id == activity.definition_id)
    else {
        return Err(ValidationError::Shape);
    };
    if definition.kind != activity.kind
        || definition.version != activity.definition_version
        || definition.presentation_id != activity.planned_outcome.presentation_id
    {
        return Err(ValidationError::Shape);
    }
    let started_at = parse_utc(&activity.started_at)?;
    let completes_at = parse_utc(&activity.completes_at)?;
    if completes_at < started_at {
        return Err(ValidationError::Shape);
    }
    validate_activity_outcome(&activity.planned_outcome)
}

fn validate_receipt(receipt: &CompletionReceipt) -> Result<(), ValidationError> {
    validate_stable_id(&receipt.activity_id)?;
    let Some(definition) = SCHEMA_V1_ACTIVITY_DEFINITIONS
        .iter()
        .find(|definition| definition.id == receipt.definition_id)
    else {
        return Err(ValidationError::Shape);
    };
    if definition.presentation_id != receipt.outcome.requested.presentation_id {
        return Err(ValidationError::Shape);
    }
    let resolved_at = parse_utc(&receipt.resolved_at)?;
    if let Some(acknowledged_at) = &receipt.acknowledged_at {
        if parse_utc(acknowledged_at)? < resolved_at {
            return Err(ValidationError::Shape);
        }
    }
    validate_applied_outcome(&receipt.outcome)
}

fn validate_activity_outcome(outcome: &ActivityOutcome) -> Result<(), ValidationError> {
    validate_delta_map(&outcome.ability_deltas, &ABILITY_KEYS)?;
    validate_delta_map(&outcome.condition_deltas, &CONDITION_KEYS)?;
    validate_presentation_id(&outcome.presentation_id)
}

fn validate_applied_outcome(outcome: &AppliedOutcome) -> Result<(), ValidationError> {
    validate_activity_outcome(&outcome.requested)?;
    validate_delta_map(&outcome.applied_ability_deltas, &ABILITY_KEYS)?;
    validate_delta_map(&outcome.applied_condition_deltas, &CONDITION_KEYS)?;
    if outcome.capped_keys.len() > 13 {
        return Err(ValidationError::Shape);
    }
    let mut unique = HashSet::new();
    for key in &outcome.capped_keys {
        if !ABILITY_KEYS.contains(&key.as_str()) && !CONDITION_KEYS.contains(&key.as_str()) {
            return Err(ValidationError::Shape);
        }
        if !unique.insert(key.as_str()) {
            return Err(ValidationError::Shape);
        }
    }
    Ok(())
}

fn validate_delta_map(
    map: &std::collections::BTreeMap<String, i64>,
    known: &[&str],
) -> Result<(), ValidationError> {
    for (key, value) in map {
        if !known.contains(&key.as_str()) {
            return Err(ValidationError::Shape);
        }
        validate_safe_integer(*value)?;
    }
    Ok(())
}

fn validate_safe_integer(value: i64) -> Result<(), ValidationError> {
    if value.unsigned_abs() > MAX_SAFE_INTEGER {
        return Err(ValidationError::Shape);
    }
    Ok(())
}

pub fn validate_stable_id(value: &str) -> Result<(), ValidationError> {
    static PATTERN: OnceLock<Regex> = OnceLock::new();
    let pattern = PATTERN.get_or_init(|| Regex::new(r"^[a-z0-9][a-z0-9._-]{0,63}$").unwrap());
    if pattern.is_match(value) {
        Ok(())
    } else {
        Err(ValidationError::Shape)
    }
}

fn validate_presentation_id(value: &str) -> Result<(), ValidationError> {
    static PATTERN: OnceLock<Regex> = OnceLock::new();
    let pattern = PATTERN.get_or_init(|| Regex::new(r"^[a-z0-9][a-z0-9._-]{0,127}$").unwrap());
    if pattern.is_match(value) {
        Ok(())
    } else {
        Err(ValidationError::Shape)
    }
}

fn validate_known_id(value: &str, known: &[&str]) -> Result<(), ValidationError> {
    validate_stable_id(value)?;
    if known.contains(&value) {
        Ok(())
    } else {
        Err(ValidationError::Shape)
    }
}

fn validate_costume_slots(
    slots: &std::collections::BTreeMap<String, Option<String>>,
) -> Result<(), ValidationError> {
    if slots.len() > 3 {
        return Err(ValidationError::Shape);
    }
    for (slot, item) in slots {
        let known = match slot.as_str() {
            "jersey" => &SCHEMA_V1_JERSEY_IDS[..],
            "cap" => &SCHEMA_V1_CAP_IDS[..],
            "handheld" => &SCHEMA_V1_HANDHELD_IDS[..],
            _ => return Err(ValidationError::Shape),
        };
        if let Some(item) = item {
            validate_known_id(item, known)?;
        }
    }
    Ok(())
}

fn validate_prototype_value(value: i64) -> Result<(), ValidationError> {
    if (PROTOTYPE_VALUE_MIN..=PROTOTYPE_VALUE_MAX).contains(&value) {
        Ok(())
    } else {
        Err(ValidationError::Shape)
    }
}

fn validate_pet_name(value: &str) -> Result<(), ValidationError> {
    static PATTERN: OnceLock<Regex> = OnceLock::new();
    let pattern =
        PATTERN.get_or_init(|| Regex::new(r"^[\p{L}\p{Nd}]+(?:[ '-][\p{L}\p{Nd}]+)*$").unwrap());
    let canonical = value.nfc().collect::<String>();
    let graphemes = UnicodeSegmentation::graphemes(value, true).count();
    if canonical != value
        || value.trim() != value
        || graphemes == 0
        || graphemes > 20
        || value.len() > 80
        || !pattern.is_match(value)
    {
        Err(ValidationError::Shape)
    } else {
        Ok(())
    }
}

pub fn parse_utc(value: &str) -> Result<DateTime<Utc>, ValidationError> {
    static PATTERN: OnceLock<Regex> = OnceLock::new();
    let pattern = PATTERN.get_or_init(|| {
        Regex::new(
            r"^\d{4}-(?:0[1-9]|1[0-2])-(?:0[1-9]|[12]\d|3[01])T(?:[01]\d|2[0-3]):[0-5]\d:[0-5]\d(?:\.\d{3})?Z$",
        )
        .unwrap()
    });
    if !pattern.is_match(value) {
        return Err(ValidationError::Shape);
    }
    DateTime::parse_from_rfc3339(value)
        .map(|date| date.with_timezone(&Utc))
        .map_err(|_| ValidationError::Shape)
}

fn is_lower_hex_64(value: &str) -> bool {
    value.len() == 64
        && value
            .bytes()
            .all(|byte| byte.is_ascii_digit() || (b'a'..=b'f').contains(&byte))
}

pub fn entry_is_required_pinned(
    kind: TransitionKind,
    subject_activity_id: Option<&str>,
    game: &GameState,
) -> bool {
    let Some(subject) = subject_activity_id else {
        return false;
    };
    match kind {
        TransitionKind::StartActivity => game
            .active_activity
            .as_ref()
            .is_some_and(|activity| activity.id == subject),
        TransitionKind::ResolveActivity => game
            .completion_receipts
            .iter()
            .any(|receipt| receipt.activity_id == subject && receipt.acknowledged_at.is_none()),
        _ => false,
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use std::collections::BTreeMap;
    use std::fs;
    use std::path::Path;

    fn valid_fixture(name: &str) -> SaveEnvelope {
        let path = Path::new(env!("CARGO_MANIFEST_DIR"))
            .parent()
            .unwrap()
            .join("docs/contracts/save/fixtures/v1/valid")
            .join(name);
        decode_save(&fs::read(path).unwrap()).unwrap()
    }

    #[test]
    fn depth_scanner_ignores_delimiters_inside_strings() {
        assert_eq!(json_depth(br#"{"text":"[[{","nested":[{}]}"#), Ok(3));
        assert_eq!(json_depth(br#"{"broken":[]"#), Err(ValidationError::Shape));
    }

    #[test]
    fn strict_utc_accepts_only_canonical_z_form() {
        assert!(parse_utc("2030-01-01T00:00:00Z").is_ok());
        assert!(parse_utc("2030-01-01T00:00:00.000Z").is_ok());
        assert!(parse_utc("2030-01-01T00:00:00+00:00").is_err());
        assert!(parse_utc("2030-02-30T00:00:00Z").is_err());
    }

    #[test]
    fn size_guard_runs_before_json_parsing() {
        let oversized = vec![b' '; MAX_SAVE_BYTES + 1];
        assert_eq!(validate_preparse(&oversized), Err(ValidationError::Size));
    }

    #[test]
    fn current_schema_accepts_only_manifest_ids_and_prototype_values() {
        let valid = valid_fixture("bounds-min.json");
        assert!(validate_envelope(&valid).is_ok());

        let mut unknown_base = valid.clone();
        unknown_base.game.pet.as_mut().unwrap().appearance.color_id = "color.unknown".into();
        assert_eq!(
            validate_envelope(&unknown_base),
            Err(ValidationError::Shape)
        );

        let mut unknown_slot = valid.clone();
        unknown_slot
            .game
            .pet
            .as_mut()
            .unwrap()
            .appearance
            .costume_slots
            .insert("mask".into(), None);
        assert_eq!(
            validate_envelope(&unknown_slot),
            Err(ValidationError::Shape)
        );

        for invalid_value in [-1, 101] {
            let mut out_of_bounds = valid.clone();
            out_of_bounds.game.pet.as_mut().unwrap().conditions.health = invalid_value;
            assert_eq!(
                validate_envelope(&out_of_bounds),
                Err(ValidationError::Shape)
            );
        }
    }

    #[test]
    fn current_schema_accepts_only_versioned_activity_and_presentation_ids() {
        let valid = valid_fixture("bounds-min.json");
        let activity = TimedActivity {
            id: "activity-1".into(),
            kind: crate::contract::TimedActivityKind::Training,
            definition_id: "tee-batting".into(),
            definition_version: 1,
            started_at: "2030-01-01T00:00:00.000Z".into(),
            completes_at: "2030-01-01T00:00:30.000Z".into(),
            planned_outcome: ActivityOutcome {
                ability_deltas: BTreeMap::new(),
                condition_deltas: BTreeMap::new(),
                presentation_id: "result.tee".into(),
            },
        };

        let mut accepted = valid.clone();
        accepted.game.active_activity = Some(activity.clone());
        assert!(validate_envelope(&accepted).is_ok());

        let mut wrong_version = accepted.clone();
        wrong_version
            .game
            .active_activity
            .as_mut()
            .unwrap()
            .definition_version = 2;
        assert_eq!(
            validate_envelope(&wrong_version),
            Err(ValidationError::Shape)
        );

        let mut wrong_kind = accepted.clone();
        wrong_kind.game.active_activity.as_mut().unwrap().kind =
            crate::contract::TimedActivityKind::Rest;
        assert_eq!(validate_envelope(&wrong_kind), Err(ValidationError::Shape));

        let mut unknown_definition = accepted.clone();
        unknown_definition
            .game
            .active_activity
            .as_mut()
            .unwrap()
            .definition_id = "unknown-training".into();
        assert_eq!(
            validate_envelope(&unknown_definition),
            Err(ValidationError::Shape)
        );

        let mut unknown_presentation = accepted;
        unknown_presentation
            .game
            .active_activity
            .as_mut()
            .unwrap()
            .planned_outcome
            .presentation_id = "result.unknown".into();
        assert_eq!(
            validate_envelope(&unknown_presentation),
            Err(ValidationError::Shape)
        );

        let receipt = valid_fixture("capped-outcome.json");
        assert!(validate_envelope(&receipt).is_ok());
        let mut receipt_with_unknown_presentation = receipt;
        receipt_with_unknown_presentation.game.completion_receipts[0]
            .outcome
            .requested
            .presentation_id = "result.unknown".into();
        assert_eq!(
            validate_envelope(&receipt_with_unknown_presentation),
            Err(ValidationError::Shape)
        );
    }
}
