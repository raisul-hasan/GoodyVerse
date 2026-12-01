import sharp from "sharp";

export async function fixtureImage() {
  return sharp({
    create: {
      width: 60,
      height: 90,
      channels: 3,
      background: { r: 85, g: 110, b: 95 },
    },
  })
    .png()
    .toBuffer();
}
