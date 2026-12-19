const prefix = "#broken-link=";

// Keep the original query and fragment out of both the report and server logs.
export function reportHref(destination: string, pathname: string) {
  if (!destination.startsWith("/") || destination.startsWith("//") || destination.includes("#")) return destination;
  return destination + prefix + encodeURIComponent(pathname.split(/[?#]/, 1)[0]);
}

export function reportMessage(hash: string, origin: string) {
  if (!hash.startsWith(prefix)) return "";
  try {
    const path = decodeURIComponent(hash.slice(prefix.length));
    if (!path.startsWith("/") || path.startsWith("//") || /[?#\\]/.test(path) || [...path].some(c => c.charCodeAt(0) < 32)) return "";
    const url = new URL(path, origin);
    return url.origin === origin ? `404 - ${url.href}\n\n` : "";
  } catch {
    return "";
  }
}
