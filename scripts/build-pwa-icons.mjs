import { mkdir, readFile, writeFile } from "node:fs/promises";
import sharp from "sharp";

await mkdir("public/icons", { recursive: true });
const svg = await readFile("src/app/icon.svg");
// ICO directory with PNG frames for browser tabs and Windows shortcuts.
const sizes = [16, 32, 48];
const frames = await Promise.all(sizes.map((size) => sharp(svg).resize(size, size).png().toBuffer()));
const directory = Buffer.alloc(6 + sizes.length * 16);
directory.writeUInt16LE(1, 2);
directory.writeUInt16LE(sizes.length, 4);
let offset = directory.length;
frames.forEach((frame, index) => {
  const entry = 6 + index * 16;
  directory[entry] = sizes[index];
  directory[entry + 1] = sizes[index];
  directory.writeUInt16LE(1, entry + 4);
  directory.writeUInt16LE(32, entry + 6);
  directory.writeUInt32LE(frame.length, entry + 8);
  directory.writeUInt32LE(offset, entry + 12);
  offset += frame.length;
});
await writeFile("src/app/favicon.ico", Buffer.concat([directory, ...frames]));
for (const size of [192, 512]) {
  await sharp(svg).resize(size, size).png().toFile(`public/icons/icon-${size}.png`);
}
await sharp(svg).resize(180, 180).png().toFile("public/icons/apple-touch-icon.png");
const foreground = await sharp(svg).resize(320, 320).png().toBuffer();
await sharp({ create: { width: 512, height: 512, channels: 4, background: "#123f34" } })
  .composite([{ input: foreground, top: 96, left: 96 }])
  .png().toFile("public/icons/maskable-512.png");
