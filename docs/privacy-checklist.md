# Privacy and deployment verification — 2026-12-05

Scope: main game, Pages static hosting, Workers multiplayer. Italian and English notice at public/privacy.html. Application preferences are optional, off by default, stored in RAM until explicit opt-in; a local, non-unique choice record lasts 184 days for new choices (existing choices retain their recorded expiry). No application analytics, ads, fingerprinting or tracking added. The HTTP cache is for delivery of public assets only.

Owner checks before declaring compliance:
- Confirm controller identity/contact channel on the public website is usable for GDPR rights. Confirm the applicable legal bases and retention periods for real hosting/support logs and update the notice accordingly.
- In Cloudflare Pages/Workers dashboard, verify Web Analytics, Zaraz, third-party tags, Bot Management, challenges, observability and log exports; disable unnecessary analytics/tracking; verify actual cookies and lifetimes on a fresh browser session and on multiplayer connection. Dashboard not accessible through the repository.
- Verify applicable Cloudflare contract/DPA, international transfer safeguards and subprocessor list. Links in the notice do not establish that the owner's contractual settings have been verified.
- Verify requests for rights, retention and deletion procedures, incident response, and applicable requirements for minors if the service targets them.
- No consent wall: game works with Session only; no nonessential preference writes before opt-in; change or withdraw through settings or notice. Clear only the three known preference keys, not unrelated data. Re-test on both languages and mobile.
- Browser DevTools Network/Application: check no analytics beacons or unknown storage, test all choices, expiry and reload. Hosting cookies may need additional assessment based on actual deployment. Do not treat code review as legal certification.

References: https://www.garanteprivacy.it/home/docweb/-/docweb-display/docweb/9677876 ; https://www.garanteprivacy.it/faq/Cookie ; https://eur-lex.europa.eu/legal-content/IT/TXT/?uri=CELEX%3A32016R0679 ; https://www.cloudflare.com/cloudflare-customer-dpa/ ; https://developers.cloudflare.com/fundamentals/reference/policies-compliances/cloudflare-cookies/

## Public asset Cache Storage

Technical cache `starfront-public-media-v1`: same-origin public media GET requests only, no query strings, authorization, range fragments, HTML, JS, personal or multiplayer data. At most 80 entries; network revalidation on access, no visit identifiers or usage reports. HTTP errors do not get replaced with stale files. Network-failure fallback may use the last valid media copy. Clear via privacy page or browser site settings; subsequent loads may refill the cache. Verify actual Cloudflare response headers and secure-context Service Worker registration after deployment. No change to optional preference consent.

## 5 December audit

The notice now covers up to 16 participants, shared combat state and transient round standings, local free flight, and external graphics resources (esm.sh, jsDelivr, Tevy). Direct Arctic media fetches omit credentials and referrers; external libraries remain necessary for current graphics. Check provider contracts/roles, transfer safeguards and actual retention, and consider self-hosting all graphics libraries and assets. Verify requests in DevTools on the Arctic map as well as lobby and multiplayer. The hosting dashboard and live network behavior were not verified in this source audit. No legal certification is implied.
