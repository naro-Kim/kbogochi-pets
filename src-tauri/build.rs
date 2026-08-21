fn main() {
    let manifest =
        tauri_build::AppManifest::new().commands(&["load_save", "commit_transition", "reset_save"]);

    tauri_build::try_build(tauri_build::Attributes::new().app_manifest(manifest))
        .expect("failed to generate the restricted Tauri command manifest");
}
