import sharp from "sharp";
import { mkdir, access } from "node:fs/promises";
import { join } from "node:path";

const source = "resources/icon.svg";
const androidRes = "android/app/src/main/res";
const densities = [
  ["mdpi", 48], ["hdpi", 72], ["xhdpi", 96],
  ["xxhdpi", 144], ["xxxhdpi", 192],
];

await access(source);
for (const [density, size] of densities) {
  const folder = join(androidRes, `mipmap-${density}`);
  await mkdir(folder, { recursive: true });
  const output = await sharp(source).resize(size, size, { fit: "cover" }).png().toBuffer();
  await sharp(output).toFile(join(folder, "ic_launcher.png"));
  await sharp(output).toFile(join(folder, "ic_launcher_round.png"));
}
console.log("Generated Goshen launcher icons for all Android densities.");
