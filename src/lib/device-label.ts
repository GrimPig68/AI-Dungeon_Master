export function getDeviceLabel(userAgent = ""): string {
  const ua = userAgent.trim();
  if (!ua) {
    return "This device";
  }

  if (/iPad/i.test(ua)) {
    return "iPad";
  }
  if (/iPhone/i.test(ua)) {
    return "iPhone";
  }
  if (/Android/i.test(ua) && /Mobile/i.test(ua)) {
    return "Android phone";
  }
  if (/Android/i.test(ua)) {
    return "Android tablet";
  }
  if (/Macintosh/i.test(ua)) {
    return "Mac";
  }
  if (/Windows/i.test(ua)) {
    return "Windows PC";
  }
  if (/CrOS/i.test(ua)) {
    return "Chromebook";
  }
  if (/Linux/i.test(ua)) {
    return "Linux PC";
  }

  return "Browser";
}
