#[derive(Clone, Copy, Debug, PartialEq)]
pub struct WinRect {
    pub id: u64,
    pub x: f64,
    pub y: f64,
    pub w: f64,
    pub h: f64,
}

pub fn scan() -> Vec<WinRect> {
    imp::scan()
}

#[cfg(target_os = "macos")]
mod imp {
    use super::WinRect;
    use std::ffi::c_void;

    type CFTypeRef = *const c_void;
    type CFArrayRef = *const c_void;
    type CFDictionaryRef = *const c_void;
    type CFStringRef = *const c_void;
    type CFNumberRef = *const c_void;

    #[repr(C)]
    #[derive(Default)]
    struct CGPoint {
        x: f64,
        y: f64,
    }
    #[repr(C)]
    #[derive(Default)]
    struct CGSize {
        width: f64,
        height: f64,
    }
    #[repr(C)]
    #[derive(Default)]
    struct CGRect {
        origin: CGPoint,
        size: CGSize,
    }

    const ON_SCREEN_ONLY: u32 = 1;
    const EXCLUDE_DESKTOP: u32 = 16;
    const NUMBER_SINT64: i64 = 4;
    const NUMBER_FLOAT64: i64 = 6;

    #[link(name = "CoreGraphics", kind = "framework")]
    extern "C" {
        static kCGWindowBounds: CFStringRef;
        static kCGWindowLayer: CFStringRef;
        static kCGWindowOwnerPID: CFStringRef;
        static kCGWindowNumber: CFStringRef;
        static kCGWindowAlpha: CFStringRef;
        fn CGWindowListCopyWindowInfo(option: u32, relative: u32) -> CFArrayRef;
        fn CGRectMakeWithDictionaryRepresentation(dict: CFDictionaryRef, rect: *mut CGRect) -> bool;
    }

    #[link(name = "CoreFoundation", kind = "framework")]
    extern "C" {
        fn CFArrayGetCount(a: CFArrayRef) -> isize;
        fn CFArrayGetValueAtIndex(a: CFArrayRef, i: isize) -> CFTypeRef;
        fn CFDictionaryGetValue(d: CFDictionaryRef, key: CFTypeRef) -> CFTypeRef;
        fn CFNumberGetValue(n: CFNumberRef, kind: i64, out: *mut c_void) -> bool;
        fn CFRelease(v: CFTypeRef);
    }

    unsafe fn int(d: CFDictionaryRef, key: CFStringRef) -> Option<i64> {
        let v = CFDictionaryGetValue(d, key);
        if v.is_null() {
            return None;
        }
        let mut out: i64 = 0;
        CFNumberGetValue(v, NUMBER_SINT64, &mut out as *mut i64 as *mut c_void).then_some(out)
    }

    unsafe fn float(d: CFDictionaryRef, key: CFStringRef) -> Option<f64> {
        let v = CFDictionaryGetValue(d, key);
        if v.is_null() {
            return None;
        }
        let mut out: f64 = 0.0;
        CFNumberGetValue(v, NUMBER_FLOAT64, &mut out as *mut f64 as *mut c_void).then_some(out)
    }

    pub fn scan() -> Vec<WinRect> {
        let me = std::process::id() as i64;
        let mut out = Vec::new();
        unsafe {
            let list = CGWindowListCopyWindowInfo(ON_SCREEN_ONLY | EXCLUDE_DESKTOP, 0);
            if list.is_null() {
                return out;
            }
            for i in 0..CFArrayGetCount(list) {
                let d = CFArrayGetValueAtIndex(list, i);
                if d.is_null() || int(d, kCGWindowLayer) != Some(0) || int(d, kCGWindowOwnerPID) == Some(me) {
                    continue;
                }
                if float(d, kCGWindowAlpha).is_some_and(|a| a < 0.1) {
                    continue;
                }
                let b = CFDictionaryGetValue(d, kCGWindowBounds);
                let mut r = CGRect::default();
                if b.is_null() || !CGRectMakeWithDictionaryRepresentation(b, &mut r) {
                    continue;
                }
                out.push(WinRect {
                    id: int(d, kCGWindowNumber).unwrap_or(0) as u64,
                    x: r.origin.x,
                    y: r.origin.y,
                    w: r.size.width,
                    h: r.size.height,
                });
            }
            CFRelease(list);
        }
        out
    }
}

