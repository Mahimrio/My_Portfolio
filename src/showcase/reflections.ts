import { breathe } from './kit';
import { CubeUVReflectionMapping, DataTexture, DataUtils, HalfFloatType, LinearFilter, RGBAFormat, type Texture } from 'three';

// Shiny materials need a picture of their surroundings, once sharp and in several steps of blur. three.js can
// make it on the graphics card, but preparing that freezes the page for half a second. This works it out directly:
// a soft sky with three lamps. The layout of the picture is the one that three's materials read.

/** Sharpest step: faces of 2^6 pixels. */
const MAX_MIP = 6;
const HEIGHT = 4 * 2 ** MAX_MIP;
const WIDTH = 3 * Math.max(2 ** MAX_MIP, 7 * 16);

/** Roughness that three reads from each step of the picture, from -2 to the sharpest. */
const ROUGHNESS = [1, 0.8, 0.7, 0.55, 0.4, 0.305, 0.21, 0.152, 0.108];

/** Direction, brightness and sharpness of each lamp. */
const LAMPS = [
  { at: [-0.52, 0.76, 0.4], power: 13, sharpness: 34 },
  { at: [0.82, 0.42, 0.38], power: 7, sharpness: 26 },
  { at: [0.2, 0.5, -0.84], power: 6, sharpness: 18 },
];

/** The direction that a place on one of the six faces looks at. */
function getDirection(face: number, a: number, b: number): [number, number, number] {
  const direction = [[1, b, a], [-a, 1, -b], [-a, b, 1], [-1, b, -a], [-a, -1, b], [a, b, -1]][face];
  const length = Math.hypot(a, b, 1);
  return [direction[0] / length, direction[1] / length, direction[2] / length];
}

let pixels: Uint16Array<ArrayBuffer> | null = null;

async function paintPixels(): Promise<Uint16Array<ArrayBuffer>> {
  const data = new Uint16Array(WIDTH * HEIGHT * 4);
  for (const [step, roughness] of ROUGHNESS.entries()) {
    const mip = step - 2;
    const size = 2 ** Math.max(mip, 4);
    const left = Math.max(4 - mip, 0) * 3 * 16;
    const top = 4 * (2 ** MAX_MIP - size);
    // A rough surface sees every lamp wider and weaker.
    const blur = 1 / (2 * roughness ** 4);
    const lamps = LAMPS.map(({ at, power, sharpness }) => ({
      at,
      power: (power * blur) / (sharpness + blur),
      sharpness: (sharpness * blur) / (sharpness + blur),
    }));
    for (let face = 0; face < 6; face++) {
      for (let row = 0; row < size; row++) {
        if (row % 8 === 0) await breathe();
        for (let column = 0; column < size; column++) {
          const [x, y, z] = getDirection(face, ((column - 0.5) / (size - 2)) * 2 - 1, ((row - 0.5) / (size - 2)) * 2 - 1);
          const sky = 0.5 + 0.5 * y * (1 - 0.35 * roughness);
          let light = 0.22 + 0.95 * sky * sky * (3 - 2 * sky);
          for (const { at, power, sharpness } of lamps) {
            light += power * Math.exp(sharpness * (x * at[0] + y * at[1] + z * at[2] - 1));
          }
          const i = ((top + row + (face > 2 ? size : 0)) * WIDTH + left + column + (face % 3) * size) * 4;
          data[i] = DataUtils.toHalfFloat(light * 0.92);
          data[i + 1] = DataUtils.toHalfFloat(light * 0.97);
          data[i + 2] = DataUtils.toHalfFloat(light * 1.05);
          data[i + 3] = DataUtils.toHalfFloat(1);
        }
      }
    }
  }
  return data;
}

/** What the shiny parts of a model reflect. */
export async function createReflections(): Promise<Texture> {
  pixels ??= await paintPixels();
  const texture = new DataTexture(pixels, WIDTH, HEIGHT, RGBAFormat, HalfFloatType);
  texture.mapping = CubeUVReflectionMapping;
  texture.minFilter = texture.magFilter = LinearFilter;
  texture.needsUpdate = true;
  return texture;
}
