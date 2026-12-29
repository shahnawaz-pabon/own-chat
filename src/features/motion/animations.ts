import {
  animation,
  box,
  draw,
  ellipse,
  fill,
  gradient,
  group,
  keys,
  line,
  still,
  stroke,
} from "./lottie";

const ROSE = "#ec62b8";
const ORCHID = "#b52fc0";
const VIOLET = "#6d28d9";
const PINK = "#e0287d";
const SKY = "#38bdf8";
const AMBER = "#fbbf24";

/** A blink, twice in each loop, and a glance to either side. */
const eye = (x: number) =>
  group([box([0, 0], [17, 37], 8.5), fill("#ffffff")], {
    position: keys(
      [0, [x, -9]],
      [62, [x, -9]],
      [72, [x + 9, -11]],
      [128, [x + 9, -11]],
      [140, [x - 9, -7]],
      [190, [x - 9, -7]],
      [200, [x, -9]],
      [240, [x, -9]],
    ),
    scale: keys(
      [30, [100, 100]],
      [33, [100, 8]],
      [37, [100, 100]],
      [164, [100, 100]],
      [167, [100, 8]],
      [171, [100, 100]],
    ),
  });

/** The bubble and its eyes, around the middle of the bubble. */
const mascot = () => [
  eye(-20),
  eye(20),
  group([
    box([0, -3], [140, 117], 56),
    // Clockwise, like the box. The other way round, the overlap would be cut out.
    line(
      [
        [4, 50],
        [-47, 76],
        [-45, 30],
      ],
      true,
    ),
    gradient([-66, -58], [70, 66], [0, ROSE], [0.5, ORCHID], [1, VIOLET]),
  ]),
];

/** A small ball that circles the mascot. */
const satellite = (color: string, size: number, distance: number, start: number, turn: number) => ({
  shapes: [group([ellipse(size), fill(color)], { position: still([distance, 0]) })],
  placed: {
    position: still([120, 118]),
    rotation: {
      a: 1,
      k: [
        { t: 0, s: [start], i: { x: 1, y: 1 }, o: { x: 0, y: 0 } },
        { t: 240, s: [start + turn] },
      ],
    },
  },
});

/** The mascot floats, blinks and looks around. */
export const hello = animation({
  width: 240,
  height: 240,
  frames: 240,
  rate: 30,
  layers: [
    {
      shapes: mascot(),
      placed: {
        position: keys([0, [120, 122]], [120, [120, 106]], [240, [120, 122]]),
        rotation: keys([0, -3], [120, 3], [240, -3]),
      },
    },
    satellite(AMBER, 15, 101, -35, 360),
    satellite(SKY, 11, 106, 90, 360),
    satellite(PINK, 8, 96, 200, -360),
    {
      shapes: [group([ellipse(96, 12), fill(VIOLET)])],
      placed: {
        position: still([120, 224]),
        opacity: keys([0, 26], [120, 12], [240, 26]),
        scale: keys([0, [100, 100]], [120, [76, 100]], [240, [100, 100]]),
      },
    },
  ],
});

/** The mascot alone, in the size and place of the still picture, for the logo. */
export const logo = animation({
  width: 64,
  height: 64,
  frames: 240,
  rate: 30,
  layers: [
    {
      shapes: mascot(),
      placed: {
        position: keys(
          [0, [32, 30.5]],
          [60, [32, 27.5]],
          [120, [32, 30.5]],
          [180, [32, 27.5]],
          [240, [32, 30.5]],
        ),
        rotation: keys([0, -5], [120, 5], [240, -5]),
        scale: still([38, 38]),
      },
    },
  ],
});

const dot = (x: number, color: string, delay: number) => ({
  shapes: [group([ellipse(13), fill(color)])],
  placed: {
    position: keys(
      [0, [x, 25]],
      [delay, [x, 25]],
      [delay + 14, [x, 11]],
      [delay + 30, [x, 25]],
      [72, [x, 25]],
    ),
  },
});

/** Three dots, shown until the first words of a reply arrive. */
export const typing = animation({
  width: 72,
  height: 36,
  frames: 72,
  layers: [dot(14, ROSE, 0), dot(36, ORCHID, 9), dot(58, VIOLET, 18)],
});

const RAYS = [0, 60, 120, 180, 240, 300];

/** A check mark that draws itself, with a small burst. */
export const success = animation({
  width: 80,
  height: 80,
  frames: 60,
  layers: [
    {
      shapes: [
        group([
          line([
            [-11, 1],
            [-3, 9],
            [12, -8],
          ]),
          stroke("#ffffff", 6),
          draw(keys([14, 0], [34, 100])),
        ]),
      ],
      placed: { position: still([40, 40]) },
    },
    {
      shapes: [group([ellipse(48), fill("#12805a")])],
      placed: {
        position: still([40, 40]),
        scale: keys([0, [0, 0]], [16, [114, 114]], [26, [100, 100]]),
      },
    },
    ...RAYS.map((angle, index) => ({
      shapes: [
        group([ellipse(6), fill([PINK, SKY, AMBER][index % 3] ?? PINK)], {
          position: keys([12, [16, 0]], [44, [37, 0]]),
          scale: keys([12, [100, 100]], [30, [100, 100]], [50, [0, 0]]),
        }),
      ],
      placed: { position: still([40, 40]), rotation: still(angle) },
    })),
  ],
});
