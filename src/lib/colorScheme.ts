/**
 * Khách tự chọn giao diện sáng/tối (lưu riêng từng thiết bị, không đụng cài đặt của admin).
 * Màu thật do buildThemeCss tạo ra (khối `:root[data-scheme="light"]`); ở đây chỉ đặt
 * thuộc tính trên <html> và nhớ lựa chọn.
 */
export const SCHEME_STORAGE_KEY = "sk.scheme";
export type Scheme = "default" | "light";

export const parseScheme = (raw: unknown): Scheme => (raw === "light" ? "light" : "default");

/** Chạy rất sớm trong <head> (trước khi vẽ) để không nháy tối → sáng. */
export const SCHEME_BOOT_SCRIPT = `try{if(localStorage.getItem(${JSON.stringify(SCHEME_STORAGE_KEY)})==="light")document.documentElement.setAttribute("data-scheme","light")}catch(e){}`;

export function readScheme(): Scheme {
  if (typeof document === "undefined") return "default";
  return document.documentElement.getAttribute("data-scheme") === "light" ? "light" : "default";
}

export function applyScheme(scheme: Scheme) {
  if (scheme === "light") document.documentElement.setAttribute("data-scheme", "light");
  else document.documentElement.removeAttribute("data-scheme");
  try {
    if (scheme === "light") localStorage.setItem(SCHEME_STORAGE_KEY, "light");
    else localStorage.removeItem(SCHEME_STORAGE_KEY);
  } catch {
    /* Lưu trữ bị chặn: lựa chọn chỉ có tác dụng trong phiên này. */
  }
}
