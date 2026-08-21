use std::cmp::Ordering;
use std::fs::{self, File, OpenOptions};
use std::io::{self, Read, Write};
use std::path::{Path, PathBuf};
use std::sync::Arc;

use chrono::{DateTime, SecondsFormat, Utc};
use sha2::{Digest, Sha256};

use crate::contract::{
    AppliedOutcome, CapacityResource, CommitLedgerEntry, CommitTransitionRequest,
    CommitTransitionResponse, CommittedTransitionResult, GameState, LoadSaveResponse,
    PreconditionFailureReason, RecoverySource, ResetSaveRequest, ResetSaveResponse, SaveEnvelope,
    TransitionKind, CONTRACT_VERSION, MAX_LEDGER_ENTRIES, MAX_RECEIPTS, MAX_SAFE_INTEGER,
    MAX_SAVE_BYTES, SCHEMA_VERSION,
};
use crate::validation::{
    decode_save, entry_is_required_pinned, normalize_game_names, parse_utc, validate_game,
    validate_serialized_save, validate_stable_id, ValidationError,
};

const PRIMARY_FILE: &str = "kbogochi-save.json";
const TEMPORARY_FILE: &str = "kbogochi-save.tmp";
const BACKUP_FILE: &str = "kbogochi-save.backup.json";
const QUARANTINE_FILE: &str = "kbogochi-save.quarantine.json";

pub trait Clock: Send + Sync {
    fn now(&self) -> DateTime<Utc>;
}

#[derive(Debug, Default)]
pub struct SystemClock;

impl Clock for SystemClock {
    fn now(&self) -> DateTime<Utc> {
        Utc::now()
    }
}

#[derive(Clone, Copy, Debug, PartialEq, Eq)]
enum CandidateSource {
    Primary,
    Temporary,
    Backup,
}

impl CandidateSource {
    fn recovery_source(self) -> Option<RecoverySource> {
        match self {
            Self::Primary => None,
            Self::Temporary => Some(RecoverySource::Temporary),
            Self::Backup => Some(RecoverySource::Backup),
        }
    }

    fn tie_priority(self) -> u8 {
        match self {
            Self::Primary => 3,
            Self::Temporary => 2,
            Self::Backup => 1,
        }
    }
}

enum Candidate {
    Missing,
    Valid(Box<SaveEnvelope>),
    Invalid(String),
    Newer(u32),
}

enum CurrentSave {
    Missing,
    Ready(SaveEnvelope),
    Recovered(SaveEnvelope, RecoverySource),
    Corrupt(String),
    IncompatibleNewer(u32),
}

pub struct SaveStore {
    directory: PathBuf,
    clock: Arc<dyn Clock>,
}

impl SaveStore {
    pub fn new(directory: PathBuf, clock: Arc<dyn Clock>) -> Self {
        Self { directory, clock }
    }

    pub fn load(&mut self) -> LoadSaveResponse {
        match self.load_current(true) {
            Ok(CurrentSave::Missing) => LoadSaveResponse::Missing {
                contract_version: CONTRACT_VERSION,
                command: "load_save",
            },
            Ok(CurrentSave::Ready(snapshot)) => LoadSaveResponse::Ready {
                contract_version: CONTRACT_VERSION,
                command: "load_save",
                snapshot,
            },
            Ok(CurrentSave::Recovered(snapshot, source)) => LoadSaveResponse::Recovered {
                contract_version: CONTRACT_VERSION,
                command: "load_save",
                snapshot,
                source,
                message_id: "save.recovered",
            },
            Ok(CurrentSave::Corrupt(recovery_id)) => LoadSaveResponse::Corrupt {
                contract_version: CONTRACT_VERSION,
                command: "load_save",
                recovery_id,
                message_id: "save.corrupt",
            },
            Ok(CurrentSave::IncompatibleNewer(found_schema_version)) => {
                LoadSaveResponse::IncompatibleNewer {
                    contract_version: CONTRACT_VERSION,
                    command: "load_save",
                    found_schema_version,
                    message_id: "save.incompatible-newer",
                }
            }
            Err(_) => LoadSaveResponse::IoError {
                contract_version: CONTRACT_VERSION,
                command: "load_save",
                retryable: true,
                message_id: "save.io-error",
            },
        }
    }

    pub fn commit(&mut self, mut request: CommitTransitionRequest) -> CommitTransitionResponse {
        if request.contract_version != CONTRACT_VERSION
            || request.command != "commit_transition"
            || request.expected_revision > MAX_SAFE_INTEGER
            || validate_stable_id(&request.transition_id).is_err()
            || validate_optional_ids(&request).is_err()
        {
            return invalid_payload();
        }

        normalize_game_names(&mut request.proposed_game);
        if validate_game(&request.proposed_game, true).is_err() {
            return invalid_payload();
        }
        let request_digest = match digest_request(&request) {
            Ok(digest) => digest,
            Err(_) => return invalid_payload(),
        };

        // Candidate selection must remain read-only until the request has
        // passed every failure-producing validation. A successful commit will
        // replace the primary with the selected authoritative state plus the
        // new transition in one atomic write.
        let current = match self.load_current(false) {
            Ok(CurrentSave::Ready(snapshot)) | Ok(CurrentSave::Recovered(snapshot, _)) => snapshot,
            Ok(CurrentSave::Missing) => self.empty_envelope(),
            Ok(CurrentSave::Corrupt(_)) | Ok(CurrentSave::IncompatibleNewer(_)) => {
                return invalid_payload()
            }
            Err(_) => return commit_io_error(true),
        };

        if let Some(entry) = current
            .commit_ledger
            .iter()
            .find(|entry| entry.transition_id == request.transition_id)
        {
            if entry.request_digest != request_digest {
                return invalid_payload();
            }
            let committed = entry.committed.clone();
            return CommitTransitionResponse::AlreadyCommitted {
                contract_version: CONTRACT_VERSION,
                command: "commit_transition",
                snapshot: current,
                committed,
            };
        }

        if request.expected_revision < current.ledger_floor_revision {
            return CommitTransitionResponse::RetryHorizonExceeded {
                contract_version: CONTRACT_VERSION,
                command: "commit_transition",
                ledger_floor_revision: current.ledger_floor_revision,
                snapshot: current,
            };
        }
        if request.expected_revision != current.revision {
            return CommitTransitionResponse::RevisionConflict {
                contract_version: CONTRACT_VERSION,
                command: "commit_transition",
                snapshot: current,
            };
        }

        if request.kind != TransitionKind::AcknowledgeCompletion
            && current
                .game
                .completion_receipts
                .iter()
                .any(|receipt| receipt.acknowledged_at.is_none())
        {
            return precondition_failed(
                current,
                PreconditionFailureReason::CompletionReceiptPending,
            );
        }

        let outcome = match validate_transition_shape(&current.game, &request, self.clock.now()) {
            Ok(outcome) => outcome,
            Err(reason) => return precondition_failed(current, reason),
        };

        let mut proposed_game = request.proposed_game.clone();
        if let Err(resource) = prune_receipts(&mut proposed_game) {
            return capacity_error(resource);
        }
        if validate_game(&proposed_game, false).is_err() {
            return invalid_payload();
        }

        let revision = match current.revision.checked_add(1) {
            Some(revision) if revision <= MAX_SAFE_INTEGER => revision,
            _ => return capacity_error(CapacityResource::CommitLedger),
        };
        let written_at = format_utc(self.clock.now());
        let committed = CommittedTransitionResult {
            revision,
            written_at: written_at.clone(),
            game: proposed_game.clone(),
            outcome: outcome.clone(),
        };
        let subject_activity_id = subject_activity_id(&request, &proposed_game);

        let mut ledger = current.commit_ledger.clone();
        for entry in &mut ledger {
            entry.pinned = entry_is_required_pinned(
                entry.kind,
                entry.subject_activity_id.as_deref(),
                &proposed_game,
            );
        }
        let evicted_through_revision = match make_ledger_room(&mut ledger) {
            Ok(revision) => revision,
            Err(()) => return capacity_error(CapacityResource::CommitLedger),
        };
        let new_entry = CommitLedgerEntry {
            transition_id: request.transition_id,
            kind: request.kind,
            revision,
            subject_activity_id,
            pinned: false,
            request_digest,
            committed,
        };
        ledger.push(new_entry);
        if let Some(last) = ledger.last_mut() {
            last.pinned = entry_is_required_pinned(
                last.kind,
                last.subject_activity_id.as_deref(),
                &proposed_game,
            );
        }
        // The retry cutoff records eviction history, not the minimum retained
        // revision. Pinned records may legitimately survive below this floor.
        let ledger_floor_revision = evicted_through_revision
            .map_or(current.ledger_floor_revision, |evicted_revision| {
                current.ledger_floor_revision.max(evicted_revision)
            });

        let envelope = SaveEnvelope {
            schema_version: SCHEMA_VERSION,
            revision,
            written_at,
            ledger_floor_revision,
            commit_ledger: ledger,
            game: proposed_game,
        };
        let bytes = match validate_serialized_save(&envelope) {
            Ok(bytes) => bytes,
            Err(ValidationError::Size) => return capacity_error(CapacityResource::SaveBytes),
            Err(_) => return invalid_payload(),
        };
        if let Err(error) = self.atomic_write_bytes(&bytes) {
            return commit_io_error(error.kind() != io::ErrorKind::PermissionDenied);
        }

        CommitTransitionResponse::Committed {
            contract_version: CONTRACT_VERSION,
            command: "commit_transition",
            snapshot: envelope,
            outcome,
        }
    }

