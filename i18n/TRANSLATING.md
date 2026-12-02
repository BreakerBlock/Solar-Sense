# Translating SolarSense pages

The translated pages (`/hi/`, `/mr/`, `/gu/`, `/ta/`, `/te/`, `/kn/`) are **generated**.
Do not edit them by hand. Edit the English page, run `extract`, translate the new or changed
segments, then run `build`. `README.md` in this folder has the commands.

## Files

- `i18n/segments/<page>.json` holds every translatable segment of the English page as
  `{"id", "kind", "en"}`. It is generated, so don't edit it.
- `i18n/<lang>/<page>.json` (plus optional part files `<page>.<anything>.json`) holds the
  translations as `[{"id": "...", "en": "...", "t": "..."}]`, one entry per segment id.
  Copy `id` and `en` from the segments file unchanged and put the translation in `t`.

## Segment kinds

- `html`: a run of text inside a block element (paragraph, list item, heading, table cell,
  button…). It may contain inline tags (`<a href="…">`, `<strong>`, `<em>`, `<br>`,
  `<span class="…">`). Keep **every tag exactly as written**, attributes and `href`s included.
  Only the text between tags is translated, and words may move around the tags as the grammar
  needs (e.g. a link's text can move within the sentence, but the `<a …>` and `</a>` must
  both stay, unchanged).
- `attr`: an attribute value (meta description, og:title, alt, placeholder, aria-label). Plain
  text, no double quotes.
- `ld`: a JSON-LD string (FAQ question/answer, headline, description, breadcrumb name). Plain
  text, no HTML, no tags. It must say the same as the matching visible text, because the FAQ
  structured data must match the visible FAQ.
- `js`: a string from the page's JavaScript that is shown to the user. Many are **fragments**
  that get glued to numbers at run time, e.g. `" kWh/day</strong> average at ₹"` sits between
  a number and a tariff. Translate them so the assembled sentence reads naturally, and keep
  leading/trailing spaces, line breaks and punctuation at the edges as in the English. Keep
  every code character exactly: `( ) [ ] ; = | { } $ \` \`, and every `${…}` placeholder
  unchanged. To see how a fragment is assembled, search the English page (`calculator.html`,
  `subsidy.html`) for its text and read the surrounding template. Some fragments contain HTML markup with class names and `onclick` code. Translate
  only the human words (e.g. `Hrs/day`, `Watts ✎`) and leave all markup and code as it is.

## Hard rules (the build rejects a translation that breaks them)

1. Same tags and `${…}` placeholders as the English, character for character.
2. Same numbers. Use Western digits 0–9 (no Devanagari or other native digits) and write each
   number exactly as the English does (`₹1,31,552`, `4.5`, `3 kW`, `2026`). Don't add or drop
   numbers. Words like "first", "two", "half" are not numbers, so translate them freely.
3. For `js`: the same count of each code character `( ) [ ] ; = | { } $ \` \\`.

## Style

- Write plain, everyday language that a homeowner reads easily. Use the English loanwords
  people actually use in that language (solar, inverter, net metering, subsidy, DISCOM, kW,
  units) written in the target script where that is normal, e.g. Hindi "सोलर", "इन्वर्टर",
  "सब्सिडी". Avoid obscure formal coinages.
- Keep the following in Latin script: scheme and agency acronyms (PM Surya Ghar may be written
  in the target script, but MNRE, DISCOM, EPC, O&M, RESCO, OPEX, DCR, ALMM, LFP, MPPT and PWM
  stay as they are), units (kW, kWp, kWh, sq ft, m²), panel technologies (Mono PERC, TOPCon,
  HJT), DISCOM company names (BSES, MSEDCL…) and the brand "SolarSense".
- If a segment is only an Indian state name (e.g. `Uttar Pradesh`), keep it **unchanged in
  English**. The calculator's state list stays in English, so the bars and the list match. In
  running prose, write state names in the target script.
- Titles, H1 and meta descriptions should use the phrase people would type into Google in that
  language. For example, Hindi "सोलर कैलकुलेटर" / "रूफटॉप सोलर कैलकुलेटर", Marathi "सोलर
  कॅल्क्युलेटर", Gujarati "સોલર કેલ્ક્યુલેટર", Tamil "சோலார் கால்குலேட்டர்", Telugu "సోలార్
  కాలిక్యులేటర్", Kannada "ಸೋಲಾರ್ ಕ್ಯಾಲ್ಕುಲೇಟರ್". Keep the `| SolarSense` suffix.
- Links from these pages to the guides and state pages point at English pages. Don't add
  "(English)" to the link text.
- Translate the meaning, not word for word, but keep every fact and every condition exactly.
  Don't add claims, and don't drop caveats.

## Checking

`python3 i18n/build.py check <lang> [page.html]` lists missing and rejected segments for that language
without writing anything.
