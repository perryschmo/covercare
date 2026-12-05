# Cover Care Website — Expanded Homepage

This package uses the latest customer-edited `index.html` as its starting point and expands it with the About, Protection Plan, FAQ & Care Tips, Reviews, Service Areas and Customer Center sections.

## Files
- `index.html` — expanded single-page website
- `styles.css` — responsive brand styling
- `script.js` — mobile navigation and one-question-at-a-time guided inquiry
- `assets/generic-pool-hero.png` — generic illustrative pool image, not a Cover Care customer project

## Upload
Upload the contents of this folder to the root of the GitHub repository, preserving the `assets` folder. The site expects `styles.css`, `script.js` and `assets/generic-pool-hero.png` at those exact paths.

## HCP readiness
Housecall Pro is not connected yet. The Customer Center therefore shows account management and included-visit scheduling as coming soon. Once HCP is configured, add the official HCP Customer Portal button code and Online Booking embed/link in the marked Customer Center area. HCP documents passwordless customer portal access via emailed magic links, and Online Booking can be embedded or linked from a website.

Official setup references:
- Customer Portal: https://help.housecallpro.com/en/articles/8448657-using-the-customer-portal
- Online Booking: https://help.housecallpro.com/en/articles/7034474-online-booking-overview

## Important launch requirements
- The guided inquiry is front-end only and does not send leads. Build and test a secure backend endpoint before accepting submissions.
- The California-only requirement must be enforced at the hosting/CDN/edge layer for the site and all APIs. Confirm whether HCP-hosted booking and portal pages can meet the same geographic restriction before enabling them.
- Replace placeholder phone and license details with approved business details before publishing.
- Reviews are intentionally not fabricated; add verified customer testimonials when available.
- Protection Plan prices and inclusions are intentionally not represented as finalized.