    pub fn reset(&mut self, request: ResetSaveRequest) -> ResetSaveResponse {
        if request.contract_version != CONTRACT_VERSION
            || request.command != "reset_save"
            || request.confirmation != "user-confirmed-reset"
            || validate_stable_id(&request.transition_id).is_err()
            || request
                .expected_revision
                .is_some_and(|revision| revision > MAX_SAFE_INTEGER)
        {
            return reset_io_error(false, "reset.invalid-payload");
        }

        let (current_revision, preferred_source) = match self.load_current(false) {
            Ok(CurrentSave::Ready(snapshot)) => {
                (Some(snapshot.revision), Some(CandidateSource::Primary))
            }
            Ok(CurrentSave::Recovered(snapshot, source)) => (
                Some(snapshot.revision),
                Some(match source {
                    RecoverySource::Temporary => CandidateSource::Temporary,
                    RecoverySource::Backup => CandidateSource::Backup,
                    RecoverySource::Migration => CandidateSource::Primary,
                }),
            ),
            Ok(CurrentSave::Missing) | Ok(CurrentSave::Corrupt(_)) => (None, None),
            Ok(CurrentSave::IncompatibleNewer(_)) => {
                return reset_io_error(false, "reset.incompatible-newer")
            }
            Err(_) => return reset_io_error(true, "reset.io-error"),
        };
        if let Some(expected) = request.expected_revision {
            if current_revision != Some(expected) {
                return reset_io_error(false, "reset.revision-mismatch");
            }
        }

        match self.quarantine_and_clear(preferred_source) {
            Ok(()) => ResetSaveResponse::Reset {
                contract_version: CONTRACT_VERSION,
                command: "reset_save",
            },
            Err(error) => reset_io_error(
                error.kind() != io::ErrorKind::PermissionDenied,
                "reset.io-error",
            ),
        }
    }

    fn empty_envelope(&self) -> SaveEnvelope {
        SaveEnvelope {
            schema_version: SCHEMA_VERSION,
            revision: 0,
            written_at: format_utc(self.clock.now()),
            ledger_floor_revision: 0,
            commit_ledger: Vec::new(),
            game: GameState::empty(),
        }
    }

    fn load_current(&mut self, promote: bool) -> io::Result<CurrentSave> {
        let candidates = [
            (CandidateSource::Primary, self.primary_path()),
            (CandidateSource::Temporary, self.temporary_path()),
            (CandidateSource::Backup, self.backup_path()),
        ];
        let mut valid = Vec::new();
        let mut invalid_ids = Vec::new();
        let mut newer_versions = Vec::new();
        let mut found_any = false;

        for (source, path) in candidates {
            match read_candidate(&path)? {
                Candidate::Missing => {}
                Candidate::Valid(envelope) => {
                    found_any = true;
                    valid.push((source, *envelope));
                }
                Candidate::Invalid(recovery_id) => {
                    found_any = true;
                    invalid_ids.push(recovery_id);
                }
                Candidate::Newer(version) => {
                    found_any = true;
                    newer_versions.push((source, version));
                }
            }
        }

        // Never overwrite a candidate produced by a newer application. Its
        // revision cannot be interpreted safely by this schema version.
        if let Some((_, version)) = newer_versions.iter().max_by_key(|(_, version)| *version) {
            return Ok(CurrentSave::IncompatibleNewer(*version));
        }

        valid.sort_by(compare_candidates);
        if let Some((source, envelope)) = valid.pop() {
            if source == CandidateSource::Primary {
                return Ok(CurrentSave::Ready(envelope));
            }
            if promote {
                let bytes = validate_serialized_save(&envelope)
                    .map_err(|_| io::Error::new(io::ErrorKind::InvalidData, "invalid recovery"))?;
                self.atomic_write_bytes(&bytes)?;
                self.refresh_backup(&bytes)?;
            }
            return Ok(CurrentSave::Recovered(
                envelope,
                source
                    .recovery_source()
                    .expect("non-primary recovery source"),
            ));
        }

        if found_any {
            let recovery_id = invalid_ids
                .into_iter()
                .next()
                .unwrap_or_else(|| "recovery-unknown".to_owned());
            return Ok(CurrentSave::Corrupt(recovery_id));
        }
        Ok(CurrentSave::Missing)
    }

    fn atomic_write_bytes(&self, bytes: &[u8]) -> io::Result<()> {
        if bytes.len() > MAX_SAVE_BYTES {
            return Err(io::Error::new(io::ErrorKind::InvalidData, "save too large"));
        }
        fs::create_dir_all(&self.directory)?;
        let temporary = self.temporary_path();
        let primary = self.primary_path();
        let backup = self.backup_path();

        let mut file = OpenOptions::new()
            .create(true)
            .truncate(true)
            .write(true)
            .open(&temporary)?;
        file.write_all(bytes)?;
        file.sync_all()?;
        drop(file);

        if primary.exists() {
            if backup.exists() {
                fs::remove_file(&backup)?;
            }
            fs::rename(&primary, &backup)?;
        }
        if let Err(error) = fs::rename(&temporary, &primary) {
            if !primary.exists() && backup.exists() {
                let _ = fs::rename(&backup, &primary);
            }
            return Err(error);
        }
        sync_directory(&self.directory)?;
        Ok(())
    }

