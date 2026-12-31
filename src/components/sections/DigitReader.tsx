import { useCallback, useEffect, useRef, useState, type PointerEvent } from 'react';
import { isMotionPaused } from '../../lib/motion';
import type { Point, Reading } from '../../lib/readDigit';

type Reader = typeof import('../../lib/readDigit');

/** Digits the card writes by itself, as points the pen passes. The network reads them like any other drawing. */
const EXAMPLES: Point[][][] = [
  [[[0.3, 0.25], [0.46, 0.17], [0.63, 0.21], [0.67, 0.34], [0.57, 0.45], [0.45, 0.48], [0.61, 0.53], [0.7, 0.66], [0.62, 0.8], [0.45, 0.84], [0.29, 0.76]]],
  [[[0.28, 0.2], [0.5, 0.19], [0.73, 0.2], [0.61, 0.42], [0.52, 0.62], [0.45, 0.85]]],
  [[[0.3, 0.33], [0.38, 0.2], [0.54, 0.16], [0.68, 0.26], [0.66, 0.42], [0.5, 0.61], [0.3, 0.81], [0.5, 0.81], [0.74, 0.8]]],
  [[[0.42, 0.15], [0.35, 0.36], [0.27, 0.57], [0.5, 0.57], [0.76, 0.56]], [[0.62, 0.34], [0.6, 0.6], [0.58, 0.87]]],
  [[[0.62, 0.15], [0.43, 0.31], [0.32, 0.55], [0.36, 0.77], [0.52, 0.85], [0.67, 0.74], [0.63, 0.57], [0.49, 0.53], [0.35, 0.65]]],
  [[[0.5, 0.16], [0.33, 0.32], [0.31, 0.6], [0.44, 0.83], [0.62, 0.78], [0.7, 0.5], [0.63, 0.25], [0.49, 0.16]]],
];
/** Seconds the pen needs for an example, and how long the answer stays, in milliseconds. */
const WRITE_TIME = 0.95;
const NEXT_EXAMPLE = 2800;
/** Seconds a signal takes from the drawing to the answer. */
const SIGNAL_TIME = 0.95;
const COLORS = ['--net-pen', '--net-line', '--net-off', '--net-on', '--net-win', '--net-text', '--net-pad'] as const;

interface Edge {
  layer: 0 | 1 | 2;
  from: number;
  to: number;
  /** From 0 to 1. */
  strength: number;
}

/** A smooth line through the points of an example. */
const smooth = (points: Point[]): Point[] =>
  points.flatMap((p1, i): Point[] => {
    const [p0, p2, p3] = [points[Math.max(0, i - 1)], points[i + 1], points[Math.min(points.length - 1, i + 2)]];
    if (!p2) return [p1];
    return Array.from({ length: 6 }, (_, k): Point => {
      const t = k / 6;
      const at = (axis: 0 | 1) =>
        0.5 * (2 * p1[axis] + (p2[axis] - p0[axis]) * t + (2 * p0[axis] - 5 * p1[axis] + 4 * p2[axis] - p3[axis]) * t * t + (3 * p1[axis] - p0[axis] - 3 * p2[axis] + p3[axis]) * t ** 3);
      return [at(0), at(1)];
    });
  });

/** The connections that matter most for this answer. Showing all 6,944 would be a grey area. */
function getEdges({ getWeight }: Reader, { hidden: [first, second], digit }: Reading): Edge[] {
  const edges: Edge[] = [];
  const strongest = Math.max(...first, 0.01);
  first.forEach((value, i) => {
    if (value > strongest * 0.12) edges.push({ layer: 0, from: i, to: i, strength: value / strongest });
  });
  const add = (layer: 1 | 2, values: Float32Array, to: number, count: number) => {
    const best = Array.from(values, (value, from) => ({ from, push: value * getWeight(layer, from, to) }))
      .filter(({ push }) => push > 0)
      .sort((a, b) => b.push - a.push)
      .slice(0, count);
    best.forEach(({ from, push }) => edges.push({ layer, from, to, strength: push / best[0].push }));
  };
  second.forEach((value, to) => {
    if (value > 0) add(1, first, to, 3);
  });
  add(2, second, digit, 6);
  return edges;
}

