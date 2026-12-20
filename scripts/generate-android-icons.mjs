import sharp from "sharp";
import { mkdir, access, writeFile } from "node:fs/promises";
import { join } from "node:path";

const source = "resources/icon.svg";
const foregroundSource = "resources/icon-foreground.svg";
const androidRes = "android/app/src/main/res";
const densities = [
  ["mdpi", 48], ["hdpi", 72], ["xhdpi", 96],
  ["xxhdpi", 144], ["xxxhdpi", 192],
];
const adaptiveDensities = [
  ["mdpi", 108], ["hdpi", 162], ["xhdpi", 216],
  ["xxhdpi", 324], ["xxxhdpi", 432],
];

await access(source);
await access(foregroundSource);

// Legacy launchers: full branded square/round icon.
for (const [density, size] of densities) {
  const folder = join(androidRes, `mipmap-${density}`);
  await mkdir(folder, { recursive: true });
  const output = await sharp(source).resize(size, size, { fit: "cover" }).png().toBuffer();
  await sharp(output).toFile(join(folder, "ic_launcher.png"));
  await sharp(output).toFile(join(folder, "ic_launcher_round.png"));
}

// Adaptive launchers: a transparent Goshen church emblem over a solid plum background.
// Android applies its own mask, so keep the artwork inside the central safe zone.
for (const [density, size] of adaptiveDensities) {
  const folder = join(androidRes, `mipmap-${density}`);
  await mkdir(folder, { recursive: true });
  const output = await sharp(foregroundSource).resize(size, size, { fit: "contain" }).png().toBuffer();
  await sharp(output).toFile(join(folder, "ic_launcher_foreground.png"));
}

const adaptiveDir = join(androidRes, "mipmap-anydpi-v26");
const valuesDir = join(androidRes, "values");
await mkdir(adaptiveDir, { recursive: true });
await mkdir(valuesDir, { recursive: true });
await writeFile(join(adaptiveDir, "ic_launcher.xml"),
  `<?xml version="1.0" encoding="utf-8"?>
<adaptive-icon xmlns:android="http://schemas.android.com/apk/res/android">
    <background android:drawable="@color/ic_launcher_background"/>
    <foreground android:drawable="@mipmap/ic_launcher_foreground"/>
</adaptive-icon>
`);
await writeFile(join(adaptiveDir, "ic_launcher_round.xml"),
  `<?xml version="1.0" encoding="utf-8"?>
<adaptive-icon xmlns:android="http://schemas.android.com/apk/res/android">
    <background android:drawable="@color/ic_launcher_background"/>
    <foreground android:drawable="@mipmap/ic_launcher_foreground"/>
</adaptive-icon>
`);
await writeFile(join(valuesDir, "ic_launcher_background.xml"),
  `<?xml version="1.0" encoding="utf-8"?>
<resources><color name="ic_launcher_background">#4B087D</color></resources>
`);

console.log("Generated Goshen legacy and adaptive launcher icons for all Android densities.");