    fn refresh_backup(&self, bytes: &[u8]) -> io::Result<()> {
        let backup = self.backup_path();
        let mut file = OpenOptions::new()
            .create(true)
            .truncate(true)
            .write(true)
            .open(backup)?;
        file.write_all(bytes)?;
        file.sync_all()?;
        sync_directory(&self.directory)
    }

    fn quarantine_and_clear(&self, preferred_source: Option<CandidateSource>) -> io::Result<()> {
        fs::create_dir_all(&self.directory)?;
        let paths = [
            self.primary_path(),
            self.temporary_path(),
            self.backup_path(),
        ];
        let preferred_path = preferred_source.map(|source| match source {
            CandidateSource::Primary => self.primary_path(),
            CandidateSource::Temporary => self.temporary_path(),
            CandidateSource::Backup => self.backup_path(),
        });
        let existing = preferred_path
            .as_ref()
            .filter(|path| path.exists())
            .or_else(|| paths.iter().find(|path| path.exists()));
        if let Some(source) = existing.cloned() {
            let quarantine = self.quarantine_path();
            if quarantine.exists() {
                return Err(io::Error::new(
                    io::ErrorKind::AlreadyExists,
                    "existing quarantine must be handled explicitly",
                ));
            }
            // Clear non-authoritative siblings first. At every crash point the
            // chosen original is therefore either still loadable in place or
            // already preserved at the fixed quarantine path.
            for path in &paths {
                if path != &source && path.exists() {
                    fs::remove_file(path)?;
                }
            }
            sync_directory(&self.directory)?;
            fs::rename(source, quarantine)?;
        }
        sync_directory(&self.directory)
    }

    fn primary_path(&self) -> PathBuf {
        self.directory.join(PRIMARY_FILE)
    }

    fn temporary_path(&self) -> PathBuf {
        self.directory.join(TEMPORARY_FILE)
    }

    fn backup_path(&self) -> PathBuf {
        self.directory.join(BACKUP_FILE)
    }

    fn quarantine_path(&self) -> PathBuf {
        self.directory.join(QUARANTINE_FILE)
    }
}

fn compare_candidates(
    left: &(CandidateSource, SaveEnvelope),
    right: &(CandidateSource, SaveEnvelope),
) -> Ordering {
    left.1
        .revision
        .cmp(&right.1.revision)
        .then_with(|| left.0.tie_priority().cmp(&right.0.tie_priority()))
}

fn read_candidate(path: &Path) -> io::Result<Candidate> {
    let mut file = match File::open(path) {
        Ok(file) => file,
        Err(error) if error.kind() == io::ErrorKind::NotFound => return Ok(Candidate::Missing),
        Err(error) => return Err(error),
    };
    let length = file.metadata()?.len();
    if length > MAX_SAVE_BYTES as u64 {
        return Ok(Candidate::Invalid(recovery_id(
            format!("oversized:{length}").as_bytes(),
        )));
    }
    let mut bytes = Vec::with_capacity(length as usize);
    Read::by_ref(&mut file)
        .take((MAX_SAVE_BYTES + 1) as u64)
        .read_to_end(&mut bytes)?;
    let recovery_id = recovery_id(&bytes);
    match decode_save(&bytes) {
        Ok(envelope) => Ok(Candidate::Valid(Box::new(envelope))),
        Err(ValidationError::NewerSchema(version)) => Ok(Candidate::Newer(version)),
        Err(_) => Ok(Candidate::Invalid(recovery_id)),
    }
}

fn validate_optional_ids(request: &CommitTransitionRequest) -> Result<(), ValidationError> {
    for id in [
        request.precondition.pet_id.as_deref(),
        request.precondition.active_activity_id.as_deref(),
        request.precondition.receipt_activity_id.as_deref(),
    ]
    .into_iter()
    .flatten()
    {
        validate_stable_id(id)?;
    }
    Ok(())
}

fn validate_transition_shape(
    current: &GameState,
    request: &CommitTransitionRequest,
    now: DateTime<Utc>,
) -> Result<Option<AppliedOutcome>, PreconditionFailureReason> {
    let current_pet_id = current.pet.as_ref().map(|pet| pet.id.as_str());
    if request.precondition.pet_id.as_deref() != current_pet_id {
        return Err(if current.pet.is_none() {
            PreconditionFailureReason::PetMissing
        } else {
            PreconditionFailureReason::TransitionShapeMismatch
        });
    }

    match request.kind {
        TransitionKind::CreatePet => validate_create_pet(current, request),
        TransitionKind::UpdateAppearance => validate_update_appearance(current, request),
        TransitionKind::StartActivity => validate_start_activity(current, request),
        TransitionKind::ResolveActivity => validate_resolve_activity(current, request, now),
        TransitionKind::AcknowledgeCompletion => validate_acknowledgement(current, request),
        TransitionKind::ApplyImmediateCare => validate_immediate_care(current, request),
    }
}

fn validate_create_pet(
    current: &GameState,
    request: &CommitTransitionRequest,
) -> Result<Option<AppliedOutcome>, PreconditionFailureReason> {
    if current.pet.is_some() {
        return Err(PreconditionFailureReason::PetAlreadyExists);
    }
    if request.proposed_game.pet.is_none()
        || current.active_activity.is_some()
        || request.proposed_game.active_activity.is_some()
        || !current.completion_receipts.is_empty()
        || !request.proposed_game.completion_receipts.is_empty()
        || request.precondition.active_activity_id.is_some()
        || request.precondition.receipt_activity_id.is_some()
    {
        return Err(PreconditionFailureReason::TransitionShapeMismatch);
    }
    Ok(None)
}

fn validate_update_appearance(
    current: &GameState,
    request: &CommitTransitionRequest,
) -> Result<Option<AppliedOutcome>, PreconditionFailureReason> {
    let (Some(before), Some(after)) = (&current.pet, &request.proposed_game.pet) else {
        return Err(PreconditionFailureReason::PetMissing);
    };
    if before.id != after.id
        || before.name != after.name
        || before.conditions != after.conditions
        || before.abilities != after.abilities
        || before.appearance == after.appearance
        || current.active_activity != request.proposed_game.active_activity
        || current.completion_receipts != request.proposed_game.completion_receipts
        || request.precondition.active_activity_id.as_deref()
            != current
                .active_activity
                .as_ref()
                .map(|activity| activity.id.as_str())
        || request.precondition.receipt_activity_id.is_some()
    {
        return Err(PreconditionFailureReason::TransitionShapeMismatch);
    }
    Ok(None)
}

