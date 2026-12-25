# Claude Pet

Thú cưng 3D phong cách hoạt hình (Three.js + Tauri) chạy tự do trên màn hình **macOS** và **Windows**: đi trên taskbar/Dock, leo lên cửa sổ, kéo thả ném được, trò chuyện với nhau bằng slang Gen Z và phản ứng theo **Claude Code**.

<p align="center">
  <a href="https://github.com/mwang3823/claude-pet/releases/latest/download/ClaudePet-Mac.zip"><img alt="Tải cho macOS" src="https://img.shields.io/badge/T%E1%BA%A3i%20cho-macOS-111111?style=for-the-badge&logo=apple&logoColor=white"></a>
  &nbsp;
  <a href="https://github.com/mwang3823/claude-pet/releases/latest/download/ClaudePet-Windows.zip"><img alt="Tải cho Windows" src="https://img.shields.io/badge/T%E1%BA%A3i%20cho-Windows-0078D4?style=for-the-badge&logo=windows&logoColor=white"></a>
</p>

<p align="center"><sub>macOS 10.15+ (Intel &amp; Apple Silicon) · Windows 10/11 · <a href="https://github.com/mwang3823/claude-pet/releases">Tất cả phiên bản</a></sub></p>

![Gấu Trúc Meme với các biểu cảm](docs/panda-emotes.png)

## Tính năng

- **16 pet**: mèo, chó, cáo, chim, rồng, slime, bánh bao, ma, robot và **Gấu Trúc Meme** (mới ở 0.2.0).
- **Leo trèo & phiêu lưu**: nhảy lên nóc cửa sổ (Chrome, VS Code…), leo cạnh cửa sổ/màn hình, đi theo khi bạn kéo cửa sổ, rơi xuống khi cửa sổ đóng, tự đi sang màn hình khác.
- **Pet trò chuyện**: khi gặp nhau pet tán gẫu (hơn 70 đoạn hội thoại), đập tay, đuổi bắt, đánh thức nhau, an ủi bạn bị ngã.
- **Biểu cảm theo câu nói**: mặt pet đổi theo nội dung đang nói (khóc, cười đểu, sốc, yêu…).
- **Claude Code**: pet ăn mừng khi Claude làm xong, gọi bạn khi Claude đang chờ.
- **Nhẹ**: mỗi màn hình dùng 1 lớp phủ trong suốt vẽ chung mọi pet, RAM gần như không tăng theo số pet (~170 MB tổng trên macOS).

## Cài đặt

