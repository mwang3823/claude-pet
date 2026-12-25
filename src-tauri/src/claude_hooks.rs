use serde_json::{json, Value};
use std::{fs, path::PathBuf};
use tauri::{AppHandle, Manager};

const MARK: &str = "127.0.0.1:47823";
const EVENTS: [&str; 4] = ["Stop", "Notification", "UserPromptSubmit", "SessionStart"];
const COMMAND: &str = "curl -s -m 1 -X POST --data-binary @- http://127.0.0.1:47823/event || exit 0";

fn settings_path(app: &AppHandle) -> Result<PathBuf, String> {
    app.path()
        .home_dir()
        .map(|h| h.join(".claude").join("settings.json"))
        .map_err(|e| e.to_string())
}

fn read(path: &PathBuf) -> Result<Value, String> {
    if !path.exists() {
        return Ok(json!({}));
    }
    let text = fs::read_to_string(path).map_err(|e| e.to_string())?;
    if text.trim().is_empty() {
        return Ok(json!({}));
    }
    serde_json::from_str(&text).map_err(|e| format!("settings.json không hợp lệ: {e}"))
}

fn write(path: &PathBuf, root: &Value) -> Result<(), String> {
    if let Some(dir) = path.parent() {
        fs::create_dir_all(dir).map_err(|e| e.to_string())?;
    }
    if path.exists() {
        let _ = fs::copy(path, path.with_extension("json.claude-pet.bak"));
    }
    let text = serde_json::to_string_pretty(root).map_err(|e| e.to_string())?;
    fs::write(path, text + "\n").map_err(|e| e.to_string())
}

pub fn status(app: &AppHandle) -> bool {
    settings_path(app)
        .ok()
        .and_then(|p| fs::read_to_string(p).ok())
        .map(|t| t.contains(MARK))
        .unwrap_or(false)
}

pub fn install(app: &AppHandle) -> Result<String, String> {
    let path = settings_path(app)?;
    let mut root = read(&path)?;
    let obj = root.as_object_mut().ok_or("settings.json không phải object")?;
    let hooks = obj
        .entry("hooks")
        .or_insert_with(|| json!({}))
        .as_object_mut()
        .ok_or("mục hooks không phải object")?;
    for ev in EVENTS {
        let list = hooks
            .entry(ev)
            .or_insert_with(|| json!([]))
            .as_array_mut()
            .ok_or("mục hook không phải mảng")?;
        if !list.iter().any(|g| g.to_string().contains(MARK)) {
            list.push(json!({ "hooks": [{ "type": "command", "command": COMMAND, "timeout": 3 }] }));
        }
    }
    write(&path, &root)?;
    Ok(path.display().to_string())
}

pub fn uninstall(app: &AppHandle) -> Result<(), String> {
    let path = settings_path(app)?;
    if !path.exists() {
        return Ok(());
    }
    let mut root = read(&path)?;
    let Some(hooks) = root.get_mut("hooks").and_then(|h| h.as_object_mut()) else {
        return Ok(());
    };
    for ev in EVENTS {
        let empty = match hooks.get_mut(ev).and_then(|l| l.as_array_mut()) {
            Some(list) => {
                list.retain(|g| !g.to_string().contains(MARK));
                list.is_empty()
            }
            None => false,
        };
        if empty {
            hooks.remove(ev);
        }
    }
    write(&path, &root)
}
