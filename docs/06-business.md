# Kehdo — Business Model, ICP and Scale

Version 1.0 · 20 Nov 2026 · figures from public sources (see end); estimates marked as such.

## 1. Market at a glance
- ~89% of reserved train tickets in India are booked online; IRCTC averaged 14.53 lakh tickets/day in FY 2025-26.
- About 28% of online rail tickets go through IRCTC's business associates (MakeMyTrip, Paytm, ixigo, ConfirmTkt and others).
- ixigo + ConfirmTkt hold ~51% of online train ticketing among travel apps; ixigo FY26 operating revenue ₹1,228 Cr, profit ₹71.5 Cr, with trains its largest segment.
- IRCTC's own chatbot booked ~8.12 lakh e-tickets in FY26: conversational booking exists but is tiny next to ~50 crore e-tickets/year.

## 2. How travel booking apps earn
| Stream | How it works | Train example |
|---|---|---|
| Agent service charge | Fee per ticket, capped by rules | Max ₹20 (sleeper/second) and ₹40 (other classes) per ticket |
| Free-cancellation / assured add-ons | Optional paid protection | ixigo Assured / Flex (non-refundable fee) |
| Payment margin | Share of gateway / UPI economics | Small, varies by method |
| Cross-sell | Bus, flights, hotels, cabs, metro, food on train | Bus and flight commissions are higher than rail |
| Insurance, ancillaries | Travel insurance, seat/meal add-ons | Per-booking commission |
| Ads and partnerships | Placements, co-branded offers | Banks, wallets |
| B2B / embedded | Power booking inside other apps | ConfirmTkt powers IRCTC booking inside Rapido |

Rail is a thin-margin, high-volume funnel; money is made on add-ons and cross-sell to a loyal user base.

## 3. ICP (ideal customer profile)
Primary user (B2C):
- Age 35–65, tier 2/3 towns and urban migrants' families
- Prefers Hindi/Marathi (later other Indian languages), low comfort with forms, English and Tatkal pressure
- Today books through a child, a local agent or the counter; travels for family, pilgrimage, work
- Trigger: festival/pilgrimage trips, family visits; example route Mumbai → Tirupati

Primary buyer for go-to-market (B2B):
- Licensed travel platforms and PSPs that want vernacular voice users without building voice AI
- Retail agents and assisted-booking counters (IRCTC has 100+ PSPs and ~3 lakh retail sub-agents)
- Super-apps, banks and UPI apps that already embed train booking

## 4. Business model (phased)
| Phase | Model | Why |
|---|---|---|
| 0. Buildathon | Demo on mock booking | Prove voice accuracy in Hindi/Marathi |
| 1. B2B voice layer (fastest) | License Kehdo's agent to a licensed OTA/PSP: per booking (e.g. ₹3–8) or monthly SaaS | No IRCTC licence needed; partner already has booking rights |
| 2. Own B2C app | Become an IRCTC B2C partner or book via a PSP; earn ₹20/₹40 service charge + add-ons | Own the user and cross-sell |
| 3. Multi-modal | Add buses (operator commission), flights, hotels, insurance | Higher margin per user |
| 4. Assisted commerce | Same voice agent for other bookings: buses, govt services, utility payments | Reuse the language moat |

## 5. Unit economics (estimates to validate)
- Revenue per train ticket (B2C): ₹20–40 service charge + optional add-ons.
- AI cost per booking: if a voice booking takes ~4 minutes and Gemini 3.8 Live costs about $1.38/hour (reported), that is roughly $0.09 ≈ ₹8 per booking (estimate). Extended thinking costs more.
- Implication: voice must be short and purposeful (2–4 turns), repeat bookings should lean on saved passengers and taps, and add-ons/cross-sell must carry margin. Track minutes and tokens per booking from day one.

## 6. Scale story
- 1% of IRCTC's online daily tickets ≈ 14,500 tickets/day. At ~₹30 average service charge: ≈ ₹4.4 lakh/day ≈ ₹16 Cr/year from fees alone (estimate, before add-ons and costs).
- Language moat: each new Indian language = station aliases + UI strings + test phrases; the agent and tools stay the same.
- Distribution: B2B embeds reach users where they already are; B2C grows on word of mouth within families.

## 7. Moat
1. Vernacular voice accuracy on Indian place names (alias + phonetic data, eval set per language).
2. Agentic flow that asks only what it must, built for first-time digital users.
3. Turn logs → continuous improvement of station matching and dialect handling.

## 8. Risks
- IRCTC licensing and policy changes; dependency on partners.
- Thin rail margins vs AI cost per booking.
- Competition: ixigo/ConfirmTkt (AI features), IRCTC chatbot, Paytm, MakeMyTrip.

## Sources
- IRCTC online share and daily tickets FY26: inkl.com / ANI (June 2026)
- 28% via business associates: newkerala.com (IRCTC CMD interview, Sep 2026)
- ixigo FY26 results: inc42.com; 51% share: inc42.com; Rapido B2B: inc42.com
- Agent service charge cap: Authorisation of Rail Travellers' Service Agents Rules, 2014 (casemine.com); ConfirmTkt help centre
- PSPs and sub-agents: ttgasia.com
- Gemini 3.8 Live price reported: pasqualepillitteri.it