fn validate_start_activity(
    current: &GameState,
    request: &CommitTransitionRequest,
) -> Result<Option<AppliedOutcome>, PreconditionFailureReason> {
    if current.pet.is_none() {
        return Err(PreconditionFailureReason::PetMissing);
    }
    if current.active_activity.is_some() {
        return Err(PreconditionFailureReason::ActivityActive);
    }
    let Some(proposed_activity) = &request.proposed_game.active_activity else {
        return Err(PreconditionFailureReason::TransitionShapeMismatch);
    };
    if request.precondition.active_activity_id.as_deref() != Some(proposed_activity.id.as_str())
        || request.precondition.receipt_activity_id.is_some()
        || current.pet != request.proposed_game.pet
        || current.completion_receipts != request.proposed_game.completion_receipts
    {
        return Err(PreconditionFailureReason::TransitionShapeMismatch);
    }
    Ok(None)
}

fn validate_resolve_activity(
    current: &GameState,
    request: &CommitTransitionRequest,
    now: DateTime<Utc>,
) -> Result<Option<AppliedOutcome>, PreconditionFailureReason> {
    let Some(activity) = &current.active_activity else {
        let already_resolved = request
            .precondition
            .active_activity_id
            .as_deref()
            .is_some_and(|id| {
                current
                    .completion_receipts
                    .iter()
                    .any(|receipt| receipt.activity_id == id)
            });
        return Err(if already_resolved {
            PreconditionFailureReason::ActivityAlreadyResolved
        } else {
            PreconditionFailureReason::ActivityMissing
        });
    };
    if request.precondition.active_activity_id.as_deref() != Some(activity.id.as_str()) {
        return Err(PreconditionFailureReason::ActivityIdMismatch);
    }
    if now
        < parse_utc(&activity.completes_at)
            .map_err(|_| PreconditionFailureReason::TransitionShapeMismatch)?
    {
        return Err(PreconditionFailureReason::ActivityNotComplete);
    }
    if request.proposed_game.active_activity.is_some() {
        return Err(PreconditionFailureReason::TransitionShapeMismatch);
    }
    let (Some(before_pet), Some(after_pet)) = (&current.pet, &request.proposed_game.pet) else {
        return Err(PreconditionFailureReason::PetMissing);
    };
    if before_pet.id != after_pet.id
        || before_pet.name != after_pet.name
        || before_pet.appearance != after_pet.appearance
    {
        return Err(PreconditionFailureReason::TransitionShapeMismatch);
    }

    let new_receipts: Vec<_> = request
        .proposed_game
        .completion_receipts
        .iter()
        .filter(|candidate| {
            !current
                .completion_receipts
                .iter()
                .any(|existing| existing.activity_id == candidate.activity_id)
        })
        .collect();
    if new_receipts.len() != 1 {
        return Err(PreconditionFailureReason::TransitionShapeMismatch);
    }
    let receipt = new_receipts[0];
    if receipt.activity_id != activity.id
        || receipt.definition_id != activity.definition_id
        || receipt.acknowledged_at.is_some()
        || receipt.outcome.requested != activity.planned_outcome
        || request.precondition.receipt_activity_id.as_deref() != Some(receipt.activity_id.as_str())
    {
        return Err(PreconditionFailureReason::TransitionShapeMismatch);
    }
    let resolved_at = parse_utc(&receipt.resolved_at)
        .map_err(|_| PreconditionFailureReason::TransitionShapeMismatch)?;
    let completes_at = parse_utc(&activity.completes_at)
        .map_err(|_| PreconditionFailureReason::TransitionShapeMismatch)?;
    if resolved_at < completes_at || resolved_at > now {
        return Err(PreconditionFailureReason::TransitionShapeMismatch);
    }

    let required_removals = (current.completion_receipts.len() + 1).saturating_sub(MAX_RECEIPTS);
    let removed: Vec<_> = current
        .completion_receipts
        .iter()
        .filter(|existing| {
            !request
                .proposed_game
                .completion_receipts
                .iter()
                .any(|candidate| candidate.activity_id == existing.activity_id)
        })
        .collect();
    if !removed.is_empty() && removed.len() != required_removals {
        return Err(PreconditionFailureReason::TransitionShapeMismatch);
    }
    if removed
        .iter()
        .any(|receipt| receipt.acknowledged_at.is_none())
    {
        return Err(PreconditionFailureReason::TransitionShapeMismatch);
    }
    for existing in &current.completion_receipts {
        if let Some(candidate) = request
            .proposed_game
            .completion_receipts
            .iter()
            .find(|candidate| candidate.activity_id == existing.activity_id)
        {
            if candidate != existing {
                return Err(PreconditionFailureReason::TransitionShapeMismatch);
            }
        }
    }
    if !removed.is_empty() {
        let expected = oldest_acknowledged(&current.completion_receipts)
            .ok_or(PreconditionFailureReason::TransitionShapeMismatch)?;
        if removed[0].activity_id != expected.activity_id {
            return Err(PreconditionFailureReason::TransitionShapeMismatch);
        }
    }
    Ok(Some(receipt.outcome.clone()))
}

fn validate_acknowledgement(
    current: &GameState,
    request: &CommitTransitionRequest,
) -> Result<Option<AppliedOutcome>, PreconditionFailureReason> {
    let Some(receipt_id) = request.precondition.receipt_activity_id.as_deref() else {
        return Err(PreconditionFailureReason::ReceiptMissing);
    };
    let Some(before) = current
        .completion_receipts
        .iter()
        .find(|receipt| receipt.activity_id == receipt_id)
    else {
        return Err(PreconditionFailureReason::ReceiptMissing);
    };
    if before.acknowledged_at.is_some() {
        return Err(PreconditionFailureReason::ReceiptAlreadyAcknowledged);
    }
    if current.pet != request.proposed_game.pet
        || current.active_activity != request.proposed_game.active_activity
        || request.precondition.active_activity_id.as_deref()
            != current
                .active_activity
                .as_ref()
                .map(|activity| activity.id.as_str())
        || current.completion_receipts.len() != request.proposed_game.completion_receipts.len()
    {
        return Err(PreconditionFailureReason::TransitionShapeMismatch);
    }
    let Some(after) = request
        .proposed_game
        .completion_receipts
        .iter()
        .find(|receipt| receipt.activity_id == receipt_id)
    else {
        return Err(PreconditionFailureReason::ReceiptMissing);
    };
    if after.acknowledged_at.is_none()
        || after.activity_id != before.activity_id
        || after.definition_id != before.definition_id
        || after.resolved_at != before.resolved_at
        || after.outcome != before.outcome
    {
        return Err(PreconditionFailureReason::TransitionShapeMismatch);
    }
    for existing in &current.completion_receipts {
        if existing.activity_id != receipt_id
            && !request
                .proposed_game
                .completion_receipts
                .iter()
                .any(|candidate| candidate == existing)
        {
            return Err(PreconditionFailureReason::TransitionShapeMismatch);
        }
    }
    Ok(None)
}

fn validate_immediate_care(
    current: &GameState,
    request: &CommitTransitionRequest,
) -> Result<Option<AppliedOutcome>, PreconditionFailureReason> {
    if current.active_activity.is_some() {
        return Err(PreconditionFailureReason::ActivityActive);
    }
    let (Some(before), Some(after)) = (&current.pet, &request.proposed_game.pet) else {
        return Err(PreconditionFailureReason::PetMissing);
    };
    if request.proposed_game.active_activity.is_some()
        || before.id != after.id
        || before.name != after.name
        || before.appearance != after.appearance
        || before.abilities != after.abilities
        || current.completion_receipts != request.proposed_game.completion_receipts
        || request.precondition.active_activity_id.is_some()
        || request.precondition.receipt_activity_id.is_some()
    {
        return Err(PreconditionFailureReason::TransitionShapeMismatch);
    }
    Ok(None)
}

