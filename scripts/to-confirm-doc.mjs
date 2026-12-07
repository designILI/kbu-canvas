// Writes docs/TO-CONFIRM.md from lib/toConfirm.ts (run: npm run to-confirm).
import { readFileSync, writeFileSync } from "node:fs";
const src = readFileSync(new URL("../lib/toConfirm.ts", import.meta.url), "utf8");
const body = src.slice(src.indexOf("export const TO_CONFIRM"), src.indexOf("];") + 2).replace(/^export const TO_CONFIRM: ToConfirmItem\[\] = /, "");
const items = new Function(`return ${body}`)();
const lines = [
  "# To confirm: placeholder KBU information",
  "",
  "Made from `lib/toConfirm.ts` by `npm run to-confirm`; do not edit by hand.",
  "In the app each item is flagged **To confirm** and listed at `/to-confirm`.",
  "",
  `${items.length} items.`,
  "",
];
for (const i of items) {
  lines.push(`## ${i.topic} (\`${i.id}\`)`, `- **Now shows:** ${i.placeholder}`, `- **Need from KBU:** ${i.ask}`, `- **Change in:** ${i.where}`, "");
}
writeFileSync(new URL("../docs/TO-CONFIRM.md", import.meta.url), lines.join("\n"));
console.log(`docs/TO-CONFIRM.md: ${items.length} items`);