/** A real neural network that reads a drawn digit while it is being drawn. */
const DigitReader = () => {
  const [answer, setAnswer] = useState<{ digit: number; percent: number } | null>(null);
  const [isOwnDrawing, setIsOwnDrawing] = useState(false);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const state = useRef({
    reader: null as Reader | null,
    strokes: [] as Point[][],
    reading: null as Reading | null,
    edges: [] as Edge[],
    /** What the neurons and bars show. They follow the reading smoothly. */
    shown: [new Float32Array(32), new Float32Array(16), new Float32Array(10)],
    colors: {} as Record<(typeof COLORS)[number], string>,
    example: -1,
    /** The example that is being written, and since when. */
    writing: null as { strokes: Point[][]; since: number } | null,
    signalSince: -Infinity,
    isDrawing: false,
    isOwn: false,
    isOnScreen: false,
    frame: 0,
    last: 0,
    timer: 0,
  });

  /** Lets the network read what is there now. */
  const read = useCallback(() => {
    const s = state.current;
    if (!s.reader || s.strokes.length === 0) return;
    s.reading = s.reader.readDigit(s.strokes);
    s.edges = getEdges(s.reader, s.reading);
    const next = { digit: s.reading.digit, percent: Math.round(s.reading.chances[s.reading.digit] * 100) };
    setAnswer((old) => (old?.digit === next.digit && old.percent === next.percent ? old : next));
  }, []);

  const draw = useCallback((now: number) => {
    const { strokes, reading, edges, shown, colors, signalSince } = state.current;
    const canvas = canvasRef.current;
    const ink = canvas?.getContext('2d');
    if (!canvas || !ink) return;
    const [width, height] = [canvas.width, canvas.height];
    const unit = height / 138;
    const pad = { x: 9 * unit, y: 9 * unit, size: height - 18 * unit };
    const start = pad.x + pad.size;
    const room = width - start;
    const placeFirst = (i: number): Point => [start + room * 0.27 + (i % 2 ? 5 : -5) * unit, ((i + 1) / 33) * height];
    const placeSecond = (i: number): Point => [start + room * 0.56, ((i + 1) / 17) * height];
    const placeDigit = (i: number): Point => [start + room * 0.78, ((i + 0.85) / 10.7) * height];
    const dot = ([x, y]: Point, radius: number, value: number) => {
      ink.beginPath();
      ink.arc(x, y, radius, 0, Math.PI * 2);
      ink.fillStyle = colors['--net-off'];
      ink.fill();
      ink.globalAlpha = Math.min(1, value);
      ink.fillStyle = colors['--net-on'];
      ink.fill();
      ink.globalAlpha = 1;
    };

    ink.clearRect(0, 0, width, height);
    ink.fillStyle = colors['--net-pad'];
    ink.beginPath();
    ink.roundRect(pad.x, pad.y, pad.size, pad.size, 9 * unit);
    ink.fill();

    // Connections, and the signals that run along them.
    const signal = (now - signalSince) / 1000 / SIGNAL_TIME;
    ink.lineWidth = unit;
    for (const { layer, from, to, strength } of edges) {
      if (!reading) break;
      const [lookX, lookY] = reading.looksAt[from] ?? [0, 0];
      const a = layer === 0 ? ([pad.x + lookX * pad.size, pad.y + lookY * pad.size] as const) : layer === 1 ? placeFirst(from) : placeSecond(from);
      const b = layer === 0 ? placeFirst(to) : layer === 1 ? placeSecond(to) : placeDigit(to);
      const travel = signal * 3 - layer;
      ink.globalAlpha = 0.1 + 0.32 * strength;
      ink.strokeStyle = layer === 2 ? colors['--net-win'] : colors['--net-line'];
      ink.beginPath();
      ink.moveTo(...a);
      ink.lineTo(...b);
      ink.stroke();
      if (travel > 0 && travel < 1) {
        ink.globalAlpha = Math.sin(travel * Math.PI) * (0.35 + 0.65 * strength);
        ink.fillStyle = colors['--net-on'];
        ink.beginPath();
        ink.arc(a[0] + (b[0] - a[0]) * travel, a[1] + (b[1] - a[1]) * travel, 2 * unit, 0, Math.PI * 2);
        ink.fill();
      }
    }
    ink.globalAlpha = 1;

    // The drawing.
    ink.strokeStyle = colors['--net-pen'];
    ink.lineWidth = pad.size * 0.075;
    ink.lineCap = ink.lineJoin = 'round';
    for (const stroke of strokes) {
      ink.beginPath();
      stroke.forEach(([x, y]) => ink.lineTo(pad.x + x * pad.size, pad.y + y * pad.size));
      if (stroke.length === 1) ink.lineTo(pad.x + stroke[0][0] * pad.size + 0.1, pad.y + stroke[0][1] * pad.size);
      ink.stroke();
    }

    shown[0].forEach((value, i) => dot(placeFirst(i), 2.1 * unit, value));
    shown[1].forEach((value, i) => dot(placeSecond(i), 3.1 * unit, value));
    ink.font = `700 ${Math.round(9.6 * unit)}px 'JetBrains Mono', ui-monospace, monospace`;
    ink.textBaseline = 'middle';
    ink.textAlign = 'center';
    const barStart = placeDigit(0)[0] + 9 * unit;
    shown[2].forEach((value, i) => {
      const [x, y] = placeDigit(i);
      const isBest = reading?.digit === i;
      ink.fillStyle = isBest ? colors['--net-win'] : colors['--net-text'];
      ink.fillText(String(i), x, y + 0.5 * unit);
      const full = Math.max(8 * unit, width - 10 * unit - barStart);
      ink.fillStyle = colors['--net-off'];
      ink.fillRect(barStart, y - 2 * unit, full, 4 * unit);
      ink.fillStyle = isBest ? colors['--net-win'] : colors['--net-on'];
      ink.fillRect(barStart, y - 2 * unit, full * value, 4 * unit);
    });
  }, []);

  /** Runs only while something moves. */
  const wake = useCallback(() => {
    const s = state.current;
    if (s.frame) return;
    s.last = performance.now();
    const tick = (now: number) => {
      s.frame = 0;
      const isStill = isMotionPaused();
      const delta = Math.min(0.05, (now - s.last) / 1000);
      s.last = now;

      if (s.writing) {
        const total = s.writing.strokes.reduce((sum, stroke) => sum + stroke.length, 0);
        let left = isStill ? total : Math.ceil(((now - s.writing.since) / 1000 / WRITE_TIME) * total);
        const isDone = left >= total;
        s.strokes = s.writing.strokes.flatMap((stroke) => {
          const part = stroke.slice(0, Math.max(0, left));
          left -= stroke.length;
          return part.length > 0 ? [part] : [];
        });
        read();
        if (isDone) {
          s.writing = null;
          if (!isStill) s.signalSince = now;
          s.timer = window.setTimeout(writeNext, NEXT_EXAMPLE);
        }
      }

      const { reading } = s;
      const goals = reading ? [reading.hidden[0], reading.hidden[1], reading.chances] : null;
      let isMoving = s.writing !== null || s.isDrawing || now - s.signalSince < SIGNAL_TIME * 1000;
      s.shown.forEach((values, layer) => {
        const highest = goals && layer < 2 ? Math.max(...goals[layer], 0.01) : 1;
        values.forEach((value, i) => {
          const goal = goals ? goals[layer][i] / highest : 0;
          if (Math.abs(goal - value) > 0.004) isMoving = true;
          values[i] = isStill ? goal : value + (goal - value) * (1 - Math.exp(-delta * 13));
        });
      });
      draw(now);
      if (isMoving && !(isStill && !s.isDrawing)) s.frame = requestAnimationFrame(tick);
    };
    const writeNext = () => {
      if (s.isOwn || !s.isOnScreen) return;
      if (isMotionPaused() || document.hidden) {
        s.timer = window.setTimeout(writeNext, NEXT_EXAMPLE);
        return;
      }
      s.example = (s.example + 1) % EXAMPLES.length;
      s.writing = { strokes: EXAMPLES[s.example].map(smooth), since: performance.now() };
      if (!s.frame) wakeAgain();
    };
    const wakeAgain = () => {
      s.last = performance.now();
      s.frame = requestAnimationFrame(tick);
    };
    s.frame = requestAnimationFrame(tick);
  }, [draw, read]);

  const showExample = useCallback(() => {
    const s = state.current;
    window.clearTimeout(s.timer);
    s.isOwn = false;
    setIsOwnDrawing(false);
    s.example = (s.example + 1) % EXAMPLES.length;
    s.writing = { strokes: EXAMPLES[s.example].map(smooth), since: performance.now() };
    wake();
  }, [wake]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const s = state.current;
    if (!canvas) return;
    let isGone = false;

    const readColors = () => {
      const style = getComputedStyle(canvas);
      COLORS.forEach((name) => (s.colors[name] = style.getPropertyValue(name).trim()));
    };
    const resize = () => {
      const ratio = Math.min(window.devicePixelRatio || 1, 2);
      const [width, height] = [Math.round(canvas.clientWidth * ratio), Math.round(canvas.clientHeight * ratio)];
      if (width === 0 || (canvas.width === width && canvas.height === height)) return;
      canvas.width = width;
      canvas.height = height;
      draw(performance.now());
    };
    const onThemeChange = () => {
      readColors();
      draw(performance.now());
    };
    readColors();
    resize();
    const sizes = new ResizeObserver(resize);
    sizes.observe(canvas);
    const watcher = new IntersectionObserver(
      ([entry]) => {
        s.isOnScreen = entry.isIntersecting;
        window.clearTimeout(s.timer);
        if (!entry.isIntersecting || s.isOwn) return;
        // The network is loaded only when somebody comes to see it.
        void import('../../lib/readDigit').then((reader) => {
          if (isGone || !s.isOnScreen || s.isOwn) return;
          s.reader = reader;
          showExample();
        });
      },
      { threshold: 0.4 }
    );
    watcher.observe(canvas);
    window.addEventListener('themechange', onThemeChange);
    return () => {
      isGone = true;
      sizes.disconnect();
      watcher.disconnect();
      window.removeEventListener('themechange', onThemeChange);
      window.clearTimeout(s.timer);
      cancelAnimationFrame(s.frame);
      s.frame = 0;
    };
  }, [draw, showExample]);

  const clear = () => {
    const s = state.current;
    window.clearTimeout(s.timer);
    Object.assign(s, { strokes: [], reading: null, edges: [], writing: null, isOwn: true, signalSince: -Infinity });
    setAnswer(null);
    setIsOwnDrawing(true);
    wake();
  };

  const toPoint = (e: PointerEvent): Point => {
    const box = e.currentTarget.getBoundingClientRect();
    const limit = (value: number) => Math.min(0.96, Math.max(0.04, value));
    return [limit((e.clientX - box.left) / box.width), limit((e.clientY - box.top) / box.height)];
  };

  const endStroke = () => {
    const s = state.current;
    if (!s.isDrawing) return;
    s.isDrawing = false;
    if (!isMotionPaused()) s.signalSince = performance.now();
    wake();
  };

  return (
    <div className="digits">
      <div className="digits-scene">
        <canvas
          ref={canvasRef}
          role="img"
          aria-label={answer ? `A neural network reads the drawing as ${answer.digit}` : 'A neural network that reads drawn digits'}
        />
        <div
          className="digits-pad"
          onPointerDown={(e) => {
            if (e.button !== 0) return;
            const s = state.current;
            e.currentTarget.setPointerCapture(e.pointerId);
            // The first stroke of a visitor wipes the example away.
            if (!s.isOwn) clear();
            s.isDrawing = true;
            s.strokes = [...s.strokes, [toPoint(e)]];
            read();
            wake();
          }}
          onPointerMove={(e) => {
            const s = state.current;
            if (!s.isDrawing) return;
            s.strokes[s.strokes.length - 1].push(toPoint(e));
            read();
          }}
          onPointerUp={endStroke}
          onPointerCancel={endStroke}
        >
          {!answer && isOwnDrawing && <span>Draw 0 to 9</span>}
        </div>
      </div>
      <div className="digits-bar">
        <span className="digits-answer">
          {answer ? (
            <>
              <span>Reads as </span>
              <b>{answer.digit}</b> · {answer.percent}%
            </>
          ) : (
            'Draw a digit'
          )}
        </span>
        <button type="button" onClick={clear}>
          {isOwnDrawing ? 'Clear' : 'Draw your own'}
        </button>
        {isOwnDrawing && (
          <button type="button" onClick={showExample}>
            Example
          </button>
        )}
      </div>
    </div>
  );
};

export default DigitReader;
