// // Remote image hosts: Cloudinary, the API host itself, and anything listed in NEXT_PUBLIC_IMAGE_HOSTS (comma separated).
// const patterns = new Map([['res.cloudinary.com', { protocol: 'https', hostname: 'res.cloudinary.com' }]]);
// try {
//   if (process.env.NEXT_PUBLIC_API_URL) {
//     const u = new URL(process.env.NEXT_PUBLIC_API_URL);
//     patterns.set(u.hostname, { protocol: u.protocol.replace(':', ''), hostname: u.hostname });
//   }
// } catch { /* invalid URL: ignore */ }
// (process.env.NEXT_PUBLIC_IMAGE_HOSTS ?? '').split(',').map((s) => s.trim()).filter(Boolean)
//   .forEach((hostname) => patterns.set(hostname, { protocol: 'https', hostname }));

// /** @type {import('next').NextConfig} */
// export default { images: { remotePatterns: [...patterns.values()] } };
// Remote image hosts: Cloudinary, the API host itself, and anything listed in NEXT_PUBLIC_IMAGE_HOSTS (comma separated).
const patterns = new Map([
  ["res.cloudinary.com", { protocol: "https", hostname: "res.cloudinary.com" }],
]);
try {
  if (process.env.NEXT_PUBLIC_API_URL) {
    const u = new URL(process.env.NEXT_PUBLIC_API_URL);
    patterns.set(u.hostname, {
      protocol: u.protocol.replace(":", ""),
      hostname: u.hostname,
    });
  }
} catch {
  /* invalid URL: ignore */
}
(process.env.NEXT_PUBLIC_IMAGE_HOSTS ?? "")
  .split(",")
  .map((s) => s.trim())
  .filter(Boolean)
  .forEach((hostname) =>
    patterns.set(hostname, { protocol: "https", hostname })
  );

/** @type {import('next').NextConfig} */
export default {
  images: { remotePatterns: [...patterns.values()] },

  async rewrites() {
    // Server-side only: used as the proxy target for /api/* so the browser
    // never makes a cross-origin request (no CORS involved).
    // Set API_PROXY_TARGET to the ngrok address, e.g.
    //   API_PROXY_TARGET=https://noncustodial-araneose-staci.ngrok-free.dev
    // Fallback to NEXT_PUBLIC_API_URL when it is an absolute URL.
    let target = process.env.API_PROXY_TARGET;
    if (!target && process.env.NEXT_PUBLIC_API_URL) {
      try {
        const u = new URL(process.env.NEXT_PUBLIC_API_URL);
        target = u.origin;
      } catch {
        /* relative or invalid URL: ignore */
      }
    }
    if (!target) return [];

    return [
      {
        source: "/api/:path*",
        destination: `${target.replace(/\/$/, "")}/api/v1/:path*`,
      },
    ];
  },
};
