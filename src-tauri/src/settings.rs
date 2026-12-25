use serde::{Deserialize, Serialize};
use std::{fs, path::PathBuf};
use tauri::{AppHandle, Manager};

pub const MAX_PETS: usize = 12;

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
#[serde(default, rename_all = "camelCase")]
pub struct Settings {
    pub pets: Vec<String>,
    pub scale: f64,
    pub speed: f64,
    pub claude_react: bool,
    pub quiet: bool,
    pub break_minutes: u32,
    pub hidden: bool,
    pub fps: u32,
    pub explore: bool,
    pub chatter: bool,
}

impl Default for Settings {
    fn default() -> Self {
        Self {
            pets: vec!["cat-orange".into()],
            scale: 3.0,
            speed: 1.0,
            claude_react: true,
            quiet: false,
            break_minutes: 0,
            hidden: false,
            fps: 60,
            explore: true,
            chatter: true,
        }
    }
}

impl Settings {
    pub fn sanitized(mut self) -> Self {
        self.pets.retain(|p| !p.is_empty() && p.len() < 64 && p.chars().all(|c| c.is_ascii_alphanumeric() || c == '-'));
        self.pets.truncate(MAX_PETS);
        self.scale = self.scale.round().clamp(2.0, 5.0);
        self.speed = self.speed.clamp(0.3, 3.0);
        self.break_minutes = self.break_minutes.min(240);
        self.fps = [30u32, 60, 90, 120].into_iter().min_by_key(|f| f.abs_diff(self.fps)).unwrap_or(60);
        self
    }
}

fn path(app: &AppHandle) -> Option<PathBuf> {
    app.path().app_config_dir().ok().map(|d| d.join("settings.json"))
}

pub fn load(app: &AppHandle) -> (Settings, bool) {
    match path(app).and_then(|p| fs::read_to_string(p).ok()) {
        Some(text) => (serde_json::from_str::<Settings>(&text).unwrap_or_default().sanitized(), false),
        None => (Settings::default(), true),
    }
}

pub fn save(app: &AppHandle, settings: &Settings) -> Result<(), String> {
    let p = path(app).ok_or("không tìm thấy thư mục cấu hình")?;
    if let Some(dir) = p.parent() {
        fs::create_dir_all(dir).map_err(|e| e.to_string())?;
    }
    let text = serde_json::to_string_pretty(settings).map_err(|e| e.to_string())?;
    fs::write(p, text).map_err(|e| e.to_string())
}
