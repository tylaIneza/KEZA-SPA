// Builds website assets from the ORIGINAL menu image without modifying it.
// Usage: node scripts/build-brand-assets.mjs
// Input : ../original-assets/b44166c8-7b38-44fd-8c20-510a4de55a41.JPG (read-only)
// Output: public/brand/*, public/menu/*
import sharp from "sharp";
import { mkdirSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const SRC = path.join(root, "..", "original-assets", "b44166c8-7b38-44fd-8c20-510a4de55a41.JPG");
const out = (p) => path.join(root, "public", p);
mkdirSync(out("brand"), { recursive: true });
mkdirSync(out("menu"), { recursive: true });

/** Gold-on-black crop → PNG with transparent background (alpha from brightness). */
async function goldCutout(region, file, scale = 2, keep = () => true) {
  const { data, info } = await sharp(SRC).extract(region).resize({ width: region.width * scale, kernel: "lanczos3" })
    .ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  for (let i = 0; i < data.length; i += 4) {
    const px = (i / 4) % info.width, py = Math.floor(i / 4 / info.width);
    const sx = region.left + px / scale, sy = region.top + py / scale; // source-image coordinates
    if (!keep(sx, sy)) { data[i + 3] = 0; continue; }
    const r = data[i], g = data[i + 1], b = data[i + 2];
    const max = Math.max(r, g, b);
    // gold pixels have strong red/green and weak blue; background is near black
    const a = Math.max(0, Math.min(255, (max - 55) * 1.9));
    data[i + 3] = a;
    if (a > 0) {
      const k = 255 / Math.max(max, 1);
      data[i] = Math.min(255, r * k);
      data[i + 1] = Math.min(255, g * k);
      data[i + 2] = Math.min(255, b * k);
    }
  }
  await sharp(data, { raw: info }).png({ compressionLevel: 9 }).toFile(out(file));
}

// Remove the decorative background swoosh/flare of the menu around the logo
const logoArea = (x, y) => !(y < 118 && (x < 292 || x > 512)) && x < 636;
await goldCutout({ left: 296, top: 18, width: 214, height: 112 }, "brand/emblem.png", 3, (x, y) => !(x > 486 && y < 80));
await goldCutout({ left: 180, top: 18, width: 460, height: 222 }, "brand/logo.png", 2, logoArea);

// Atmosphere photo from the menu (towels, stones, candles)
await sharp(SRC).extract({ left: 545, top: 300, width: 300, height: 320 }).resize({ width: 600, kernel: "lanczos3" })
  .modulate({ saturation: 1.05 }).webp({ quality: 86 }).toFile(out("brand/spa-still.webp"));

// Icon for browsers/phones (emblem on black)
const emblem = await sharp(out("brand/emblem.png")).resize({ width: 420, height: 420, fit: "contain", background: { r: 0, g: 0, b: 0, alpha: 0 } }).toBuffer();
await sharp({ create: { width: 512, height: 512, channels: 4, background: "#080808" } })
  .composite([{ input: emblem, gravity: "center" }]).png().toFile(out("brand/icon-512.png"));
await sharp(out("brand/icon-512.png")).resize(180).png().toFile(out("brand/apple-icon.png"));
await sharp(out("brand/icon-512.png")).resize(48).png().toFile(out("brand/favicon-48.png"));

// ── Public web copy of the menu ──
// The original stays untouched. The web copy covers (1) the "Another Service" panel and
// (2) the old booking phone number, which must not be used anywhere.
const W = 853, H = 1280;
const panel = (x, y, w, h, inner) => `
  <rect x="${x}" y="${y}" width="${w}" height="${h}" rx="14" fill="#0b0b0b" stroke="#D6A52A" stroke-width="2.5"/>
  ${inner}`;
const svg = `<svg width="${W}" height="${H}" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <linearGradient id="g" x1="0" x2="0" y1="0" y2="1">
      <stop offset="0" stop-color="#F5C75E"/><stop offset="1" stop-color="#C8921E"/>
    </linearGradient>
  </defs>
  ${panel(484, 616, 356, 210, `
    <rect x="510" y="604" width="304" height="46" rx="10" fill="url(#g)"/>
    <text x="662" y="636" text-anchor="middle" font-family="Georgia, 'Times New Roman', serif" font-size="25" font-weight="bold" fill="#111">HOME SERVICE</text>
    <text x="662" y="700" text-anchor="middle" font-family="Georgia, serif" font-size="24" fill="#F5C75E">Massage at your home</text>
    <text x="662" y="734" text-anchor="middle" font-family="Georgia, serif" font-size="24" fill="#F5C75E">or hotel</text>
    <text x="662" y="785" text-anchor="middle" font-family="Helvetica, Arial, sans-serif" font-size="21" fill="#FFFFFF">Anywhere in Kigali</text>`)}
  <rect x="492" y="1046" width="334" height="90" rx="6" fill="#0b0b0b"/>
  <text x="659" y="1083" text-anchor="middle" font-family="Helvetica, Arial, sans-serif" font-size="25" font-weight="bold" fill="#FFFFFF">BOOK ONLINE</text>
  <text x="659" y="1121" text-anchor="middle" font-family="Georgia, serif" font-size="30" font-weight="bold" fill="url(#g)">kezaspa.com</text>
</svg>`;

await sharp(SRC).composite([{ input: Buffer.from(svg), top: 0, left: 0 }]).jpeg({ quality: 92, mozjpeg: true })
  .toFile(out("menu/keza-spa-menu.jpg"));
await sharp(out("menu/keza-spa-menu.jpg")).resize({ width: 640 }).webp({ quality: 82 }).toFile(out("menu/keza-spa-menu-640.webp"));

console.log("Brand and menu assets written to public/brand and public/menu");

// Open Graph image (1200×630) for link previews on WhatsApp, Facebook, etc.
{
  const logo = await sharp(out("brand/logo.png")).resize({ width: 760 }).toBuffer();
  const bg = Buffer.from(`<svg width="1200" height="630" xmlns="http://www.w3.org/2000/svg">
    <defs><radialGradient id="r" cx="50%" cy="35%" r="65%"><stop offset="0" stop-color="#3a2a08"/><stop offset="1" stop-color="#080808"/></radialGradient></defs>
    <rect width="1200" height="630" fill="url(#r)"/>
    <rect x="24" y="24" width="1152" height="582" fill="none" stroke="#D6A52A" stroke-opacity=".6" stroke-width="2" rx="18"/>
    <text x="600" y="540" text-anchor="middle" font-family="Georgia, serif" font-size="34" fill="#F5C75E">Relax Your Body, Refresh Your Mind · Kigali</text>
  </svg>`);
  await sharp(bg).composite([{ input: logo, top: 70, left: 220 }]).jpeg({ quality: 88 }).toFile(out("og-image.jpg"));
}
console.log("OG image written to public/og-image.jpg");
