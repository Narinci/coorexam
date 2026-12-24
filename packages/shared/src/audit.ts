export const auditSeverities = ["info", "warning", "critical"] as const;
export type AuditSeverity = (typeof auditSeverities)[number];

export interface DeviceInfo {
  ipAddress: string;
  userAgent: string;
  deviceType: string;
  os: string;
  browser: string;
  country: string | null;
}

type HeaderSource = Headers | Record<string, string | null | undefined>;

function readHeader(source: HeaderSource, name: string): string {
  if (source instanceof Headers) {
    return source.get(name) ?? "";
  }
  const lower = name.toLowerCase();
  for (const [key, value] of Object.entries(source)) {
    if (key.toLowerCase() === lower && value) return value;
  }
  return "";
}

function detectOs(ua: string): string {
  if (/iphone|ipad|ipod/i.test(ua)) return "iOS";
  if (/android/i.test(ua)) return "Android";
  if (/windows/i.test(ua)) return "Windows";
  if (/mac os x|macintosh/i.test(ua)) return "macOS";
  if (/linux/i.test(ua)) return "Linux";
  return "Unknown";
}

function detectBrowser(ua: string): string {
  if (/coorexamdesktop|tauri/i.test(ua)) return "Coorexam Desktop";
  if (/edg\//i.test(ua)) return "Edge";
  if (/firefox\//i.test(ua)) return "Firefox";
  if (/chrome\//i.test(ua) && !/edg\//i.test(ua)) return "Chrome";
  if (/safari\//i.test(ua) && !/chrome\//i.test(ua)) return "Safari";
  return "Unknown";
}

function detectDeviceType(ua: string): string {
  if (/coorexamdesktop|tauri/i.test(ua)) return "Desktop App";
  if (/ipad|tablet/i.test(ua)) return "Tablet";
  if (/mobile|iphone|android/i.test(ua)) return "Mobile";
  return "Desktop";
}

export function parseDeviceInfo(headers: HeaderSource): DeviceInfo {
  const cfIp = readHeader(headers, "cf-connecting-ip").trim();
  const forwarded = readHeader(headers, "x-forwarded-for").split(",")[0]?.trim() ?? "";
  const realIp = readHeader(headers, "x-real-ip").trim();
  const rawIp = cfIp || forwarded || realIp || "127.0.0.1";
  const ipAddress = rawIp === "::1" || rawIp === "::ffff:127.0.0.1" ? "127.0.0.1" : rawIp.replace(/^::ffff:/, "");

  const userAgent = readHeader(headers, "user-agent").trim() || "unknown";
  const country =
    readHeader(headers, "x-vercel-ip-country").trim() ||
    readHeader(headers, "cf-ipcountry").trim() ||
    null;

  return {
    ipAddress,
    userAgent,
    deviceType: detectDeviceType(userAgent),
    os: detectOs(userAgent),
    browser: detectBrowser(userAgent),
    country,
  };
}