#[cfg(target_os = "windows")]
mod imp {
    use super::WinRect;
    use std::ffi::c_void;

    type Hwnd = *mut c_void;

    #[repr(C)]
    #[derive(Default)]
    struct Rect {
        left: i32,
        top: i32,
        right: i32,
        bottom: i32,
    }

    const GWL_EXSTYLE: i32 = -20;
    const WS_EX_TOOLWINDOW: isize = 0x80;
    const WS_EX_NOACTIVATE: isize = 0x0800_0000;
    const DWMWA_EXTENDED_FRAME_BOUNDS: u32 = 9;
    const DWMWA_CLOAKED: u32 = 14;

    #[link(name = "user32")]
    extern "system" {
        fn EnumWindows(cb: unsafe extern "system" fn(Hwnd, isize) -> i32, lparam: isize) -> i32;
        fn IsWindowVisible(h: Hwnd) -> i32;
        fn IsIconic(h: Hwnd) -> i32;
        fn GetWindowLongPtrW(h: Hwnd, index: i32) -> isize;
        fn GetWindowThreadProcessId(h: Hwnd, pid: *mut u32) -> u32;
        fn GetWindowTextLengthW(h: Hwnd) -> i32;
        fn GetClassNameW(h: Hwnd, buf: *mut u16, max: i32) -> i32;
        fn GetWindowRect(h: Hwnd, r: *mut Rect) -> i32;
    }

    #[link(name = "dwmapi")]
    extern "system" {
        fn DwmGetWindowAttribute(h: Hwnd, attr: u32, out: *mut c_void, size: u32) -> i32;
    }

    struct Acc {
        me: u32,
        out: Vec<WinRect>,
    }

    unsafe extern "system" fn visit(h: Hwnd, lp: isize) -> i32 {
        let acc = &mut *(lp as *mut Acc);
        if IsWindowVisible(h) == 0 || IsIconic(h) != 0 || GetWindowTextLengthW(h) == 0 {
            return 1;
        }
        let ex = GetWindowLongPtrW(h, GWL_EXSTYLE);
        if ex & (WS_EX_TOOLWINDOW | WS_EX_NOACTIVATE) != 0 {
            return 1;
        }
        let mut pid = 0u32;
        GetWindowThreadProcessId(h, &mut pid);
        if pid == acc.me {
            return 1;
        }
        let mut cloaked = 0u32;
        DwmGetWindowAttribute(h, DWMWA_CLOAKED, &mut cloaked as *mut u32 as *mut c_void, 4);
        if cloaked != 0 {
            return 1;
        }
        let mut buf = [0u16; 32];
        let n = GetClassNameW(h, buf.as_mut_ptr(), 32).max(0) as usize;
        let class = String::from_utf16_lossy(&buf[..n]);
        if matches!(class.as_str(), "Progman" | "WorkerW" | "Shell_TrayWnd" | "Shell_SecondaryTrayWnd") {
            return 1;
        }
        let mut r = Rect::default();
        let ok = DwmGetWindowAttribute(h, DWMWA_EXTENDED_FRAME_BOUNDS, &mut r as *mut Rect as *mut c_void, std::mem::size_of::<Rect>() as u32) == 0
            || GetWindowRect(h, &mut r) != 0;
        if ok {
            acc.out.push(WinRect {
                id: h as usize as u64,
                x: r.left as f64,
                y: r.top as f64,
                w: (r.right - r.left) as f64,
                h: (r.bottom - r.top) as f64,
            });
        }
        1
    }

    pub fn scan() -> Vec<WinRect> {
        let mut acc = Acc { me: std::process::id(), out: Vec::new() };
        unsafe {
            EnumWindows(visit, &mut acc as *mut Acc as isize);
        }
        acc.out
    }
}

#[cfg(not(any(target_os = "macos", target_os = "windows")))]
mod imp {
    pub fn scan() -> Vec<super::WinRect> {
        Vec::new()
    }
}