Bấm nút **Tải cho macOS / Windows** ở đầu trang, giải nén file zip, hoặc tự build theo mục [Build](#build).

### macOS (Intel & Apple Silicon)

1. Nhấp đúp `ClaudePet-Mac.dmg` → kéo **Claude Pet** vào **Applications**.
2. Mở Claude Pet từ Applications.
3. App chưa được Apple công chứng nên lần đầu bị chặn: **System Settings → Privacy & Security → Open Anyway**, hoặc chạy:
   ```bash
   xattr -dr com.apple.quarantine "/Applications/Claude Pet.app"
   ```

### Windows 10/11

- `ClaudePet-Setup.exe`: nhấp đúp để cài (shortcut Desktop + Start Menu, gỡ trong Settings → Apps).
- `ClaudePet-portable.exe`: nhấp đúp là chạy, không cần cài.
- Exe chưa ký số nên SmartScreen hỏi lần đầu: **More info → Run anyway**.

Lần đầu mở app sẽ hiện màn hình chọn pet. Khi app đang chạy, nhấp đúp icon lần nữa cũng mở lại màn hình này.

### Cập nhật máy đã cài bản cũ

| Máy | Cách cập nhật |
|---|---|
| macOS | Chuột phải `Update-Mac.command` → **Open**: tự tắt app, thay app trong Applications, mở lại |
| Windows | Nhấp đúp `Update-Windows.bat`: tự tắt app, cài đè im lặng, mở lại |

Cài đặt pet và hook Claude Code được giữ nguyên. Mở `.dmg` / `Setup.exe` như cài mới cũng cài đè được.

## Sử dụng

- **Icon khay hệ thống (Windows) / thanh menu (macOS)**: Chọn pet…, Ẩn / hiện pet, Nhảy múa, Thoát.
- **Click** pet: pet nhảy và nói. **Kéo thả**: ném pet đi. **Chuột phải**: mở màn hình chọn pet.
- **Màn hình chọn pet**: chọn 1 hoặc nhiều pet (tối đa 12, mỗi loại tối đa 5), kích thước, tốc độ, khung hình 30/60/90/120 fps, chế độ yên tĩnh, nhắc nghỉ Pomodoro.

### Gấu Trúc Meme

Lấy cảm hứng từ meme gấu trúc: mặt lầy, cà khịa, 9 biểu cảm.

| Thẻ | Biểu cảm |
|---|---|
| `smug` | Mắt híp, nhếch mép, nhướng mày |
| `cry` | Nhắm mắt, 2 dòng nước mắt, mồm khóc to |
| `love` | Má hồng, mắt cong, tim bay |
| `angry` | Mày chữ V, gân đỏ, lắc đầu |
| `shock` | Mắt trắng tròn, miệng chữ O, giơ tay |
| `meh` | Mắt lim dim liếc ngang, miệng thẳng |
| `ok` | Cười đểu kèm tay 👌 |
| `tired` | Quầng thâm, mắt lờ đờ |
| `bye` | Quay mặt, vẫy tay "Cáo từ!" |

Câu thoại mở đầu bằng thẻ sẽ đổi mặt pet trong lúc nói, ví dụ `[cry]Đã xem không rep`. Gấu trúc dùng đúng biểu cảm; pet khác quy về vui / buồn / ngạc nhiên. Khi có gấu trúc trong cặp, pet ưu tiên các đoạn hội thoại meme (cà khịa, Gen Z, tình yêu, dân IT, vô tri).

## Claude Code

Trong màn hình chọn pet bấm **Cài hook**: app thêm hook vào `~/.claude/settings.json` (có backup `settings.json.claude-pet.bak`).

| Sự kiện | Pet |
|---|---|
| `Stop` | Nhảy mừng "Claude làm xong rồi!" |
| `Notification` | Nhảy lên gọi "Claude đang chờ bạn" |
| `UserPromptSubmit` | Ngồi suy nghĩ |
| `SessionStart` | Thức dậy chào |

Gửi sự kiện tuỳ ý từ script khác (server chỉ nghe ở `127.0.0.1`):

```bash
curl -X POST http://127.0.0.1:47823/event -d '{"event":"say","text":"[love]Build xong!"}'
curl -X POST http://127.0.0.1:47823/event -d '{"event":"party"}'
```

`event`: `party` · `happy` · `jump` · `sad` · `think` · `wake` · `say`.

## Build

Cần [Node.js LTS](https://nodejs.org) và [Rust](https://rustup.rs).

### macOS

```bash
./build-mac.sh
```

Kết quả: `release/ClaudePet-Mac/` (`.dmg`, `.app`, `Update-Mac.command`, hướng dẫn) và `release/ClaudePet-Mac.zip`. Bản universal chạy cả Intel lẫn Apple Silicon.

### Windows (build trên máy Windows)

Cài thêm [Visual Studio Build Tools 2022](https://visualstudio.microsoft.com/visual-cpp-build-tools/) → **Desktop development with C++**, rồi mở PowerShell trong thư mục dự án:

```powershell
powershell -ExecutionPolicy Bypass -File .\build-windows.ps1
```

### Windows (build chéo trên Mac)

Cài một lần:

```bash
brew install nsis llvm lld
cargo install --locked cargo-xwin
```

Rồi:

```bash
./build-windows-on-mac.sh
```

Kết quả: `release/ClaudePet-Windows/` (`Setup.exe`, `portable.exe`, `Update-Windows.bat`, hướng dẫn) và `release/ClaudePet-Windows.zip`.

### Phát hành bản mới

1. Tăng `version` trong `package.json`, `src-tauri/Cargo.toml`, `src-tauri/tauri.conf.json`.
2. Chạy `./build-mac.sh` và `./build-windows-on-mac.sh` (hoặc `build-windows.ps1`).
3. Đăng `release/ClaudePet-Mac.zip` và `release/ClaudePet-Windows.zip` lên GitHub Release mới (giữ nguyên tên file để nút tải luôn trỏ tới bản mới nhất):
   ```bash
   gh release create v0.2.0 release/ClaudePet-Mac.zip release/ClaudePet-Windows.zip --title "Claude Pet 0.2.0" --notes "..."
   ```
4. Máy cũ tải bản mới và chạy script `Update-*` để cập nhật.

## Phát triển

```bash
npm install
npm run dev        # xem trước trong trình duyệt
npm run app:dev    # chạy app thật (cần Rust)
```

Xem trước pet và biểu cảm trong trình duyệt:

```
http://localhost:1420/overlay.html?kinds=panda,panda,panda&a=idle&size=230&emote=smug,cry,love
```

**Thêm pet**: thêm một mục trong `src/pets/index.ts`, dùng các rig trong `src/three/rigs/` (`quadruped`, `bird`, `blob`, `robot`, `chubby`, `panda`). Rig đặt `emotes: true` sẽ nhận biểu cảm thô qua `ph.emote`.

**Thêm hội thoại**: sửa `src-tauri/src/lines.rs` (`CHATS`, `MEME_CHATS`, `SOLO`…). Mỗi câu là `(người nói 0/1, "[thẻ]nội dung")`.

| Đường dẫn | Nội dung |
|---|---|
| `src-tauri/src/world.rs` | Vật lý, hành vi, hội thoại, đa màn hình, click-through |
| `src-tauri/src/lines.rs` | Câu thoại và hội thoại |
| `src-tauri/src/hook_server.rs` | Nhận sự kiện từ Claude Code |
| `src-tauri/src/claude_hooks.rs` | Cài / gỡ hook |
| `src/pets/` | Danh sách pet |
| `src/three/` | Model 3D dựng bằng code, toon shading, animation, biểu cảm |
| `src/overlay/` | Lớp phủ trong suốt vẽ pet và bong bóng chat |
| `src/settings/` | Màn hình chọn pet |
| `packaging/` | Script cập nhật và hướng dẫn kèm theo bản build |
