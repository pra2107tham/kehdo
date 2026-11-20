# Gemini prompt: round 3 screens (the tap-UI app)

Created 2026-11-20. Round 1 and 2 covered S0–S2 (docs/05-ui-design.md §4). These
are the screens someone needs when they use Kehdo as an ordinary app rather
than by voice, plus the train-information screens a booking app is expected to
have.

How to run it: paste **Part A** once, then **one screen block from Part B** per
generation. Image models lose Devanagari accuracy past ~3 screens in a frame,
so ask for one or two at a time and regenerate any screen whose text is wrong.

---

## Part A — paste this first, every time

You are designing screens for "कह दो" (Kehdo), a voice-first Indian train
ticket booking app. The user is a 62-year-old woman in Nashik who speaks Hindi
and Marathi, reads Devanagari slowly, and does not read the Latin alphabet.
She has used WhatsApp but never booked a train online. Every screen must be
readable at arm's length without glasses.

Format: mobile portrait, 390x844, rendered at 2x, one screen per frame on a
plain light grey backdrop.

Visual language — follow exactly, these are the live app's values:
- Background #FBFAF7, surfaces #FFFFFF, muted surface #F3F2EE
- Google palette: blue #1A73E8 (primary, white text on it), light blue #4285F4,
  red #EA4335, yellow #FBBC05, green #34A853
- Pale tints for status: blue #E8F0FE, green #E6F4EA, yellow #FEF7E0, red #FCE8E6
- Text: #1F1F1F primary, #5F6368 secondary, #80868B muted
- Corner radii: cards 28px, sheets 32px, small tiles 20px, buttons fully pill
- No hard borders anywhere. Soft diffuse shadows, pale tinted fills instead.
- Type: Noto Sans Devanagari. Body 15–16px, headings 22–26px, never below 13px.
- Every touch target at least 48px tall; primary buttons 52px.
- A faint pastel wash of the Google colours in the far corners, nothing busy.

The signature element is the voice orb: a glowing, softly swirling blend of the
four Google colours with a halo and ripple rings, like calm living light. It
appears on every screen as a floating action at the bottom centre, because any
screen can be driven by speaking.

Rules:
- Render all Hindi text exactly as written, correctly spelled, in Devanagari.
- Numbers, PNRs, train numbers, station codes and class codes stay in Latin
  digits and capitals (3A, SL, CSMT) — that is how they are printed on tickets.
- Status is a word in a tinted pill, never a bare colour dot and never a
  percentage.
- No emoji, no stock photography, no purple or neon gradients, no dark mode.
- Show realistic Indian content: real station names, plausible fares in ₹,
  24-hour times.

---

## Part B — the screens

### 1. मेरे टिकट — my tickets
Top bar: back arrow, title "मेरे टिकट". Two pill tabs: "आने वाली" (selected,
blue tint) and "पिछली". A list of ticket cards, each with: a status pill top
right ("कन्फर्म" green tint / "RAC" yellow tint / "रद्द" red tint), train number
and name "11021 · चालुक्य एक्सप्रेस" in bold, the route "दादर → तिरुपति" with a
small arrow, the date "21 नवंबर, शनिवार", and a muted line "3A · कोच B2 · बर्थ
21" plus "PNR 8412330071". Show three cards: one confirmed, one RAC, one
cancelled (the cancelled one visibly dimmed). Bottom: the voice orb with the
hint "बोलकर पूछिए: “मेरे टिकट दिखाओ”".

Also render a second frame of the same screen in its empty state: a soft
illustration-free card with "अभी कोई टिकट नहीं", the line "बोलकर टिकट बुक
कीजिए — “मुंबई से दिल्ली का टिकट चाहिए”", and a blue pill button "टिकट बुक
कीजिए".

### 2. PNR स्थिति — PNR enquiry
Top bar: back arrow, title "PNR स्थिति". A large rounded input card labelled
"पीएनआर नंबर" showing "8412330071" in big spaced digits, with a soft numeric
keypad hint and a blue pill button "देखिए". Below it the result: a card with
the train "11021 · चालुक्य एक्सप्रेस", "दादर → तिरुपति", "21 नवंबर", then a
passenger table with three rows — each row showing the passenger name in
Devanagari, booking status and current status, for example "सुनीता शर्मा |
बुकिंग: RAC 12 | अभी: कन्फर्म · B2/21". A green tinted banner reading "चार्ट बन
गया है" and a muted line "आख़िरी बार अभी देखा गया". Bottom: voice orb with
"बोलकर पूछिए: “मेरा पीएनआर चेक करो”".

