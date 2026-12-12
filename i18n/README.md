# Translated pages (i18n)

SolarSense publishes the homepage, the calculator and the subsidy page in Hindi (`/hi/`),
Marathi (`/mr/`), Gujarati (`/gu/`), Tamil (`/ta/`), Telugu (`/te/`) and Kannada (`/kn/`).
These folders are **generated** from the English pages, so never edit them by hand. This
folder is not deployed (see `.vercelignore`).

## After changing index.html, calculator.html or subsidy.html

```bash
cd i18n && npm install && cd ..        # once: acorn, used to find the calculator's JS strings
python3 i18n/build.py extract          # refresh i18n/segments/*.json from the English pages
python3 i18n/build.py check            # lists, per language, segments that are new or changed
# translate the MISSING segments into i18n/<lang>/<page>.<name>.json (see TRANSLATING.md)
python3 i18n/build.py build            # regenerate /<lang>/ pages, hreflang, switchers, site.js list, sitemap
```

`build` publishes only languages that are complete: no missing and no rejected segments on all
three pages. An incomplete language is removed from the switcher, the hreflang tags and the
sitemap, and its folder is deleted, until it is finished. So if an English edit leaves new text
untranslated, run `check` and fill the gaps before `build`, or that language disappears from
the site.

What `build` does to each page:
- It translates text, attributes (meta/og descriptions, alt) and JSON-LD strings. FAQ
  structured data is copied from the translated visible FAQ, so the two always match.
- It translates the calculator's user-visible JS strings. Logic, data keys and numbers are not
  touched, and the PDF report and the lead payload stay English.
- It moves links one folder down (`../guides/…`). Links to the homepage, calculator and subsidy
  page stay within the language's folder.
- It sets `lang`, canonical, `og:url`, `og:locale`, page JSON-LD URLs, hreflang alternates
  (en, hi, mr, gu, ta, te, kn, x-default) and the language switcher.

Guides and state pages stay English-only. The switcher on those pages links to each language's
homepage.

One-word JS labels glued to values ("Cost:", "Warranty:", "Inverter", "/yr", "%/y", "years",
the "Yr … cumulative" chart tooltip) are extracted through the `LABELS` list in `jsstrings.mjs`.
If a new one appears in English inside a translated calculator, add it there, then extract,
check, translate and build.
