/**
 * Rebuilds the browser-facing base URL from the incoming request headers.
 * `new URL(req.url).origin` returns the *internal* address (often
 * `http://0.0.0.0:3000` behind a proxy), which the browser cannot follow.
 *
 * We deliberately don't trust `x-forwarded-proto` because some sandbox
 * proxies forward requests internally over HTTP even when the public
 * endpoint is HTTPS.  Instead: any real domain gets HTTPS, only
 * localhost/loopback stays HTTP.
 */
export function publicOrigin(req: Request): string {
  const host =
    req.headers.get("x-forwarded-host") ??
    req.headers.get("host") ??
    new URL(req.url).host;

  const hostname = host.split(":")[0] ?? host;
  const isLocal =
    hostname === "localhost" ||
    hostname === "0.0.0.0" ||
    hostname.startsWith("127.") ||
    hostname.startsWith("192.168.") ||
    hostname.startsWith("10.");

  const proto = isLocal ? "http" : "https";
  return `${proto}://${host}`;
}
