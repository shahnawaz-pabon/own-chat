/** Small helpers that write Lottie documents, so the animations stay readable and tiny. */

type Value = number | number[];
type Shape = Record<string, unknown>;

const EASE = { i: { x: 0.35, y: 1 }, o: { x: 0.65, y: 0 } };

export const still = (k: Value) => ({ a: 0, k });

/** Animates between values. Each step is a frame number and the value at that frame. */
export const keys = (...steps: [frame: number, value: Value][]) => ({
  a: 1,
  k: steps.map(([t, value], index) => ({
    t,
    s: typeof value === "number" ? [value] : value,
    ...(index < steps.length - 1 ? EASE : {}),
  })),
});

type Property = ReturnType<typeof still> | ReturnType<typeof keys>;

interface Transform {
  position?: Property;
  anchor?: Property;
  scale?: Property;
  rotation?: Property;
  opacity?: Property;
}

const transform = ({ position, anchor, scale, rotation, opacity }: Transform) => ({
  p: position ?? still([0, 0]),
  a: anchor ?? still([0, 0]),
  s: scale ?? still([100, 100]),
  r: rotation ?? still(0),
  o: opacity ?? still(100),
});

const rgb = (hex: string) =>
  [1, 3, 5].map((start) => Number.parseInt(hex.slice(start, start + 2), 16) / 255);

export const fill = (hex: string): Shape => ({
  ty: "fl",
  c: still([...rgb(hex), 1]),
  o: still(100),
  r: 1,
});

export const gradient = (from: number[], to: number[], ...stops: [number, string][]): Shape => ({
  ty: "gf",
  o: still(100),
  r: 1,
  t: 1,
  s: still(from),
  e: still(to),
  g: { p: stops.length, k: still(stops.flatMap(([at, hex]) => [at, ...rgb(hex)])) },
});

export const stroke = (hex: string, width: number): Shape => ({
  ty: "st",
  c: still([...rgb(hex), 1]),
  o: still(100),
  w: still(width),
  lc: 2,
  lj: 2,
});

export const ellipse = (width: number, height = width): Shape => ({
  ty: "el",
  d: 1,
  p: still([0, 0]),
  s: still([width, height]),
});

export const box = (center: number[], size: number[], radius: number): Shape => ({
  ty: "rc",
  d: 1,
  p: still(center),
  s: still(size),
  r: still(radius),
});

/** Straight lines between points. The player changes these arrays, so none may be shared. */
export const line = (points: number[][], closed = false): Shape => ({
  ty: "sh",
  ks: {
    a: 0,
    k: { c: closed, v: points, i: points.map(() => [0, 0]), o: points.map(() => [0, 0]) },
  },
});

/** Draws a stroke from its start to its end. */
export const draw = (end: Property): Shape => ({
  ty: "tm",
  s: still(0),
  e: end,
  o: still(0),
  m: 1,
});

export const group = (items: Shape[], placed: Transform = {}): Shape => ({
  ty: "gr",
  it: [...items, { ty: "tr", ...transform(placed) }],
});

interface Animation {
  width: number;
  height: number;
  /** Length in frames. */
  frames: number;
  /** Frames per second. Slow movement looks as good at 30, for half the work. */
  rate?: 30 | 60;
  /** From front to back. */
  layers: { shapes: Shape[]; placed?: Transform }[];
}

export const animation = ({ width, height, frames, rate = 60, layers }: Animation) => ({
  v: "5.13.0",
  fr: rate,
  ip: 0,
  op: frames,
  w: width,
  h: height,
  ddd: 0,
  assets: [],
  layers: layers.map(({ shapes, placed = {} }, index) => ({
    ddd: 0,
    ty: 4,
    ind: index + 1,
    sr: 1,
    st: 0,
    ip: 0,
    op: frames,
    bm: 0,
    ao: 0,
    ks: transform(placed),
    shapes,
  })),
});
