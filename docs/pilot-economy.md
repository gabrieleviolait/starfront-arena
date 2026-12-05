# Pilot Legacy — preparatory economy

Status: UI preview only. Account registration, progression, SC rewards, NC purchase, inventory and real payments are not active. The guest session has no account identifier and both balances are illustrative zeroes. No additional storage, cookies, tracking or network requests are introduced by this module.

## Policy

**Free to Play. Never Pay to Win.** Star Credits (SC) are intended to be earned through play. Nova Credits (NC) are intended as a premium currency for cosmetics only. Existing free ships and liveries remain free. Cosmetic categories: ship and missile liveries, engine colors, destruction effects, trails, emblems, titles and profile badges. No damage, range, shield, speed, agility, cooldown or other competitive advantage may be sold. Cosmetics must not obscure hitboxes, targeting cues or threat visibility.

## Future implementation boundary

The public module is a display-only guest model, not an authoritative wallet. Before activation, implement authenticated server-side account ownership, validated rewards, an auditable integer-credit ledger, idempotent purchases, entitlement verification, refund handling, abuse prevention and privacy/account deletion flows. Never accept balances, prices, rewards or paid entitlements asserted by a browser. Real payment integration and applicable consumer/privacy requirements need separate review. No prices or conversion rates have been selected.
