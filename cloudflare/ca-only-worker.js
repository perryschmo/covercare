// Cloudflare Worker: California-only access for cover-care.com.
// Runs in front of Bluehost. Pages are gated; images, CSS and JS pass through.

const ALLOWED_COUNTRY = 'US';
const ALLOWED_REGION = 'CA';
// Paths anyone can load (the blocked page needs the logo).
const OPEN = [/^\/assets\//, /\.(css|js|png|jpe?g|svg|ico|webp)$/i, /^\/\.well-known\//];

export default {
  async fetch(request) {
    const url = new URL(request.url);
    const cf = request.cf || {};
    const inCalifornia = cf.country === ALLOWED_COUNTRY && cf.regionCode === ALLOWED_REGION;

    if (inCalifornia || OPEN.some((re) => re.test(url.pathname))) {
      return fetch(request);
    }

    const blocked = await fetch(new URL('/blocked.html', url.origin));
    return new Response(blocked.body, {
      status: 403,
      headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' },
    });
  },
};
