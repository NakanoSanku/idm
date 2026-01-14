# AGENTS.md

## Build Commands
- `pnpm dev` - Start Vite dev server (frontend only)
- `pnpm tauri dev` - Run full Tauri app in dev mode
- `pnpm build` - TypeScript check + Vite build
- `pnpm tauri build` - Build production Tauri app
- `cargo check` - Check Rust code (run from src-tauri/)
- `cargo test` - Run Rust tests (run from src-tauri/)

## Architecture
- **Frontend**: React 19 + TypeScript + Vite in `src/`
- **Backend**: Tauri 2 + Rust in `src-tauri/`
- **IPC**: Use `invoke()` from `@tauri-apps/api/core` to call Rust `#[tauri::command]` functions
- Commands registered in `src-tauri/src/lib.rs` via `invoke_handler`

## Code Style
- TypeScript: strict mode, ES2020 target, no unused locals/params
- React: functional components with hooks, default exports
- Rust: snake_case functions, derive Serialize for IPC return types
- Imports: React hooks first, then Tauri API, then local assets/styles
