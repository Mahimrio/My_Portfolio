import type { Handnote } from '../../../handnote/types.ts';

// SAMPLE. It shows every kind of block, and exists only while developing (`npm run dev`). The live site never gets it.
// All facts are about the digit reader in the About section.
const note: Handnote = {
  slug: 'digit-reader-demo',
  title: 'Digit reader',
  author: 'Sample note',
  pages: [
    {
      title: 'What it does',
      blocks: [
        { type: 'text', text: 'You draw a digit. A small neural network says which one it is, ==while you are still drawing.==' },
        { type: 'text', text: 'Rules for this build:' },
        { type: 'list', items: ['it runs in the browser, no server', 'the whole network fits in **7 KB**', 'every light shows a real neuron'] },
        { type: 'note', text: 'Sample notebook. Your own notes go here!' },
      ],
    },
    {
      title: 'From pen to answer',
      blocks: [
        {
          type: 'flow',
          steps: [
            { label: 'Pen strokes', arrow: 'centre + resize' },
            { label: '14 x 14 pixels', arrow: '6,272 weights' },
            { label: '32 neurons', arrow: '512 weights' },
            { label: '16 neurons', arrow: '160 weights' },
            { label: '10 digits' },
          ],
        },
        { type: 'text', text: 'The tallest bar wins.' },
      ],
    },
    {
      title: 'One neuron',
      blocks: [
        { type: 'formula', formula: 'a_{j} = max(0, Σ w_{ij} x_{i} + b_{j})', meaning: 'inputs times weights, never below zero' },
        { type: 'text', text: 'The last layer turns its ten numbers into chances:' },
        { type: 'formula', formula: 'p_{k} = exp(z_{k}) / Σ exp(z_{i})', meaning: 'together they make 1' },
        { type: 'text', text: 'So ==97%== means 0.97 of all the belief went to that digit.' },
      ],
    },
    {
      title: 'Where the weights are',
      blocks: [
        {
          type: 'chart',
          kind: 'bar',
          values: [
            { label: 'layer 1', value: 6272 },
            { label: 'layer 2', value: 512 },
            { label: 'layer 3', value: 160 },
          ],
          highlight: 0,
          alt: 'Bar chart of weights: layer 1 has 6,272, layer 2 has 512 and layer 3 has 160',
        },
        { type: 'text', text: '**Nine of ten** weights look at raw pixels.' },
        { type: 'text', text: 'That is why the picture shrinks to 14 x 14 first. At 28 x 28 the first layer would be four times as big.' },
      ],
    },
    {
      title: 'How it learns',
      blocks: [
        {
          type: 'flow',
          steps: [
            { label: 'Take 200 digits', arrow: 'turn, resize' },
            { label: 'Guess', arrow: 'compare' },
            { label: 'Measure the error', arrow: 'gradients' },
            { label: 'Adjust weights' },
          ],
          loop: '300 times a round',
        },
        { type: 'text', text: '14 rounds over 60,000 digits. It took about 97 seconds with NumPy.' },
      ],
    },
    {
      title: 'The part that matters',
      blocks: [
        { type: 'text', text: 'A mouse drawing is not an MNIST picture. It can be tiny, or stuck in a corner.' },
        { type: 'text', text: 'So every drawing is ==centred on its weight== and scaled to 20 of 28 pixels, like the training data.' },
        {
          type: 'sketch',
          alt: 'A small 7 in the corner of a box, an arrow, and a large 7 in the middle of a box',
          svg: '<svg viewBox="0 0 280 126"><path d="M14 14Q58 10 104 14 107 60 104 108 58 112 14 108 11 60 14 14z"/><path class="r" d="M24 24L44 23 34 48"/><path d="M122 62Q138 58 156 62M156 62l-10-8M156 62l-9 9"/><path d="M174 14Q218 10 264 14 267 60 264 108 218 112 174 108 171 60 174 14z"/><path class="r" d="M194 30L244 28 218 94"/></svg>',
        },
        { type: 'text', text: '**Same pixels in, same meaning out.**' },
      ],
    },
    {
      title: 'Down to one byte',
      blocks: [
        { type: 'text', text: 'Each weight becomes a whole number from -127 to 127, plus one scale per layer.' },
        { type: 'code', code: 'scale = abs(w).max() / 127\nq = round(w / scale)\n  .astype(int8)\n\n# in the browser\nw = q * scale' },
        { type: 'list', items: ['before: 96.6% right', 'after: ==96.6% right==', 'size: 7,002 bytes'] },
      ],
    },
    {
      title: 'See it running',
      blocks: [
        { type: 'text', text: 'It lives on the homepage, in the card "My Interests".' },
        { type: 'links', items: [{ label: 'The digits it learned from', href: 'https://yann.lecun.com/exdb/mnist/' }] },
        { type: 'image', src: 'og-card.jpg', alt: 'The share picture of this portfolio', lines: 6, caption: 'a photo looks like this' },
      ],
    },
  ],
};

export default note;
