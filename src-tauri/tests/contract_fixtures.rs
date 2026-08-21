use std::fs;
use std::path::{Path, PathBuf};

use kbogochi_pets_lib::validation::{decode_save, ValidationError};

fn contract_root() -> PathBuf {
    Path::new(env!("CARGO_MANIFEST_DIR"))
        .parent()
        .unwrap()
        .join("docs/contracts/save/fixtures/v1")
}

#[test]
fn canonical_valid_save_fixtures_are_accepted() {
    let valid = contract_root().join("valid");
    for entry in fs::read_dir(valid).unwrap() {
        let path = entry.unwrap().path();
        let bytes = fs::read(&path).unwrap();
        assert!(
            decode_save(&bytes).is_ok(),
            "fixture should pass: {}",
            path.display()
        );
    }
}

#[test]
fn canonical_invalid_save_fixtures_are_rejected_or_classified() {
    let invalid = contract_root().join("invalid");
    for entry in fs::read_dir(invalid).unwrap() {
        let path = entry.unwrap().path();
        let bytes = fs::read(&path).unwrap();
        let result = decode_save(&bytes);
        assert!(result.is_err(), "fixture should fail: {}", path.display());
        if path.file_name().and_then(|name| name.to_str()) == Some("newer-save.json") {
            assert!(matches!(result, Err(ValidationError::NewerSchema(_))));
        }
    }
}
