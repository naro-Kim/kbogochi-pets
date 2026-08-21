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
        validate_stable_id(&pet.appearance.body_preset_id)?;
        validate_stable_id(&pet.appearance.body_type_id)?;
        validate_stable_id(&pet.appearance.color_id)?;
        validate_stable_id(&pet.appearance.hair_id)?;
        validate_stable_id(&pet.appearance.face_id)?;
        validate_stable_id(&pet.appearance.eyes_id)?;
        validate_stable_id(&pet.appearance.lips_id)?;
        if pet.appearance.costume_slots.len() > 16 {
            return Err(ValidationError::Shape);
        }
        for (slot, item) in &pet.appearance.costume_slots {
            validate_stable_id(slot)?;
            if let Some(item) = item {
                validate_stable_id(item)?;
            }
        }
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
            validate_safe_integer(value)?;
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
    validate_stable_id(&activity.definition_id)?;
    if activity.definition_version == 0 || activity.definition_version > i32::MAX as u32 {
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
    validate_stable_id(&receipt.definition_id)?;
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
}
