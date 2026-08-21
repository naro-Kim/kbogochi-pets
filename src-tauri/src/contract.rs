use std::collections::BTreeMap;

use serde::{Deserialize, Serialize};

pub const CONTRACT_VERSION: u32 = 1;
pub const SCHEMA_VERSION: u32 = 1;
pub const MAX_SAVE_BYTES: usize = 1024 * 1024;
pub const MAX_JSON_DEPTH: usize = 16;
pub const MAX_RECEIPTS: usize = 20;
pub const MAX_LEDGER_ENTRIES: usize = 64;
pub const MAX_SAFE_INTEGER: u64 = 9_007_199_254_740_991;

#[derive(Clone, Debug, Deserialize, Serialize, PartialEq, Eq)]
#[serde(rename_all = "camelCase", deny_unknown_fields)]
pub struct Appearance {
    pub body_preset_id: String,
    pub body_type_id: String,
    pub color_id: String,
    pub hair_id: String,
    pub face_id: String,
    pub eyes_id: String,
    pub lips_id: String,
    pub costume_slots: BTreeMap<String, Option<String>>,
}

#[derive(Clone, Debug, Deserialize, Serialize, PartialEq, Eq)]
#[serde(deny_unknown_fields)]
pub struct Conditions {
    pub health: i64,
    pub mood: i64,
    pub energy: i64,
}

#[derive(Clone, Debug, Deserialize, Serialize, PartialEq, Eq)]
#[serde(rename_all = "camelCase", deny_unknown_fields)]
pub struct PitchingAbilities {
    pub velocity: i64,
    pub control: i64,
    pub movement: i64,
    pub pitcher_fielding: i64,
    pub pitching_stamina: i64,
}

#[derive(Clone, Debug, Deserialize, Serialize, PartialEq, Eq)]
#[serde(deny_unknown_fields)]
pub struct PositionAbilities {
    pub contact: i64,
    pub power: i64,
    pub fielding: i64,
    pub throwing: i64,
    pub speed: i64,
}

#[derive(Clone, Debug, Deserialize, Serialize, PartialEq, Eq)]
#[serde(rename_all = "camelCase", deny_unknown_fields)]
pub struct Abilities {
    pub pitching: PitchingAbilities,
    pub position_player: PositionAbilities,
}

#[derive(Clone, Debug, Deserialize, Serialize, PartialEq, Eq)]
#[serde(deny_unknown_fields)]
pub struct Pet {
    pub id: String,
    pub name: String,
    pub appearance: Appearance,
    pub conditions: Conditions,
    pub abilities: Abilities,
}

#[derive(Clone, Copy, Debug, Deserialize, Serialize, PartialEq, Eq)]
#[serde(rename_all = "camelCase")]
pub enum TimedActivityKind {
    Training,
    Play,
    Rest,
}

#[derive(Clone, Debug, Deserialize, Serialize, PartialEq, Eq)]
#[serde(rename_all = "camelCase", deny_unknown_fields)]
pub struct ActivityOutcome {
    pub ability_deltas: BTreeMap<String, i64>,
    pub condition_deltas: BTreeMap<String, i64>,
    pub presentation_id: String,
}

#[derive(Clone, Debug, Deserialize, Serialize, PartialEq, Eq)]
#[serde(rename_all = "camelCase", deny_unknown_fields)]
pub struct AppliedOutcome {
    pub requested: ActivityOutcome,
    pub applied_ability_deltas: BTreeMap<String, i64>,
    pub applied_condition_deltas: BTreeMap<String, i64>,
    pub capped_keys: Vec<String>,
}

#[derive(Clone, Debug, Deserialize, Serialize, PartialEq, Eq)]
#[serde(rename_all = "camelCase", deny_unknown_fields)]
pub struct TimedActivity {
    pub id: String,
    pub kind: TimedActivityKind,
    pub definition_id: String,
    pub definition_version: u32,
    pub started_at: String,
    pub completes_at: String,
    pub planned_outcome: ActivityOutcome,
}

#[derive(Clone, Debug, Deserialize, Serialize, PartialEq, Eq)]
#[serde(rename_all = "camelCase", deny_unknown_fields)]
pub struct CompletionReceipt {
    pub activity_id: String,
    pub definition_id: String,
    pub resolved_at: String,
    pub outcome: AppliedOutcome,
    pub acknowledged_at: Option<String>,
}

#[derive(Clone, Debug, Deserialize, Serialize, PartialEq, Eq)]
#[serde(rename_all = "camelCase", deny_unknown_fields)]
pub struct GameState {
    pub pet: Option<Pet>,
    pub active_activity: Option<TimedActivity>,
    pub completion_receipts: Vec<CompletionReceipt>,
}