fn prune_receipts(game: &mut GameState) -> Result<(), CapacityResource> {
    while game.completion_receipts.len() > MAX_RECEIPTS {
        let Some(oldest) = oldest_acknowledged(&game.completion_receipts) else {
            return Err(CapacityResource::CompletionReceipts);
        };
        let id = oldest.activity_id.clone();
        game.completion_receipts
            .retain(|receipt| receipt.activity_id != id);
    }
    Ok(())
}

fn oldest_acknowledged(
    receipts: &[crate::contract::CompletionReceipt],
) -> Option<&crate::contract::CompletionReceipt> {
    receipts
        .iter()
        .filter(|receipt| receipt.acknowledged_at.is_some())
        .min_by(|left, right| {
            parse_utc(&left.resolved_at)
                .expect("validated receipt timestamp")
                .cmp(&parse_utc(&right.resolved_at).expect("validated receipt timestamp"))
                .then_with(|| left.activity_id.cmp(&right.activity_id))
        })
}

fn make_ledger_room(ledger: &mut Vec<CommitLedgerEntry>) -> Result<Option<u64>, ()> {
    let mut evicted_through_revision = None;
    while ledger.len() >= MAX_LEDGER_ENTRIES {
        let candidate = ledger
            .iter()
            .enumerate()
            .filter(|(_, entry)| !entry.pinned)
            .min_by(|(_, left), (_, right)| {
                left.revision
                    .cmp(&right.revision)
                    .then_with(|| left.transition_id.cmp(&right.transition_id))
            })
            .map(|(index, _)| index)
            .ok_or(())?;
        let evicted = ledger.remove(candidate);
        evicted_through_revision = Some(
            evicted_through_revision.map_or(evicted.revision, |revision: u64| {
                revision.max(evicted.revision)
            }),
        );
    }
    Ok(evicted_through_revision)
}

fn subject_activity_id(request: &CommitTransitionRequest, proposed: &GameState) -> Option<String> {
    match request.kind {
        TransitionKind::StartActivity => proposed
            .active_activity
            .as_ref()
            .map(|activity| activity.id.clone()),
        TransitionKind::ResolveActivity | TransitionKind::AcknowledgeCompletion => request
            .precondition
            .receipt_activity_id
            .clone()
            .or_else(|| request.precondition.active_activity_id.clone()),
        _ => None,
    }
}

fn digest_request(request: &CommitTransitionRequest) -> Result<String, serde_json::Error> {
    let bytes = serde_json::to_vec(request)?;
    Ok(format!("{:x}", Sha256::digest(bytes)))
}

fn recovery_id(bytes: &[u8]) -> String {
    let digest = format!("{:x}", Sha256::digest(bytes));
    format!("recovery-{}", &digest[..32])
}

fn format_utc(value: DateTime<Utc>) -> String {
    value.to_rfc3339_opts(SecondsFormat::Millis, true)
}

fn invalid_payload() -> CommitTransitionResponse {
    CommitTransitionResponse::InvalidPayload {
        contract_version: CONTRACT_VERSION,
        command: "commit_transition",
        message_id: "commit.invalid-payload",
    }
}

fn precondition_failed(
    snapshot: SaveEnvelope,
    reason: PreconditionFailureReason,
) -> CommitTransitionResponse {
    CommitTransitionResponse::PreconditionFailed {
        contract_version: CONTRACT_VERSION,
        command: "commit_transition",
        snapshot,
        reason,
    }
}

fn capacity_error(resource: CapacityResource) -> CommitTransitionResponse {
    CommitTransitionResponse::CapacityError {
        contract_version: CONTRACT_VERSION,
        command: "commit_transition",
        resource,
        message_id: "commit.capacity",
    }
}

fn commit_io_error(retryable: bool) -> CommitTransitionResponse {
    CommitTransitionResponse::IoError {
        contract_version: CONTRACT_VERSION,
        command: "commit_transition",
        retryable,
        message_id: "commit.io-error",
    }
}

fn reset_io_error(retryable: bool, message_id: &'static str) -> ResetSaveResponse {
    ResetSaveResponse::IoError {
        contract_version: CONTRACT_VERSION,
        command: "reset_save",
        retryable,
        message_id,
    }
}

#[cfg(unix)]
fn sync_directory(path: &Path) -> io::Result<()> {
    File::open(path)?.sync_all()
}

#[cfg(not(unix))]
fn sync_directory(_path: &Path) -> io::Result<()> {
    Ok(())
}

#[cfg(test)]
mod tests {
    use super::*;
    use std::collections::{BTreeMap, HashMap};
    use std::sync::Mutex;

    struct FixedClock(Mutex<DateTime<Utc>>);

    impl FixedClock {
        fn at(value: &str) -> Self {
            Self(Mutex::new(parse_utc(value).unwrap()))
        }
    }

    impl Clock for FixedClock {
        fn now(&self) -> DateTime<Utc> {
            *self.0.lock().unwrap()
        }
    }

    fn store(directory: &Path) -> SaveStore {
        SaveStore::new(
            directory.to_path_buf(),
            Arc::new(FixedClock::at("2030-01-01T00:00:00.000Z")),
        )
    }

    fn fixture(name: &str) -> SaveEnvelope {
        let path = Path::new(env!("CARGO_MANIFEST_DIR"))
            .parent()
            .unwrap()
            .join("docs/contracts/save/fixtures/v1/valid")
            .join(name);
        decode_save(&fs::read(path).unwrap()).unwrap()
    }

    fn precondition(
        pet_id: Option<&str>,
        active_activity_id: Option<&str>,
        receipt_activity_id: Option<&str>,
    ) -> crate::contract::StructuralPrecondition {
        crate::contract::StructuralPrecondition {
            pet_id: pet_id.map(str::to_owned),
            active_activity_id: active_activity_id.map(str::to_owned),
            receipt_activity_id: receipt_activity_id.map(str::to_owned),
        }
    }

