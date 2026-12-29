fn main() {
    tauri_build::try_build(
        tauri_build::Attributes::new().app_manifest(
            tauri_build::AppManifest::new().commands(&[
                "splice_graphql",
                "splice_response",
                "splice_bridge_ready",
                "mp3_to_wav",
            ]),
        ),
    )
    .expect("failed to run tauri-build");
}
