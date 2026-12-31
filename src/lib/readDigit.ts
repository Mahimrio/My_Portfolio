import { LAYERS, SCALES, WEIGHTS } from '../data/digitNetwork';

export type Point = readonly [x: number, y: number];

export interface Reading {
  /** What every neuron of the two hidden layers says. */
  hidden: [Float32Array, Float32Array];
  /** How likely each digit is. Together they make 1. */
  chances: Float32Array;
  digit: number;
  /** Where in the drawing the pixel is that each neuron of the first hidden layer reacts to most. */
  looksAt: Point[];
}

const SIDE = 14;
/** The pictures the network learned from: 28 pixels wide, the digit 20 pixels, the pen about 2.7. */
const [CANVAS, DIGIT, PEN] = [28, 20, 2.7];

const bytes = Int8Array.from(atob(WEIGHTS), (letter) => letter.charCodeAt(0));
let offset = 0;
const take = (count: number, scale: number) => {
  const values = Float32Array.from(bytes.subarray(offset, offset + count), (value) => value * scale);
  offset += count;
  return values;
};
const weights = [0, 1, 2].map((i) => take(LAYERS[i] * LAYERS[i + 1], SCALES[i]));
const biases = [0, 1, 2].map((i) => take(LAYERS[i + 1], SCALES[i + 3]));

/** The weight between neuron `from` of a layer and neuron `to` of the next one. */
export const getWeight = (layer: number, from: number, to: number) => weights[layer][from * LAYERS[layer + 1] + to];

let ink: CanvasRenderingContext2D | null = null;

/** Draws the strokes the way the training pictures look: the same size, and centred on their weight. */
function toPixels(strokes: readonly Point[][]) {
  let [left, top, right, bottom] = [Infinity, Infinity, -Infinity, -Infinity];
  let [sumX, sumY, total] = [0, 0, 0];
  for (const stroke of strokes) {
    stroke.forEach(([x, y], i) => {
      [left, top, right, bottom] = [Math.min(left, x), Math.min(top, y), Math.max(right, x), Math.max(bottom, y)];
      const [px, py] = stroke[Math.max(0, i - 1)];
      const length = Math.hypot(x - px, y - py) + 1e-4;
      sumX += ((x + px) / 2) * length;
      sumY += ((y + py) / 2) * length;
      total += length;
    });
  }
  // A single dot must not grow to a full digit.
  const scale = (DIGIT - PEN) / Math.max(0.28, right - left, bottom - top);
  const [middleX, middleY] = [sumX / total, sumY / total];

  if (!ink) {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = CANVAS;
    ink = canvas.getContext('2d', { willReadFrequently: true });
  }
  const pixels = new Float32Array(SIDE * SIDE);
  if (ink) {
    ink.clearRect(0, 0, CANVAS, CANVAS);
    ink.lineWidth = PEN;
    ink.lineCap = ink.lineJoin = 'round';
    ink.strokeStyle = '#fff';
    for (const stroke of strokes) {
      ink.beginPath();
      for (const [x, y] of stroke) ink.lineTo((x - middleX) * scale + CANVAS / 2, (y - middleY) * scale + CANVAS / 2);
      if (stroke.length === 1) ink.lineTo((stroke[0][0] - middleX) * scale + CANVAS / 2 + 0.01, (stroke[0][1] - middleY) * scale + CANVAS / 2);
      ink.stroke();
    }
    const { data } = ink.getImageData(0, 0, CANVAS, CANVAS);
    for (let i = 0; i < CANVAS * CANVAS; i++) {
      pixels[Math.floor(i / CANVAS / 2) * SIDE + Math.floor((i % CANVAS) / 2)] += data[i * 4 + 3] / 255 / 4;
    }
  }
  const toDrawing = (pixel: number): Point => [
    (((pixel % SIDE) + 0.5) * 2 - CANVAS / 2) / scale + middleX,
    ((Math.floor(pixel / SIDE) + 0.5) * 2 - CANVAS / 2) / scale + middleY,
  ];
  return { pixels, toDrawing };
}

/** Lets the network read a drawing. Points go from 0 to 1. */
export function readDigit(strokes: readonly Point[][]): Reading {
  const { pixels, toDrawing } = toPixels(strokes);
  const values = [pixels];
  for (let layer = 0; layer < 3; layer++) {
    const next = Float32Array.from(biases[layer]);
    values[layer].forEach((value, from) => {
      if (value === 0) return;
      for (let to = 0; to < next.length; to++) next[to] += value * getWeight(layer, from, to);
    });
    values.push(layer < 2 ? next.map((value) => Math.max(0, value)) : next);
  }
  const highest = Math.max(...values[3]);
  const powers = values[3].map((value) => Math.exp(value - highest));
  const sum = powers.reduce((a, b) => a + b, 0);
  const chances = powers.map((value) => value / sum);
  const looksAt = Array.from(values[1], (_, neuron) => {
    let best = 0;
    pixels.forEach((value, i) => {
      if (value * getWeight(0, i, neuron) > pixels[best] * getWeight(0, best, neuron)) best = i;
    });
    return toDrawing(best);
  });
  return { hidden: [values[1], values[2]], chances, digit: chances.indexOf(Math.max(...chances)), looksAt };
}
