// Prints the user-visible string literals of a JS source as JSON:
// [{start, end, kind:"str"|"tpl", raw, quote}] (offsets into the given source).
// Skips object keys, strings inside excluded functions (PDF report, lead
// payload, analytics), and strings with no words (ids, class names, codes).
// Usage: node jsstrings.mjs <file.js> [excludedFunctionName ...]
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
const acorn = require("acorn");
const walk = require("acorn-walk");

const [file, ...excludeFns] = process.argv.slice(2);
const src = readFileSync(file, "utf8");
const ast = acorn.parse(src, { ecmaVersion: "latest", sourceType: "script" });

const excluded = [];
const keys = new Set();
walk.full(ast, (n) => {
  if (n.type === "FunctionDeclaration" && n.id && excludeFns.includes(n.id.name)) excluded.push([n.start, n.end]);
  if (n.type === "Property" && !n.computed && n.key.type === "Literal") keys.add(n.key.start);
});
const inExcluded = (p) => excluded.some(([a, b]) => p >= a && p < b);

// One-word labels glued to values that the rules below can't tell from code
// ("Cost: <b>", "Inverter<small>", "/yr</span>", a "Yr …" tooltip, the "years"
// metric unit). Listed by name so code values such as class names are never caught.
const LABELS = new Set(["Cost:", "Warranty:", "Inverter", "/yr", "years", "Yr", "cumulative", "%/y"]);

// A string is user-visible text if, after removing tags, ${…} and entities,
// it has a word of 2+ letters and either a space or a non-ASCII letter.
function isText(s) {
  if (s.split(/[<>"]/).some((p) => LABELS.has(p.trim()))) return true;
  // drop whole tags, then a tag cut off at either end of a template piece
  const t = s.replace(/<[^>]*>/g, " ").replace(/^[^<]*?>/, " ").replace(/<[^>]*$/, " ")
    .replace(/[\w-]+=("[^"]*"?|'[^']*'?)/g, " ").replace(/&[a-z#0-9]+;/gi, " ");
  if (!/[A-Za-z]{2,}/.test(t)) return false;
  // a single word glued to a value at run time (" replacement.", "Your "), but not a
  // class-name toggle such as " sel" / " on" / " dim"
  if (/^\s|\s$/.test(s) && !/^ [a-z]{1,3}$/.test(s)) return true;
  // a single capitalised label ("Payback", "Off-grid"); code values are lowercase or ALLCAPS
  if (/^[A-Z][a-z]+(-[a-z]+)?$/.test(s)) return true;
  if (/^[\w.\-#\[\]=:'"/ ]*$/.test(t) && !/ /.test(t.trim())) return false;
  return / /.test(t.trim()) || /[^\x00-\x7F]/.test(t);
}

const out = [];
walk.full(ast, (n) => {
  if (inExcluded(n.start)) return;
  if (n.type === "Literal" && typeof n.value === "string") {
    if (keys.has(n.start)) return;
    const raw = src.slice(n.start + 1, n.end - 1);
    if (isText(raw)) out.push({ start: n.start + 1, end: n.end - 1, kind: "str", raw, quote: src[n.start] });
  } else if (n.type === "TemplateElement") {
    const raw = src.slice(n.start, n.end);
    if (isText(raw)) out.push({ start: n.start, end: n.end, kind: "tpl", raw, quote: "`" });
  }
});
out.sort((a, b) => a.start - b.start);
// acorn offsets are UTF-16 units; Python slices by code point (emoji differ)
const cp = new Int32Array(src.length + 1);
for (let i = 0, c = 0; i <= src.length; i++) {
  cp[i] = c;
  const code = src.charCodeAt(i);
  if (!(code >= 0xd800 && code <= 0xdbff)) c++;
}
for (const o of out) { o.start = cp[o.start]; o.end = cp[o.end]; }
process.stdout.write(JSON.stringify(out));
