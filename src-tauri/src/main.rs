#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

mod claude_hooks;
mod desk;
mod hook_server;
mod lines;
mod settings;
mod world;

use std::sync::Mutex;
use tauri::{
    menu::{Menu, MenuItem, PredefinedMenuItem},
    tray::TrayIconBuilder,
    AppHandle, Emitter, Manager, RunEvent, State, WebviewUrl, WebviewWindowBuilder,
};

use settings::Settings;
use world::World;

pub struct AppState {
    pub world: Mutex<World>,
    pub settings: Mutex<Settings>,
}

fn open_settings_window(app: &AppHandle) {
    if let Some(w) = app.get_webview_window("settings") {
        let _ = w.show();
        let _ = w.unminimize();
        let _ = w.set_focus();
        return;
    }
    let _ = WebviewWindowBuilder::new(app, "settings", WebviewUrl::App("settings.html".into()))
        .title("Claude Pet")
        .inner_size(900.0, 680.0)
        .min_inner_size(640.0, 520.0)
        .center()
        .build();
}

fn apply_settings(app: &AppHandle, next: Settings) -> Result<(), String> {
    let next = next.sanitized();
    let state = app.state::<AppState>();
    let old = state.settings.lock().unwrap().clone();
    settings::save(app, &next)?;
    *state.settings.lock().unwrap() = next.clone();
    if old.break_minutes != next.break_minutes {
        state.world.lock().unwrap().reset_break();
    }
    if old.pets != next.pets || old.scale != next.scale {
        world::respawn(app);
    }
    let _ = app.emit("settings://changed", next);
    Ok(())
}

fn toggle_hidden(app: &AppHandle) {
    let mut next = app.state::<AppState>().settings.lock().unwrap().clone();
    next.hidden = !next.hidden;
    let _ = apply_settings(app, next);
}

#[tauri::command]
async fn get_settings(state: State<'_, AppState>) -> Result<Settings, String> {
    Ok(state.settings.lock().unwrap().clone())
}

#[tauri::command]
async fn save_settings(app: AppHandle, settings: Settings) -> Result<(), String> {
    apply_settings(&app, settings)
}

#[tauri::command]
async fn open_settings(app: AppHandle) -> Result<(), String> {
    open_settings_window(&app);
    Ok(())
}

#[tauri::command]
async fn overlay_ready(state: State<'_, AppState>) -> Result<(), String> {
    state.world.lock().unwrap().request_frame();
    Ok(())
}

#[tauri::command]
async fn pet_poke(state: State<'_, AppState>, id: String) -> Result<(), String> {
    state.world.lock().unwrap().poke(&id);
    Ok(())
}

#[tauri::command]
async fn pet_drag_start(app: AppHandle, state: State<'_, AppState>, id: String) -> Result<(), String> {
    let (x, y) = world::cursor_now(&app).ok_or("không đọc được vị trí chuột")?;
    state.world.lock().unwrap().drag_start(&id, x, y);
    Ok(())
}

#[tauri::command]
async fn pet_drag_end(state: State<'_, AppState>, id: String) -> Result<(), String> {
    state.world.lock().unwrap().drag_end(&id);
    Ok(())
}

#[tauri::command]
async fn hooks_status(app: AppHandle) -> Result<bool, String> {
    Ok(claude_hooks::status(&app))
}

#[tauri::command]
async fn install_hooks(app: AppHandle) -> Result<String, String> {
    claude_hooks::install(&app)
}

#[tauri::command]
async fn uninstall_hooks(app: AppHandle) -> Result<(), String> {
    claude_hooks::uninstall(&app)
}

#[tauri::command]
async fn test_event(app: AppHandle, name: String) -> Result<(), String> {
    world::external_event(&app, &name, None);
    Ok(())
}

fn build_tray(app: &AppHandle) -> tauri::Result<()> {
    let open = MenuItem::with_id(app, "open", "Chọn pet…", true, None::<&str>)?;
    let toggle = MenuItem::with_id(app, "toggle", "Ẩn / hiện pet", true, None::<&str>)?;
    let party = MenuItem::with_id(app, "party", "Nhảy múa 🎉", true, None::<&str>)?;
    let sep = PredefinedMenuItem::separator(app)?;
    let quit = MenuItem::with_id(app, "quit", "Thoát", true, None::<&str>)?;
    let menu = Menu::with_items(app, &[&open, &toggle, &party, &sep, &quit])?;
    let mut tray = TrayIconBuilder::with_id("main")
        .tooltip("Claude Pet")
        .menu(&menu)
        .show_menu_on_left_click(true)
        .on_menu_event(|app, event| match event.id().as_ref() {
            "open" => open_settings_window(app),
            "toggle" => toggle_hidden(app),
            "party" => world::external_event(app, "party", None),
            "quit" => app.exit(0),
            _ => {}
        });
    if let Some(icon) = app.default_window_icon() {
        tray = tray.icon(icon.clone());
    }
    tray.build(app)?;
    Ok(())
}

fn main() {
    let Some(listener) = hook_server::claim() else {
        hook_server::wake_existing();
        return;
    };
    tauri::Builder::default()
        .invoke_handler(tauri::generate_handler![
            get_settings,
            save_settings,
            open_settings,
            overlay_ready,
            pet_poke,
            pet_drag_start,
            pet_drag_end,
            hooks_status,
            install_hooks,
            uninstall_hooks,
            test_event
        ])
        .setup(move |app| {
            #[cfg(target_os = "macos")]
            app.set_activation_policy(tauri::ActivationPolicy::Accessory);
            let handle = app.handle().clone();
            let (settings, first_run) = settings::load(&handle);
            app.manage(AppState {
                world: Mutex::new(World::default()),
                settings: Mutex::new(settings),
            });
            build_tray(&handle)?;
            hook_server::start(handle.clone(), listener);
            world::respawn(&handle);
            world::start_loop(handle.clone());
            if first_run {
                open_settings_window(&handle);
            }
            Ok(())
        })
        .build(tauri::generate_context!())
        .expect("không khởi động được Claude Pet")
        .run(|_app, event| {
            if let RunEvent::ExitRequested { api, code, .. } = event {
                if code.is_none() {
                    api.prevent_exit();
                }
            }
        });
}
