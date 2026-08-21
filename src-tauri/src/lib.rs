pub mod contract;
pub mod store;
pub mod validation;

use std::path::PathBuf;
use std::sync::{Arc, Mutex};

use serde_json::Value;
use tauri::{Emitter, Manager, State, WindowEvent};

use contract::{
    CommitTransitionRequest, CommitTransitionResponse, LoadSaveRequest, LoadSaveResponse,
    ResetSaveRequest, ResetSaveResponse, WriterFailureMode, CONTRACT_VERSION,
};
use store::{SaveStore, SystemClock};
use validation::decode_bounded;

struct NativeState {
    store: Mutex<SaveStore>,
    writer_available: bool,
}

impl NativeState {
    fn new(directory: PathBuf) -> Self {
        Self {
            store: Mutex::new(SaveStore::new(directory, Arc::new(SystemClock))),
            writer_available: true,
        }
    }
}

#[tauri::command]
fn load_save(state: State<'_, NativeState>, request: Value) -> LoadSaveResponse {
    if !state.writer_available {
        return LoadSaveResponse::WriterOwnershipUnavailable {
            contract_version: CONTRACT_VERSION,
            command: "load_save",
            mode: WriterFailureMode::Fatal,
            message_id: "writer.ownership-unavailable",
        };
    }
    let request: LoadSaveRequest = match decode_bounded(request) {
        Ok(request) => request,
        Err(_) => {
            return LoadSaveResponse::IoError {
                contract_version: CONTRACT_VERSION,
                command: "load_save",
                retryable: false,
                message_id: "load.invalid-payload",
            }
        }
    };
    if request.contract_version != CONTRACT_VERSION || request.command != "load_save" {
        return LoadSaveResponse::IoError {
            contract_version: CONTRACT_VERSION,
            command: "load_save",
            retryable: false,
            message_id: "load.invalid-payload",
        };
    }
    match state.store.lock() {
        Ok(mut store) => store.load(),
        Err(_) => LoadSaveResponse::IoError {
            contract_version: CONTRACT_VERSION,
            command: "load_save",
            retryable: false,
            message_id: "load.operation-queue-unavailable",
        },
    }
}

#[tauri::command]
fn commit_transition(state: State<'_, NativeState>, request: Value) -> CommitTransitionResponse {
    if !state.writer_available {
        return CommitTransitionResponse::WriterOwnershipUnavailable {
            contract_version: CONTRACT_VERSION,
            command: "commit_transition",
            mode: WriterFailureMode::Fatal,
            message_id: "writer.ownership-unavailable",
        };
    }
    let request: CommitTransitionRequest = match decode_bounded(request) {
        Ok(request) => request,
        Err(_) => {
            return CommitTransitionResponse::InvalidPayload {
                contract_version: CONTRACT_VERSION,
                command: "commit_transition",
                message_id: "commit.invalid-payload",
            }
        }
    };
    match state.store.lock() {
        Ok(mut store) => store.commit(request),
        Err(_) => CommitTransitionResponse::IoError {
            contract_version: CONTRACT_VERSION,
            command: "commit_transition",
            retryable: false,
            message_id: "commit.operation-queue-unavailable",
        },
    }
}

#[tauri::command]
fn reset_save(state: State<'_, NativeState>, request: Value) -> ResetSaveResponse {
    if !state.writer_available {
        return ResetSaveResponse::WriterOwnershipUnavailable {
            contract_version: CONTRACT_VERSION,
            command: "reset_save",
            mode: WriterFailureMode::Fatal,
            message_id: "writer.ownership-unavailable",
        };
    }
    let request: ResetSaveRequest = match decode_bounded(request) {
        Ok(request) => request,
        Err(_) => {
            return ResetSaveResponse::IoError {
                contract_version: CONTRACT_VERSION,
                command: "reset_save",
                retryable: false,
                message_id: "reset.invalid-payload",
            }
        }
    };
    match state.store.lock() {
        Ok(mut store) => store.reset(request),
        Err(_) => ResetSaveResponse::IoError {
            contract_version: CONTRACT_VERSION,
            command: "reset_save",
            retryable: false,
            message_id: "reset.operation-queue-unavailable",
        },
    }
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    let mut builder = tauri::Builder::default();

    // D-09: register single-instance ownership before state, commands, or any
    // future plugin that could observe gameplay state. Forwarded args/cwd are
    // intentionally ignored; the callback carries no user or save payload.
    #[cfg(any(target_os = "macos", target_os = "windows", target_os = "linux"))]
    {
        builder = builder.plugin(tauri_plugin_single_instance::init(|app, _args, _cwd| {
            if let Some(window) = app.get_webview_window("main") {
                let _ = window.unminimize();
                let _ = window.show();
                let _ = window.set_focus();
                let _ = window.emit("native-resume", ());
            }
        }));
    }

    builder
        .setup(|app| {
            let directory = app.path().app_data_dir()?;
            app.manage(NativeState::new(directory));
            Ok(())
        })
        .on_window_event(|window, event| {
            if matches!(event, WindowEvent::Focused(true)) {
                let _ = window.emit("native-resume", ());
            }
        })
        .invoke_handler(tauri::generate_handler![
            load_save,
            commit_transition,
            reset_save
        ])
        .run(tauri::generate_context!())
        .expect("fatal Tauri startup failure");
}
