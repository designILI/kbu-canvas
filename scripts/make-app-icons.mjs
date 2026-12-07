// Makes the home-screen icons (phones) from the KBU mark: the mark centred on cream, with room around it.
// Run: node scripts/make-app-icons.mjs
import sharp from "sharp";
const cream = { r: 255, g: 251, b: 245, alpha: 1 };
for (const [size, out] of [[192, "public/icons/icon-192.png"], [512, "public/icons/icon-512.png"], [180, "app/apple-icon.png"]]) {
  const mark = await sharp("public/brand/kbu-mark.png").resize({ width: Math.round(size * 0.7) }).toBuffer();
  await sharp({ create: { width: size, height: size, channels: 4, background: cream } })
    .composite([{ input: mark, gravity: "center" }])
    .png()
    .toFile(out);
}
console.log("icons made");