impl GameState {
    pub fn empty() -> Self {
        Self {
            pet: None,
            active_activity: None,
            completion_receipts: Vec::new(),
        }
    }
}

#[derive(Clone, Copy, Debug, Deserialize, Serialize, PartialEq, Eq)]
#[serde(rename_all = "camelCase")]
pub enum TransitionKind {
    CreatePet,
    UpdateAppearance,
    StartActivity,
    ResolveActivity,
    AcknowledgeCompletion,
    ApplyImmediateCare,
}

#[derive(Clone, Debug, Deserialize, Serialize, PartialEq, Eq)]
#[serde(rename_all = "camelCase", deny_unknown_fields)]
pub struct CommittedTransitionResult {
    pub revision: u64,
    pub written_at: String,
    pub game: GameState,
    pub outcome: Option<AppliedOutcome>,
}

#[derive(Clone, Debug, Deserialize, Serialize, PartialEq, Eq)]
#[serde(rename_all = "camelCase", deny_unknown_fields)]
pub struct CommitLedgerEntry {
    pub transition_id: String,
    pub kind: TransitionKind,
    pub revision: u64,
    pub subject_activity_id: Option<String>,
    pub pinned: bool,
    pub request_digest: String,
    pub committed: CommittedTransitionResult,
}

#[derive(Clone, Debug, Deserialize, Serialize, PartialEq, Eq)]
#[serde(rename_all = "camelCase", deny_unknown_fields)]
pub struct SaveEnvelope {
    pub schema_version: u32,
    pub revision: u64,
    pub written_at: String,
    pub ledger_floor_revision: u64,
    pub commit_ledger: Vec<CommitLedgerEntry>,
    pub game: GameState,
}

#[derive(Clone, Debug, Deserialize, Serialize, PartialEq, Eq)]
#[serde(rename_all = "camelCase", deny_unknown_fields)]
pub struct StructuralPrecondition {
    pub pet_id: Option<String>,
    pub active_activity_id: Option<String>,
    pub receipt_activity_id: Option<String>,
}

#[derive(Clone, Debug, Deserialize, Serialize, PartialEq, Eq)]
#[serde(rename_all = "camelCase", deny_unknown_fields)]
pub struct LoadSaveRequest {
    pub contract_version: u32,
    pub command: String,
}

#[derive(Clone, Debug, Deserialize, Serialize, PartialEq, Eq)]
#[serde(rename_all = "camelCase", deny_unknown_fields)]
pub struct CommitTransitionRequest {
    pub contract_version: u32,
    pub command: String,
    pub expected_revision: u64,
    pub transition_id: String,
    pub kind: TransitionKind,
    pub precondition: StructuralPrecondition,
    pub proposed_game: GameState,
}

#[derive(Clone, Debug, Deserialize, Serialize, PartialEq, Eq)]
#[serde(rename_all = "camelCase", deny_unknown_fields)]
pub struct ResetSaveRequest {
    pub contract_version: u32,
    pub command: String,
    pub transition_id: String,
    pub expected_revision: Option<u64>,
    pub confirmation: String,
}

#[derive(Clone, Debug, Serialize, PartialEq, Eq)]
#[serde(tag = "tag", rename_all = "camelCase")]
#[allow(clippy::large_enum_variant)]
pub enum LoadSaveResponse {
    Missing {
        #[serde(rename = "contractVersion")]
        contract_version: u32,
        command: &'static str,
    },
    Ready {
        #[serde(rename = "contractVersion")]
        contract_version: u32,
        command: &'static str,
        snapshot: SaveEnvelope,
    },
    Recovered {
        #[serde(rename = "contractVersion")]
        contract_version: u32,
        command: &'static str,
        snapshot: SaveEnvelope,
        source: RecoverySource,
        #[serde(rename = "messageId")]
        message_id: &'static str,
    },
    Corrupt {
        #[serde(rename = "contractVersion")]
        contract_version: u32,
        command: &'static str,
        #[serde(rename = "recoveryId")]
        recovery_id: String,
        #[serde(rename = "messageId")]
        message_id: &'static str,
    },
    IncompatibleNewer {
        #[serde(rename = "contractVersion")]
        contract_version: u32,
        command: &'static str,
        #[serde(rename = "foundSchemaVersion")]
        found_schema_version: u32,
        #[serde(rename = "messageId")]
        message_id: &'static str,
    },
    IoError {
        #[serde(rename = "contractVersion")]
        contract_version: u32,
        command: &'static str,
        retryable: bool,
        #[serde(rename = "messageId")]
        message_id: &'static str,
    },
    WriterOwnershipUnavailable {
        #[serde(rename = "contractVersion")]
        contract_version: u32,
        command: &'static str,
        mode: WriterFailureMode,
        #[serde(rename = "messageId")]
        message_id: &'static str,
    },
}

