use std::io::{Read, Write};
use std::net::{TcpListener, TcpStream};
use std::time::Duration;
use tauri::AppHandle;

use crate::world;

pub const PORT: u16 = 47823;

pub fn claim() -> Option<TcpListener> {
    TcpListener::bind(("127.0.0.1", PORT)).ok()
}

pub fn wake_existing() {
    if let Ok(mut s) = TcpStream::connect_timeout(&([127, 0, 0, 1], PORT).into(), Duration::from_millis(500)) {
        let body = r#"{"event":"open"}"#;
        let _ = write!(s, "POST /event HTTP/1.1\r\nHost: 127.0.0.1\r\nContent-Type: application/json\r\nContent-Length: {}\r\nConnection: close\r\n\r\n{}", body.len(), body);
        let _ = s.read(&mut [0u8; 64]);
    }
}

pub fn start(app: AppHandle, listener: TcpListener) {
    std::thread::spawn(move || {
        let server = match tiny_http::Server::from_listener(listener, None) {
            Ok(s) => s,
            Err(e) => {
                eprintln!("claude-pet: không mở được cổng {PORT}: {e}");
                return;
            }
        };
        for mut req in server.incoming_requests() {
            let mut body = String::new();
            let _ = Read::take(req.as_reader(), 1 << 20).read_to_string(&mut body);
            let url = req.url().to_string();
            let _ = req.respond(tiny_http::Response::empty(204));

            let value: serde_json::Value = serde_json::from_str(&body).unwrap_or(serde_json::Value::Null);
            let name = value
                .get("hook_event_name")
                .or_else(|| value.get("event"))
                .and_then(|v| v.as_str())
                .map(str::to_owned)
                .or_else(|| url.strip_prefix("/event/").map(str::to_owned))
                .unwrap_or_default();
            let text = value
                .get("text")
                .and_then(|v| v.as_str())
                .map(|t| t.chars().take(120).collect::<String>());
            if name == "open" {
                crate::open_settings_window(&app);
            } else {
                world::external_event(&app, &name, text);
            }
        }
    });
}