    fn disk_bytes(directory: &Path) -> HashMap<&'static str, Option<Vec<u8>>> {
        [PRIMARY_FILE, TEMPORARY_FILE, BACKUP_FILE, QUARANTINE_FILE]
            .into_iter()
            .map(|name| {
                let bytes = fs::read(directory.join(name)).ok();
                (name, bytes)
            })
            .collect()
    }

    fn failed_recovery_commit(
        recovery_file: &str,
        recovered: &SaveEnvelope,
        request: CommitTransitionRequest,
    ) -> CommitTransitionResponse {
        let directory = tempfile::tempdir().unwrap();
        let primary = store(directory.path()).empty_envelope();
        fs::write(
            directory.path().join(PRIMARY_FILE),
            validate_serialized_save(&primary).unwrap(),
        )
        .unwrap();
        fs::write(
            directory.path().join(recovery_file),
            validate_serialized_save(recovered).unwrap(),
        )
        .unwrap();
        let before = disk_bytes(directory.path());
        let response = store(directory.path()).commit(request);
        assert_eq!(disk_bytes(directory.path()), before);
        response
    }

    #[test]
    fn missing_load_is_typed() {
        let directory = tempfile::tempdir().unwrap();
        assert!(matches!(
            store(directory.path()).load(),
            LoadSaveResponse::Missing { .. }
        ));
    }

    #[test]
    fn higher_revision_temporary_recovers_and_is_promoted() {
        let directory = tempfile::tempdir().unwrap();
        let mut save_store = store(directory.path());
        let mut envelope = save_store.empty_envelope();
        envelope.revision = 2;
        envelope.ledger_floor_revision = 2;
        let bytes = validate_serialized_save(&envelope).unwrap();
        fs::write(directory.path().join(TEMPORARY_FILE), bytes).unwrap();

        let response = save_store.load();
        assert!(matches!(
            response,
            LoadSaveResponse::Recovered {
                source: RecoverySource::Temporary,
                ..
            }
        ));
        assert!(directory.path().join(PRIMARY_FILE).exists());
        assert!(directory.path().join(BACKUP_FILE).exists());
    }

    #[test]
    fn valid_backup_recovers_a_corrupt_primary_without_erasing_the_snapshot() {
        let directory = tempfile::tempdir().unwrap();
        let save_store = store(directory.path());
        let mut envelope = save_store.empty_envelope();
        envelope.revision = 4;
        envelope.ledger_floor_revision = 4;
        let bytes = validate_serialized_save(&envelope).unwrap();
        fs::write(directory.path().join(PRIMARY_FILE), b"truncated{").unwrap();
        fs::write(directory.path().join(BACKUP_FILE), &bytes).unwrap();

        let mut save_store = store(directory.path());
        assert!(matches!(
            save_store.load(),
            LoadSaveResponse::Recovered {
                source: RecoverySource::Backup,
                ..
            }
        ));
        assert_eq!(
            decode_save(&fs::read(directory.path().join(PRIMARY_FILE)).unwrap()).unwrap(),
            envelope
        );
        assert_eq!(
            decode_save(&fs::read(directory.path().join(BACKUP_FILE)).unwrap()).unwrap(),
            envelope
        );
    }

    #[test]
    fn malformed_primary_is_preserved_as_corrupt() {
        let directory = tempfile::tempdir().unwrap();
        fs::write(directory.path().join(PRIMARY_FILE), b"not json").unwrap();
        let response = store(directory.path()).load();
        assert!(matches!(response, LoadSaveResponse::Corrupt { .. }));
        assert_eq!(
            fs::read(directory.path().join(PRIMARY_FILE)).unwrap(),
            b"not json"
        );
    }

    #[test]
    fn create_pet_commit_is_durable_and_same_id_retry_is_idempotent() {
        let directory = tempfile::tempdir().unwrap();
        let fixture_path = Path::new(env!("CARGO_MANIFEST_DIR"))
            .parent()
            .unwrap()
            .join("docs/contracts/save/fixtures/v1/valid/bounds-min.json");
        let fixture = decode_save(&fs::read(fixture_path).unwrap()).unwrap();
        let request = CommitTransitionRequest {
            contract_version: CONTRACT_VERSION,
            command: "commit_transition".to_owned(),
            expected_revision: 0,
            transition_id: "transition-create-pet".to_owned(),
            kind: TransitionKind::CreatePet,
            precondition: crate::contract::StructuralPrecondition {
                pet_id: None,
                active_activity_id: None,
                receipt_activity_id: None,
            },
            proposed_game: fixture.game,
        };
        let mut save_store = store(directory.path());

        let first = save_store.commit(request.clone());
        let first_snapshot = match first {
            CommitTransitionResponse::Committed { snapshot, .. } => snapshot,
            other => panic!("unexpected first response: {other:?}"),
        };
        assert_eq!(first_snapshot.revision, 1);
        let persisted =
            decode_save(&fs::read(directory.path().join(PRIMARY_FILE)).unwrap()).unwrap();
        assert_eq!(persisted, first_snapshot);

        let retry = save_store.commit(request);
        match retry {
            CommitTransitionResponse::AlreadyCommitted {
                snapshot,
                committed,
                ..
            } => {
                assert_eq!(snapshot.revision, 1);
                assert_eq!(committed.revision, 1);
            }
            other => panic!("unexpected retry response: {other:?}"),
        }
    }

    #[test]
    fn pending_receipt_blocks_every_non_acknowledgement_before_shape_checks() {
        let directory = tempfile::tempdir().unwrap();
        let fixture_path = Path::new(env!("CARGO_MANIFEST_DIR"))
            .parent()
            .unwrap()
            .join("docs/contracts/save/fixtures/v1/valid/capped-outcome.json");
        let bytes = fs::read(fixture_path).unwrap();
        fs::write(directory.path().join(PRIMARY_FILE), bytes).unwrap();
        let mut save_store = store(directory.path());
        let snapshot = match save_store.load() {
            LoadSaveResponse::Ready { snapshot, .. } => snapshot,
            other => panic!("unexpected load response: {other:?}"),
        };
        let pet_id = snapshot.game.pet.as_ref().unwrap().id.clone();
        let request = CommitTransitionRequest {
            contract_version: CONTRACT_VERSION,
            command: "commit_transition".to_owned(),
            expected_revision: snapshot.revision,
            transition_id: "transition-blocked-costume".to_owned(),
            kind: TransitionKind::UpdateAppearance,
            precondition: crate::contract::StructuralPrecondition {
                pet_id: Some(pet_id),
                active_activity_id: None,
                receipt_activity_id: None,
            },
            proposed_game: snapshot.game,
        };
        assert!(matches!(
            save_store.commit(request),
            CommitTransitionResponse::PreconditionFailed {
                reason: PreconditionFailureReason::CompletionReceiptPending,
                ..
            }
        ));
    }

    #[test]
    fn compare_and_swap_rejects_a_stale_different_transition() {
        let directory = tempfile::tempdir().unwrap();
        let fixture_path = Path::new(env!("CARGO_MANIFEST_DIR"))
            .parent()
            .unwrap()
            .join("docs/contracts/save/fixtures/v1/valid/bounds-min.json");
        let fixture = decode_save(&fs::read(fixture_path).unwrap()).unwrap();
        let mut save_store = store(directory.path());
        let create = CommitTransitionRequest {
            contract_version: CONTRACT_VERSION,
            command: "commit_transition".to_owned(),
            expected_revision: 0,
            transition_id: "transition-create".to_owned(),
            kind: TransitionKind::CreatePet,
            precondition: crate::contract::StructuralPrecondition {
                pet_id: None,
                active_activity_id: None,
                receipt_activity_id: None,
            },
            proposed_game: fixture.game,
        };
        let revision_one = match save_store.commit(create) {
            CommitTransitionResponse::Committed { snapshot, .. } => snapshot,
            other => panic!("unexpected create response: {other:?}"),
        };

        let mut appearance_update = revision_one.game.clone();
        appearance_update.pet.as_mut().unwrap().appearance.color_id = "color.sky".to_owned();
        let update = CommitTransitionRequest {
            contract_version: CONTRACT_VERSION,
            command: "commit_transition".to_owned(),
            expected_revision: 1,
            transition_id: "transition-appearance".to_owned(),
            kind: TransitionKind::UpdateAppearance,
            precondition: crate::contract::StructuralPrecondition {
                pet_id: Some("p".to_owned()),
                active_activity_id: None,
                receipt_activity_id: None,
            },
            proposed_game: appearance_update,
        };
        assert!(matches!(
            save_store.commit(update),
            CommitTransitionResponse::Committed { .. }
        ));

        let mut stale_game = revision_one.game;
        stale_game.pet.as_mut().unwrap().appearance.hair_id = "hair.curly-crop".to_owned();
        let stale = CommitTransitionRequest {
            contract_version: CONTRACT_VERSION,
            command: "commit_transition".to_owned(),
            expected_revision: 1,
            transition_id: "transition-stale".to_owned(),
            kind: TransitionKind::UpdateAppearance,
            precondition: crate::contract::StructuralPrecondition {
                pet_id: Some("p".to_owned()),
                active_activity_id: None,
                receipt_activity_id: None,
            },
            proposed_game: stale_game,
        };
        assert!(matches!(
            save_store.commit(stale),
            CommitTransitionResponse::RevisionConflict { .. }
        ));
    }

    #[test]
    fn failed_commits_do_not_promote_or_rewrite_recovery_candidates() {
        for recovery_file in [TEMPORARY_FILE, BACKUP_FILE] {
            let mut conflict = fixture("bounds-min.json");
            conflict.revision = 2;
            let conflict_request = CommitTransitionRequest {
                contract_version: CONTRACT_VERSION,
                command: "commit_transition".into(),
                expected_revision: 1,
                transition_id: format!("conflict-{recovery_file}"),
                kind: TransitionKind::UpdateAppearance,
                precondition: precondition(
                    conflict.game.pet.as_ref().map(|pet| pet.id.as_str()),
                    None,
                    None,
                ),
                proposed_game: conflict.game.clone(),
            };
            assert!(matches!(
                failed_recovery_commit(recovery_file, &conflict, conflict_request),
                CommitTransitionResponse::RevisionConflict { .. }
            ));

            let pending = fixture("capped-outcome.json");
            let pending_request = CommitTransitionRequest {
                contract_version: CONTRACT_VERSION,
                command: "commit_transition".into(),
                expected_revision: pending.revision,
                transition_id: format!("pending-{recovery_file}"),
                kind: TransitionKind::UpdateAppearance,
                precondition: precondition(
                    pending.game.pet.as_ref().map(|pet| pet.id.as_str()),
                    None,
                    None,
                ),
                proposed_game: pending.game.clone(),
            };
            assert!(matches!(
                failed_recovery_commit(recovery_file, &pending, pending_request),
                CommitTransitionResponse::PreconditionFailed {
                    reason: PreconditionFailureReason::CompletionReceiptPending,
                    ..
                }
            ));

            let horizon = fixture("ledger-horizon.json");
            let horizon_request = CommitTransitionRequest {
                contract_version: CONTRACT_VERSION,
                command: "commit_transition".into(),
                expected_revision: 7,
                transition_id: format!("expired-{recovery_file}"),
                kind: TransitionKind::CreatePet,
                precondition: precondition(None, None, None),
                proposed_game: fixture("bounds-min.json").game,
            };
            assert!(matches!(
                failed_recovery_commit(recovery_file, &horizon, horizon_request),
                CommitTransitionResponse::RetryHorizonExceeded { .. }
            ));

            let mut shape = fixture("bounds-min.json");
            shape.revision = 2;
            let shape_request = CommitTransitionRequest {
                contract_version: CONTRACT_VERSION,
                command: "commit_transition".into(),
                expected_revision: shape.revision,
                transition_id: format!("shape-{recovery_file}"),
                kind: TransitionKind::UpdateAppearance,
                precondition: precondition(
                    shape.game.pet.as_ref().map(|pet| pet.id.as_str()),
                    None,
                    None,
                ),
                proposed_game: shape.game.clone(),
            };
            assert!(matches!(
                failed_recovery_commit(recovery_file, &shape, shape_request),
                CommitTransitionResponse::PreconditionFailed {
                    reason: PreconditionFailureReason::TransitionShapeMismatch,
                    ..
                }
            ));
        }
    }

    #[test]
    fn pinned_revision_one_survives_while_evicted_revision_two_advances_retry_horizon() {
        let directory = tempfile::tempdir().unwrap();
        let mut envelope = fixture("bounds-min.json");
        let activity = crate::contract::TimedActivity {
            id: "activity-pinned".into(),
            kind: crate::contract::TimedActivityKind::Training,
            definition_id: "tee-batting".into(),
            definition_version: 1,
            started_at: "2030-01-01T00:00:00.000Z".into(),
            completes_at: "2030-01-01T00:00:30.000Z".into(),
            planned_outcome: crate::contract::ActivityOutcome {
                ability_deltas: BTreeMap::new(),
                condition_deltas: BTreeMap::new(),
                presentation_id: "result.tee".into(),
            },
        };
        envelope.game.active_activity = Some(activity);
        envelope.revision = 64;
        envelope.ledger_floor_revision = 0;
        envelope.commit_ledger = (1..=64)
            .map(|revision| CommitLedgerEntry {
                transition_id: format!("transition-{revision:02}"),
                kind: if revision == 1 {
                    TransitionKind::StartActivity
                } else {
                    TransitionKind::ApplyImmediateCare
                },
                revision,
                subject_activity_id: (revision == 1).then(|| "activity-pinned".into()),
                pinned: revision == 1,
                request_digest: format!("{revision:064x}"),
                committed: CommittedTransitionResult {
                    revision,
                    written_at: "2030-01-01T00:00:00.000Z".into(),
                    game: envelope.game.clone(),
                    outcome: None,
                },
            })
            .collect();
        fs::write(
            directory.path().join(PRIMARY_FILE),
            validate_serialized_save(&envelope).unwrap(),
        )
        .unwrap();

        let mut proposed_game = envelope.game.clone();
        proposed_game.pet.as_mut().unwrap().appearance.color_id = "color.sky".into();
        let append = CommitTransitionRequest {
            contract_version: CONTRACT_VERSION,
            command: "commit_transition".into(),
            expected_revision: 64,
            transition_id: "transition-65".into(),
            kind: TransitionKind::UpdateAppearance,
            precondition: precondition(Some("p"), Some("activity-pinned"), None),
            proposed_game,
        };
        let mut save_store = store(directory.path());
        let snapshot = match save_store.commit(append) {
            CommitTransitionResponse::Committed { snapshot, .. } => snapshot,
            other => panic!("unexpected append response: {other:?}"),
        };
        assert_eq!(snapshot.ledger_floor_revision, 2);
        assert!(snapshot
            .commit_ledger
            .iter()
            .any(|entry| entry.revision == 1 && entry.pinned));
        assert!(!snapshot
            .commit_ledger
            .iter()
            .any(|entry| entry.revision == 2));

        let bytes_before_retry = disk_bytes(directory.path());
        let retry_evicted_revision_two = CommitTransitionRequest {
            contract_version: CONTRACT_VERSION,
            command: "commit_transition".into(),
            expected_revision: 1,
            transition_id: "transition-02".into(),
            kind: TransitionKind::ApplyImmediateCare,
            precondition: precondition(Some("p"), Some("activity-pinned"), None),
            proposed_game: snapshot.game,
        };
        assert!(matches!(
            save_store.commit(retry_evicted_revision_two),
            CommitTransitionResponse::RetryHorizonExceeded {
                ledger_floor_revision: 2,
                ..
            }
        ));
        assert_eq!(disk_bytes(directory.path()), bytes_before_retry);
    }

    #[test]
    fn native_resolve_acknowledge_and_immediate_care_shapes_are_focused() {
        let base = fixture("bounds-min.json");
        let activity = crate::contract::TimedActivity {
            id: "activity-shape".into(),
            kind: crate::contract::TimedActivityKind::Training,
            definition_id: "tee-batting".into(),
            definition_version: 1,
            started_at: "2029-12-31T23:59:00.000Z".into(),
            completes_at: "2030-01-01T00:00:00.000Z".into(),
            planned_outcome: crate::contract::ActivityOutcome {
                ability_deltas: BTreeMap::from([("contact".into(), 1)]),
                condition_deltas: BTreeMap::from([("energy".into(), -1)]),
                presentation_id: "result.tee".into(),
            },
        };
        let mut current = base.game.clone();
        current.active_activity = Some(activity.clone());
        let receipt = crate::contract::CompletionReceipt {
            activity_id: activity.id.clone(),
            definition_id: activity.definition_id.clone(),
            resolved_at: "2030-01-01T00:00:00.000Z".into(),
            outcome: AppliedOutcome {
                requested: activity.planned_outcome.clone(),
                applied_ability_deltas: BTreeMap::new(),
                applied_condition_deltas: BTreeMap::new(),
                capped_keys: Vec::new(),
            },
            acknowledged_at: None,
        };
        let mut resolved = current.clone();
        resolved.active_activity = None;
        resolved.completion_receipts.push(receipt.clone());
        let resolve_request = CommitTransitionRequest {
            contract_version: CONTRACT_VERSION,
            command: "commit_transition".into(),
            expected_revision: 0,
            transition_id: "resolve-shape".into(),
            kind: TransitionKind::ResolveActivity,
            precondition: precondition(Some("p"), Some("activity-shape"), Some("activity-shape")),
            proposed_game: resolved.clone(),
        };
        assert_eq!(
            validate_transition_shape(
                &current,
                &resolve_request,
                parse_utc("2030-01-01T00:00:00.000Z").unwrap()
            ),
            Ok(Some(receipt.outcome.clone()))
        );

        let mut acknowledged = resolved.clone();
        acknowledged.completion_receipts[0].acknowledged_at =
            Some("2030-01-01T00:00:01.000Z".into());
        let acknowledge_request = CommitTransitionRequest {
            contract_version: CONTRACT_VERSION,
            command: "commit_transition".into(),
            expected_revision: 0,
            transition_id: "ack-shape".into(),
            kind: TransitionKind::AcknowledgeCompletion,
            precondition: precondition(Some("p"), None, Some("activity-shape")),
            proposed_game: acknowledged,
        };
        assert_eq!(
            validate_transition_shape(
                &resolved,
                &acknowledge_request,
                parse_utc("2030-01-01T00:00:01.000Z").unwrap()
            ),
            Ok(None)
        );

        let mut cared = base.game.clone();
        cared.pet.as_mut().unwrap().conditions.health = 1;
        let immediate_request = CommitTransitionRequest {
            contract_version: CONTRACT_VERSION,
            command: "commit_transition".into(),
            expected_revision: 0,
            transition_id: "care-shape".into(),
            kind: TransitionKind::ApplyImmediateCare,
            precondition: precondition(Some("p"), None, None),
            proposed_game: cared.clone(),
        };
        assert_eq!(
            validate_transition_shape(
                &base.game,
                &immediate_request,
                parse_utc("2030-01-01T00:00:00.000Z").unwrap()
            ),
            Ok(None)
        );
        cared.pet.as_mut().unwrap().abilities.pitching.velocity = 1;
        let invalid_care = CommitTransitionRequest {
            proposed_game: cared,
            ..immediate_request
        };
        assert_eq!(
            validate_transition_shape(
                &base.game,
                &invalid_care,
                parse_utc("2030-01-01T00:00:00.000Z").unwrap()
            ),
            Err(PreconditionFailureReason::TransitionShapeMismatch)
        );
    }

    #[test]
    fn receipt_retention_evicts_oldest_acknowledged_at_twenty_one() {
        let mut game = fixture("bounds-min.json").game;
        let template = fixture("capped-outcome.json").game.completion_receipts[0].clone();
        game.completion_receipts = (0..=20)
            .map(|index| crate::contract::CompletionReceipt {
                activity_id: format!("activity-{index:02}"),
                resolved_at: format!("2030-01-01T00:00:{index:02}.000Z"),
                acknowledged_at: Some("2030-01-01T00:01:00.000Z".into()),
                ..template.clone()
            })
            .collect();
        assert_eq!(prune_receipts(&mut game), Ok(()));
        assert_eq!(game.completion_receipts.len(), MAX_RECEIPTS);
        assert!(!game
            .completion_receipts
            .iter()
            .any(|receipt| receipt.activity_id == "activity-00"));
    }

    #[test]
    fn reset_refuses_incompatible_newer_save_without_mutating_any_sibling_bytes() {
        let directory = tempfile::tempdir().unwrap();
        let newer_path = Path::new(env!("CARGO_MANIFEST_DIR"))
            .parent()
            .unwrap()
            .join("docs/contracts/save/fixtures/v1/invalid/newer-save.json");
        let newer_bytes = fs::read(newer_path).unwrap();
        fs::write(directory.path().join(PRIMARY_FILE), &newer_bytes).unwrap();
        fs::write(directory.path().join(TEMPORARY_FILE), b"temporary-sentinel").unwrap();
        fs::write(directory.path().join(BACKUP_FILE), b"backup-sentinel").unwrap();

        let before = disk_bytes(directory.path());
        let response = store(directory.path()).reset(ResetSaveRequest {
            contract_version: CONTRACT_VERSION,
            command: "reset_save".into(),
            transition_id: "reset-newer-refused".into(),
            expected_revision: None,
            confirmation: "user-confirmed-reset".into(),
        });

        assert!(matches!(
            response,
            ResetSaveResponse::IoError {
                retryable: false,
                message_id: "reset.incompatible-newer",
                ..
            }
        ));
        assert_eq!(disk_bytes(directory.path()), before);
    }

    #[test]
    fn reset_still_quarantines_a_corrupt_primary() {
        let directory = tempfile::tempdir().unwrap();
        let corrupt_bytes = b"truncated{";
        fs::write(directory.path().join(PRIMARY_FILE), corrupt_bytes).unwrap();

        let response = store(directory.path()).reset(ResetSaveRequest {
            contract_version: CONTRACT_VERSION,
            command: "reset_save".into(),
            transition_id: "reset-corrupt-confirmed".into(),
            expected_revision: None,
            confirmation: "user-confirmed-reset".into(),
        });

        assert!(matches!(response, ResetSaveResponse::Reset { .. }));
        assert!(!directory.path().join(PRIMARY_FILE).exists());
        assert_eq!(
            fs::read(directory.path().join(QUARANTINE_FILE)).unwrap(),
            corrupt_bytes
        );
    }
}
