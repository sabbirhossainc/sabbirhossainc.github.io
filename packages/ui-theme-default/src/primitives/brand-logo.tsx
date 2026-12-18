import { useId } from "react";

/*
 * The SH monogram emblem (docs/sh-boutique-logo-svg-spec.md), recoloured with
 * the brand gradient and retuned for a ~32px header mark
 * (replace-header-logo-with-monogram, D4). Coordinates keep the spec's
 * 512-unit canvas centred on (256, 256); the viewBox is cropped to the
 * emblem. Strokes are heavier and the ring gap wider than the spec's so the
 * two rings stay distinct at header size.
 */
const C = 256;
const OUTER_R = 104;
const INNER_R = 86;
const RING_STROKE = 8;
/** Perpendicular distance of each accent track from the centre. */
const TRACK_OFFSET = 22;
/** Tracks rise left to right at this angle. */
const ANGLE = (30 * Math.PI) / 180;
/** How far each accent segment runs past the outer ring. */
const TRACK_LENGTH = 60;
const LINE_STROKE = 7;
const LETTER_SIZE = 76;
/** Space Grotesk's cap height (700/1000 em), which the h's ascender matches: centres "Sh" optically. */
const CAP_HEIGHT = 0.7;

type Point = readonly [number, number];
type Segment = readonly [Point, Point];

/** Direction along a track (up and to the right; SVG y grows downward) and its normal. */
const D: Point = [Math.cos(ANGLE), -Math.sin(ANGLE)];
const N: Point = [Math.sin(ANGLE), Math.cos(ANGLE)];

/**
 * The four accent segments, outside the outer ring only. A track at offset o
 * meets the ring at t0 = √(r² − o²) along D; its top-right segment runs from
 * there for TRACK_LENGTH, and the bottom-left one is its point reflection
 * through the centre. Segments start on the ring's centreline and are drawn
 * under the rings, so a butt cap's corners hide beneath the ring stroke.
 */
const SEGMENTS: Segment[] = [-TRACK_OFFSET, TRACK_OFFSET].flatMap((o) => {
  const t0 = Math.sqrt(OUTER_R ** 2 - o ** 2);
  const at = (t: number): Point => [C + t * D[0] + o * N[0], C + t * D[1] + o * N[1]];
  const reflect = ([x, y]: Point): Point => [2 * C - x, 2 * C - y];
  const start = at(t0);
  const end = at(t0 + TRACK_LENGTH);
  return [
    [start, end],
    [reflect(start), reflect(end)],
  ];
});

/** Bounds of the emblem: the outer ring's outside edge and every line end's cap corners. */
const BOUNDS = (() => {
  const half = LINE_STROKE / 2;
  const corners = SEGMENTS.flatMap(([, [x, y]]) => [
    [x + half * N[0], y + half * N[1]],
    [x - half * N[0], y - half * N[1]],
  ]);
  const ring = OUTER_R + RING_STROKE / 2;
  const xs = [C - ring, C + ring, ...corners.map(([x]) => x)];
  const ys = [C - ring, C + ring, ...corners.map(([, y]) => y)];
  const minX = Math.floor(Math.min(...xs));
  const minY = Math.floor(Math.min(...ys));
  return {
    minX,
    minY,
    width: Math.ceil(Math.max(...xs)) - minX,
    height: Math.ceil(Math.max(...ys)) - minY,
  };
})();

const round = (n: number) => Math.round(n * 100) / 100;

/**
 * Rings and accent lines take one continuous left-to-right brand gradient
 * (--brand-from → --brand-to); the letters take currentColor. Decorative:
 * the link around it carries the accessible name.
 */
export function BrandLogo({ className }: { className?: string }) {
  const gradientId = `brand-logo-${useId().replace(/[^a-zA-Z0-9_-]/g, "")}`;
  const stroke = `url(#${gradientId})`;
  const { minX, minY, width, height } = BOUNDS;
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox={`${minX} ${minY} ${width} ${height}`}
      width={width}
      height={height}
      className={className}
      aria-hidden="true"
      focusable="false"
    >
      <defs>
        <linearGradient
          id={gradientId}
          gradientUnits="userSpaceOnUse"
          x1={minX}
          y1={C}
          x2={minX + width}
          y2={C}
        >
          <stop offset="0" style={{ stopColor: "var(--brand-from)" }} />
          <stop offset="1" style={{ stopColor: "var(--brand-to)" }} />
        </linearGradient>
      </defs>
      <g stroke={stroke} strokeWidth={LINE_STROKE} strokeLinecap="butt" data-part="accents">
        {SEGMENTS.map(([[x1, y1], [x2, y2]]) => (
          <line
            key={`${round(x1)},${round(y1)}`}
            x1={round(x1)}
            y1={round(y1)}
            x2={round(x2)}
            y2={round(y2)}
          />
        ))}
      </g>
      <g fill="none" stroke={stroke} strokeWidth={RING_STROKE} data-part="rings">
        <circle cx={C} cy={C} r={OUTER_R} />
        <circle cx={C} cy={C} r={INNER_R} />
      </g>
      {/* Set inline rather than via font-heading: in Bangla that class switches
          to the Bengali face, which has no Latin capitals of its own. */}
      <text
        x={C}
        y={round(C + (LETTER_SIZE * CAP_HEIGHT) / 2)}
        textAnchor="middle"
        fill="currentColor"
        fontSize={LETTER_SIZE}
        fontWeight={700}
        letterSpacing={-2}
        style={{ fontFamily: "var(--font-space-grotesk), system-ui, sans-serif" }}
      >
        Sh
      </text>
    </svg>
  );
}
