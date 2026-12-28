// Makes the home-screen icons (phones) and the browser-tab icon from the KBU Learn logo: a laptop with KBU's mountains.
// Run: node scripts/make-app-icons.mjs
import sharp from "sharp";
import { readFileSync } from "node:fs";
const logo = readFileSync("public/brand/learn-logo.svg", "utf8");
const square = logo.replace(/ rx="43"/, ""); // phones round the corners themselves
for (const [size, out, svg] of [[192, "public/icons/icon-192.png", square], [512, "public/icons/icon-512.png", square], [180, "app/apple-icon.png", square], [64, "app/icon.png", logo], [192, "public/brand/learn-logo.png", logo]]) {
  await sharp(Buffer.from(svg), { density: 300 }).resize(size, size).png().toFile(out);
}
console.log("icons made");
