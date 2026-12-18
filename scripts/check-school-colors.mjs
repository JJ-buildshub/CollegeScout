// Checks data/school-colors.json: every id is a real school, every hex is
// well-formed, every entry names its source page, and white text on every
// colour reaches 4.5:1 (WCAG AA). Run: node scripts/check-school-colors.mjs
import { readFileSync } from "node:fs";

const colors = JSON.parse(readFileSync(new URL("../data/school-colors.json", import.meta.url))).colors;
const ids = new Set(JSON.parse(readFileSync(new URL("../data/colleges.json", import.meta.url))).map((c) => c.id));

const channel = (v) => {
  const s = v / 255;
  return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
};
const whiteContrast = (hex) => {
  const n = parseInt(hex.slice(1), 16);
  const L = 0.2126 * channel((n >> 16) & 255) + 0.7152 * channel((n >> 8) & 255) + 0.0722 * channel(n & 255);
  return 1.05 / (L + 0.05);
};

const problems = [];
for (const [id, entry] of Object.entries(colors)) {
  if (!ids.has(id)) problems.push(`${id}: not a school in colleges.json`);
  if (!/^#[0-9a-f]{6}$/i.test(entry.hex ?? "")) {
    problems.push(`${id}: hex "${entry.hex}" is not #rrggbb`);
    continue;
  }
  if (!/^https:\/\//.test(entry.source ?? "")) problems.push(`${id}: no source URL`);
  const ratio = whiteContrast(entry.hex);
  console.log(`${id.padEnd(36)} ${entry.hex}  ${ratio.toFixed(2)}:1`);
  if (ratio < 4.5) problems.push(`${id}: white text on ${entry.hex} is ${ratio.toFixed(2)}:1, under 4.5:1`);
}
console.log(`Default dark green #10291c  ${whiteContrast("#10291c").toFixed(2)}:1`);
if (problems.length) {
  console.error("PROBLEMS:\n" + problems.map((p) => "  - " + p).join("\n"));
  process.exit(1);
}
console.log(`OK: ${Object.keys(colors).length} school colours`);
