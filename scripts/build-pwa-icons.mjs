import { mkdir, readFile } from "node:fs/promises";
import sharp from "sharp";

await mkdir("public/icons", { recursive: true });
const svg = await readFile("src/app/icon.svg");
for (const size of [192, 512]) {
  await sharp(svg).resize(size, size).png().toFile(`public/icons/icon-${size}.png`);
}
await sharp(svg).resize(180, 180).png().toFile("public/icons/apple-touch-icon.png");
const foreground = await sharp(svg).resize(320, 320).png().toBuffer();
await sharp({ create: { width: 512, height: 512, channels: 4, background: "#123f34" } })
  .composite([{ input: foreground, top: 96, left: 96 }])
  .png().toFile("public/icons/maskable-512.png");