### 3. ट्रेन कहाँ है? — live running status
Top bar: back arrow, title "ट्रेन कहाँ है?". A header card: "11021 · चालुक्य
एक्सप्रेस", and a large yellow-tinted pill "25 मिनट देरी से". Below, a vertical
timeline of stations down the left as dots joined by a line: passed stations
have filled green dots and are muted, the current position has a larger glowing
blue dot with the label "अभी यहाँ", and upcoming stations have hollow grey
dots. Each row shows station name in Devanagari with its code, scheduled time
and actual time side by side, with the delay in red when late. Show six
stations: दादर (DR), कल्याण (KYN), पुणे (PUNE), सोलापूर (SUR), गुलबर्गा (GR),
तिरुपति (TPTY). Bottom: voice orb with "बोलकर पूछिए: “ट्रेन कितनी लेट है?”".

### 4. ट्रेन की जानकारी — train information
Top bar: back arrow, title "ट्रेन की जानकारी". Header card with "11021 ·
चालुक्य एक्सप्रेस" and the run days as seven small day chips (सोम मंगल बुध गुरु
शुक्र शनि रवि) with the running days filled blue and the rest pale. Three
rounded tiles in a row: "कुल समय 23 घंटे 35 मिनट", "दूरी 1,284 किमी", "ठहराव
14". Then a section "क्लास और किराया" with four rows, each a tile: class code
and name in Devanagari ("SL · स्लीपर", "3A · एसी 3 टियर", "2A · एसी 2 टियर",
"1A · एसी फ़र्स्ट"), the fare in ₹, and an availability pill in words
("सीट उपलब्ध" green, "RAC" yellow, "प्रतीक्षा सूची 12" red) — never a
percentage. A row at the bottom "पूरा रास्ता देखिए" with a chevron. Bottom:
voice orb.

### 5. रद्द और रिफंड — cancellations and refunds
Top bar: back arrow, title "रद्द और रिफंड". First a card headed "रिफंड का
हिसाब (आसान भाषा में)" with three rows: "आपने दिया ₹2,245", "रद्द करने का शुल्क
−₹180" in red, a divider, then "वापस मिलेंगे ₹2,065" large and green. A muted
line "पैसा 3–5 दिनों में उसी UPI खाते में वापस आएगा". Below, a yellow-tinted
explainer card headed "ऐसा क्यों?" with two short lines of plain-language rule
text. Then two stacked buttons: a wide blue pill "नहीं, टिकट रहने दें" and a
red-tinted pill "हाँ, टिकट रद्द कीजिए". Bottom: voice orb.

### 6. यात्री — saved passengers
Top bar: back arrow, title "यात्री". A list of passenger cards, each with the
name in Devanagari, a muted line "उम्र 62 · महिला", a small pill for the ID
type ("आधार"), and a pencil icon. Show three. A dashed-outline tile at the
bottom of the list "+ नया यात्री जोड़िए". Bottom: voice orb with "बोलकर
जोड़िए: “मेरी माँ को जोड़ो”".

### 7. सेटिंग्स — settings
Top bar: back arrow, title "सेटिंग्स". Grouped rounded cards. Group one
"भाषा": a row "हिन्दी" with a check, a row "मराठी". Group two "आवाज़": a row
"बोलने की गति" with a three-step slider marked धीरे / सामान्य / तेज़, and a
toggle row "जवाब बोलकर भी सुनाइए" turned on. Group three "अक्षर": a row "अक्षर
का आकार" with three sample sizes छोटा / सामान्य / बड़ा, "बड़ा" selected. Group
four: rows "मेरा नंबर +91 98765 43210", "मदद", "ऐप के बारे में". Bottom: voice
orb.

### 8. मदद — help hub (the समझाइए screen)
Top bar: back arrow, title "समझाइए". A grid of six soft tinted cards, each a
question in plain Hindi with a short answer underneath in two lines: "RAC क्या
होता है?", "प्रतीक्षा सूची क्या है?", "तत्काल कब खुलता है?", "टिकट रद्द करने
पर कितना कटेगा?", "कौन-सा पहचान पत्र चाहिए?", "बच्चों का किराया कितना है?".
Each card in a different pale Google tint. At the top, a wide blue-tinted card
"कुछ और पूछिए" with a small orb. Bottom: voice orb.

---

## Notes for the review
- Devanagari conjuncts (क्ष, त्र, ज्ञ) and the halant are where image models
  fail. Check every heading before approving; regenerate rather than accept.
- If a screen comes out cluttered, the fix is fewer rows, not smaller type.
- Ask for an HTML/CSS prototype instead of images when a layout needs to be
  checked at real size: "build screen N as a responsive HTML/CSS prototype at
  390x844 using these exact tokens".
