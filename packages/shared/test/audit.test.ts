import { describe, expect, it } from "vitest";
import { parseDeviceInfo } from "../src/audit";

describe("parseDeviceInfo", () => {
  it("parses Windows Chrome user agent and forwarded IP", () => {
    const info = parseDeviceInfo({
      "x-forwarded-for": "203.0.113.42, 10.0.0.1",
      "user-agent":
        "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
      "x-vercel-ip-country": "AZ",
    });

    expect(info.ipAddress).toBe("203.0.113.42");
    expect(info.os).toBe("Windows");
    expect(info.browser).toBe("Chrome");
    expect(info.deviceType).toBe("Desktop");
    expect(info.country).toBe("AZ");
  });

  it("identifies Coorexam Tauri Desktop app", () => {
    const info = parseDeviceInfo({
      "cf-connecting-ip": "198.51.100.7",
      "user-agent": "CoorexamDesktop/0.1.0 (Macintosh; Intel Mac OS X 14_5)",
      "cf-ipcountry": "DE",
    });

    expect(info.ipAddress).toBe("198.51.100.7");
    expect(info.os).toBe("macOS");
    expect(info.browser).toBe("Coorexam Desktop");
    expect(info.deviceType).toBe("Desktop App");
    expect(info.country).toBe("DE");
  });

  it("identifies mobile devices safely with missing headers", () => {
    const info = parseDeviceInfo({
      "user-agent": "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 Mobile/15E148 Safari/604.1",
    });

    expect(info.ipAddress).toBe("127.0.0.1");
    expect(info.os).toBe("iOS");
    expect(info.browser).toBe("Safari");
    expect(info.deviceType).toBe("Mobile");
    expect(info.country).toBeNull();
  });
});
