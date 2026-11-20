# Kehdo: UI screens (M1 detail) - everything about the first 3 screens

Created 2026-11-19. Companion to kehdo-mvp-design.md (section 3 = functional scope, section 6 = design round 1).

## 1. Status
- Round 1: built 3 screens on a design canvas (https://claude.ai/artifact/8F65tgwc7p1HPkP1MCEK28; source in /home/claude/kehdo-canvas/project/: Main.dc.html, Home.dc.html, Voice.dc.html). User feedback: "a bit too basic, too sharp, not soft enough for a voice look; use Google colour scheme."
- Round 2: user will generate the screens himself with Gemini using the prompt in section 4. Awaiting his result and approve/reject.
- Open: UI text in Devanagari (current) vs Hinglish. Not yet answered.
- Not yet done for these screens: screenshot check, axe accessibility run.

## 2. Screens (content)
### S0 Language pick
- Wordmark "कह दो" (Kehdo). Headline "आपकी भाषा कौन-सी है?"; subline "तुमची भाषा कोणती? · Choose your language".
- Two large cards: हिन्दी / Hindi, मराठी / Marathi (Hindi preselected).
- Label "और भाषाएँ · More languages" + 12 chips: ગુજરાતી, বাংলা, தமிழ், తెలుగు, ಕನ್ನಡ, മലയാളം, ਪੰਜਾਬੀ, ଓଡ଼ିଆ, অসমীয়া, اردو, भोजपुरी, कोंकणी.
- Only Hindi + Marathi are live in the MVP. Picking another shows "<language> जल्द आ रही है। अभी हिन्दी या मराठी चुनिए।" and disables Continue ("अभी हिन्दी या मराठी चुनिए").
- Voice row: mini orb + waveform + "या बोलकर बताइए: “हिन्दी” या “मराठी”".
- Primary button "आगे बढ़िए →".
### S1 Home
- Top: "कह दो" + language pill "हिन्दी" (links back to S0).
- "नमस्ते"; headline "कहाँ जाना है?"; subline "माइक दबाइए और बोलिए।".
- Centre: big mic orb with ripples + breathing; rotating example phrases: “दादर से दिल्ली, कल का टिकट”, “दुरंतो मुंबई बुक कर दो”, “मेरा टिकट कैंसिल कर दो”.
- Compact form: कहाँ से / कहाँ तक / तारीख़ + button "ढूँढिए". Row "मेरे टिकट".
### S2 Voice conversation
- Top: back, "सुन रहा हूँ" with pulsing dot, language pill.
- User bubble: “दुरंतो मुंबई बुक कर दो” (typed-out animation).
- AI bubble (tiny orb avatar): “हाँ जी! मुंबई में कौन-सा स्टेशन?”
- 3 big station options: मुंबई सेंट्रल / छत्रपति शिवाजी टर्मिनस / दादर.
- Card "आपका सफ़र": ट्रेन: दुरंतो ✓ ; कहाँ तक: मुंबई · चुनिए (pending) ; कहाँ से: — ; तारीख़: —.
- Dock: "टाइप करें" | big orb with live waveform "बोलिए" | "समझाइए".

## 3. Visual direction
- Round 1 look (rejected as too basic): ground #F7F4EE, ink #1A1D1F, muted #5B6166, teal #0E6B63, marigold #F2A33A, Mukta font, 2px borders, flat fills.
- Round 2 direction (user-requested): softer + Google colours. Palette: blue #4285F4 / #1A73E8, red #EA4335, yellow #FBBC05, green #34A853; warm white #FBFAF7.
  - Contrast rule: text and primary buttons use #1A73E8 (white text); never white text on yellow or #4285F4 at small sizes.
  - No hard borders; pale tinted surfaces; radii 28-32px; pill buttons; soft diffuse shadows; faint pastel gradient wash in corners.
  - Signature: a glowing fluid voice orb blending the four Google colours (Gemini Live-like), with halo + ripple rings.
  - Type: Google Sans / Noto Sans Devanagari; touch targets >= 48px.
- Motion spec (carry over to any build): staggered fade-up on load (40-60ms steps, 8-16px rise); chips pop-in; orb breathing (3s) + ripples (2.4-3s); rotating example phrases (9s cycle); typed-out user bubble (~1.3s); AI bubble 2s after; option buttons pop in staggered 150ms; booking chips fill in order; listening waveform bars; respect prefers-reduced-motion (keep opacity fades only).

## 4. Gemini image prompt (user will run this)
Design 3 mobile app screens, each 390x844 portrait, shown side by side on a soft light background. App: "कह दो" (Kehdo), a voice-first train ticket booking app for non-English speakers in India. Visual language: soft, calm, friendly, modern Google Material 3 feel. Use the Google colour palette: blue #4285F4 and #1A73E8, red #EA4335, yellow #FBBC05, green #34A853, on a warm white background (#FBFAF7) with a very faint pastel gradient wash of those colours in the corners. No hard borders: use pale tinted surfaces, very large corner radii (28 to 32 px), pill-shaped buttons, and soft diffuse shadows. The signature element is a glowing, fluid voice orb: a blurred, softly swirling blend of the four Google colours with a gentle halo and ripple rings, like a calm living light. Large, highly legible type (Google Sans or Noto Sans Devanagari), generous spacing, touch targets at least 48 px. Render the Hindi text exactly as written, in Devanagari, spelled correctly. No emoji, no stock photos, no purple gradients.

Screen 1, Language pick: wordmark "कह दो". Headline "आपकी भाषा कौन-सी है?" with a small subline "तुमची भाषा कोणती? · Choose your language". Two large soft cards, "हिन्दी / Hindi" (selected, tinted blue) and "मराठी / Marathi". Below, a label "और भाषाएँ · More languages" and a wrapping cloud of 12 pill chips in native scripts: ગુજરાતી, বাংলা, தமிழ், తెలుగు, ಕನ್ನಡ, മലയാളം, ਪੰਜਾਬੀ, ଓଡ଼ିଆ, অসমীয়া, اردو, भोजपुरी, कोंकणी, each chip with a very pale different Google tint. Near the bottom, a soft card with a small orb and a mini waveform and the text "या बोलकर बताइए: “हिन्दी” या “मराठी”". A full-width pill button "आगे बढ़िए →" in blue.

Screen 2, Home: top bar with "कह दो" and a "हिन्दी" language pill. Greeting "नमस्ते", big headline "कहाँ जाना है?", subline "माइक दबाइए और बोलिए।". Centre: a large glowing Google-colour voice orb with a white mic icon and soft concentric ripple rings. Under it, one example phrase in a soft pill: "“दादर से दिल्ली, कल का टिकट”". Bottom: a rounded translucent card with fields "कहाँ से", "कहाँ तक", "तारीख़" and a blue pill button "ढूँढिए". Below it a row "मेरे टिकट" with a ticket icon and a chevron.

Screen 3, Voice conversation: top bar with a back arrow, a small pulsing dot with "सुन रहा हूँ", and a "हिन्दी" pill. A blue user bubble on the right: "दुरंतो मुंबई बुक कर दो". A soft white assistant bubble on the left with a tiny orb avatar: "हाँ जी! मुंबई में कौन-सा स्टेशन?". Under it three large pill option buttons in pale tints: "मुंबई सेंट्रल", "छत्रपति शिवाजी टर्मिनस", "दादर". A translucent card titled "आपका सफ़र" with four tiles: ट्रेन: दुरंतो ✓ (green tint), कहाँ तक: मुंबई · चुनिए (yellow tint, pending), कहाँ से: —, तारीख़: —. At the bottom: a left circle button "टाइप करें", a large central Google-colour orb showing a live waveform with the label "बोलिए", and a right circle button "समझाइए".

Tips: Devanagari often misspells in image models; regenerate one screen or fix text in the slide/design tool. For code instead of images: "build as a responsive HTML/CSS prototype with orb ripple and breathing, waveform bars, staggered fade-up on load."

## 5. Screens still to design (after approval of these 3)
S3 results, S4 class/fare + explainer, S5 passengers, S6 review/confirm, login (OTP), S7 payment (Google Pay UPI), S8 ticket + My tickets, S10 cancel, S9 settings.