#[derive(Clone, Copy, Debug, Serialize, PartialEq, Eq)]
#[serde(rename_all = "camelCase")]
pub enum RecoverySource {
    Temporary,
    Backup,
    Migration,
}

#[derive(Clone, Copy, Debug, Serialize, PartialEq, Eq)]
#[serde(rename_all = "camelCase")]
pub enum WriterFailureMode {
    ReadOnly,
    Fatal,
}

#[derive(Clone, Copy, Debug, Serialize, PartialEq, Eq)]
#[serde(rename_all = "kebab-case")]
pub enum PreconditionFailureReason {
    PetMissing,
    PetAlreadyExists,
    ActivityActive,
    ActivityMissing,
    ActivityIdMismatch,
    ActivityNotComplete,
    ActivityAlreadyResolved,
    CompletionReceiptPending,
    ReceiptMissing,
    ReceiptAlreadyAcknowledged,
    TransitionShapeMismatch,
    SaveReadOnly,
}

#[derive(Clone, Copy, Debug, Serialize, PartialEq, Eq)]
#[serde(rename_all = "camelCase")]
pub enum CapacityResource {
    SaveBytes,
    CompletionReceipts,
    CommitLedger,
}

#[derive(Clone, Debug, Serialize, PartialEq, Eq)]
#[serde(tag = "tag", rename_all = "camelCase")]
#[allow(clippy::large_enum_variant)]
pub enum CommitTransitionResponse {
    Committed {
        #[serde(rename = "contractVersion")]
        contract_version: u32,
        command: &'static str,
        snapshot: SaveEnvelope,
        outcome: Option<AppliedOutcome>,
    },
    AlreadyCommitted {
        #[serde(rename = "contractVersion")]
        contract_version: u32,
        command: &'static str,
        snapshot: SaveEnvelope,
        committed: CommittedTransitionResult,
    },
    RetryHorizonExceeded {
        #[serde(rename = "contractVersion")]
        contract_version: u32,
        command: &'static str,
        snapshot: SaveEnvelope,
        #[serde(rename = "ledgerFloorRevision")]
        ledger_floor_revision: u64,
    },
    RevisionConflict {
        #[serde(rename = "contractVersion")]
        contract_version: u32,
        command: &'static str,
        snapshot: SaveEnvelope,
    },
    PreconditionFailed {
        #[serde(rename = "contractVersion")]
        contract_version: u32,
        command: &'static str,
        snapshot: SaveEnvelope,
        reason: PreconditionFailureReason,
    },
    CapacityError {
        #[serde(rename = "contractVersion")]
        contract_version: u32,
        command: &'static str,
        resource: CapacityResource,
        #[serde(rename = "messageId")]
        message_id: &'static str,
    },
    InvalidPayload {
        #[serde(rename = "contractVersion")]
        contract_version: u32,
        command: &'static str,
        #[serde(rename = "messageId")]
        message_id: &'static str,
    },
    IoError {
        #[serde(rename = "contractVersion")]
        contract_version: u32,
        command: &'static str,
        retryable: bool,
        #[serde(rename = "messageId")]
        message_id: &'static str,
    },
    WriterOwnershipUnavailable {
        #[serde(rename = "contractVersion")]
        contract_version: u32,
        command: &'static str,
        mode: WriterFailureMode,
        #[serde(rename = "messageId")]
        message_id: &'static str,
    },
}

#[derive(Clone, Debug, Serialize, PartialEq, Eq)]
#[serde(tag = "tag", rename_all = "camelCase")]
pub enum ResetSaveResponse {
    Reset {
        #[serde(rename = "contractVersion")]
        contract_version: u32,
        command: &'static str,
    },
    IoError {
        #[serde(rename = "contractVersion")]
        contract_version: u32,
        command: &'static str,
        retryable: bool,
        #[serde(rename = "messageId")]
        message_id: &'static str,
    },
    WriterOwnershipUnavailable {
        #[serde(rename = "contractVersion")]
        contract_version: u32,
        command: &'static str,
        mode: WriterFailureMode,
        #[serde(rename = "messageId")]
        message_id: &'static str,
    },
}
