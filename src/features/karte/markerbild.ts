import type { MarkerImages, PlaceMarker } from "../../map/marker";
import {
  type Category,
  categorySymbols,
  pinPath,
  symbolPlacement,
} from "../../ui/symbole";

/** Abzeichen oben rechts am Tropfen, so weit außen, dass es das Symbol nicht verdeckt (#17). */
export const badge = { x: 17.5, y: -28.5, radius: 9, border: 1.5 };

// Pin 20 × 28 px with a white border of 1.5 px, tip at 0, 0 (docs/design.md, Marker).
const PIN = { halfWidth: 10.75, top: -28.75, bottom: 1 };
// Neutral symbol for places with events of several categories (#55)
const DOT = { y: -18, radius: 3.5 };
const GROUP = { radius: 15, border: 2, padding: 5 };
const WHITE = "#fff";

interface Look {
  marker: string;
  cluster: string;
  panel: string;
  font: string;
}

function measure(text: string, font: string): number {
  const context = document.createElement("canvas").getContext("2d")!;
  context.font = font;
  return context.measureText(text).width;
}

/** Canvas in CSS pixels with the origin at `x`, `y`. */
function canvas(
  size: { width: number; height: number; x: number; y: number },
  pixelRatio: number,
) {
  const context = document.createElement("canvas").getContext("2d")!;
  context.canvas.width = Math.ceil(size.width * pixelRatio);
  context.canvas.height = Math.ceil(size.height * pixelRatio);
  context.scale(pixelRatio, pixelRatio);
  context.translate(size.x, size.y);
  return context;
}

const imageOf = (context: CanvasRenderingContext2D) =>
  context.getImageData(0, 0, context.canvas.width, context.canvas.height);

function circleWithNumber(
  context: CanvasRenderingContext2D,
  shape: { x: number; y: number; width: number; radius: number },
  text: string,
) {
  const { x, y, width, radius } = shape;
  context.beginPath();
  context.roundRect(x - radius, y - radius, width, 2 * radius, radius);
  context.fill();
  context.stroke();
  context.fillStyle = WHITE;
  context.textAlign = "center";
  context.textBaseline = "middle";
  context.fillText(text, x - radius + width / 2, y);
}

/** Gesichert: gefüllter Tropfen. Sonst hohl mit dünnem Rand, damit nichts sicherer wirkt, als es ist (FR-14). */
function drawPin(
  context: CanvasRenderingContext2D,
  look: Look,
  solid: boolean,
) {
  context.fillStyle = solid ? look.marker : look.panel;
  context.strokeStyle = solid ? WHITE : look.marker;
  context.lineWidth = 1.5;
  const pin = new Path2D(pinPath);
  context.fill(pin);
  context.stroke(pin);
}

function drawSymbol(
  context: CanvasRenderingContext2D,
  symbol: string,
  color: string,
) {
  context.fillStyle = color;
  context.strokeStyle = color;
  if (!(symbol in categorySymbols)) {
    context.beginPath();
    context.arc(0, DOT.y, DOT.radius, 0, 2 * Math.PI);
    return context.fill();
  }
  const { x, y, scale } = symbolPlacement;
  context.save();
  context.translate(x, y);
  context.scale(scale, scale);
  context.lineWidth = 2.5;
  context.lineCap = context.lineJoin = "round";
  context.stroke(new Path2D(categorySymbols[symbol as Category]));
  context.restore();
}

function place(
  look: Look,
  {
    symbol,
    count,
    confidence,
  }: Pick<PlaceMarker, "symbol" | "count" | "confidence">,
  pixelRatio: number,
) {
  const text = count > 1 ? String(count) : "";
  const font = `bold 12px ${look.font}`;
  // A wide number stretches the badge to the right, away from the symbol.
  const badgeWidth = Math.max(2 * badge.radius, measure(text, font) + 8);
  const badgeRight = badge.x - badge.radius + badgeWidth + badge.border;
  const halfWidth = text ? Math.max(PIN.halfWidth, badgeRight) : PIN.halfWidth;
  const top = text ? badge.y - badge.radius - badge.border : PIN.top;
  // Symmetric, so that the middle of the bottom edge is the tip of the pin.
  const size = {
    width: 2 * halfWidth,
    height: PIN.bottom - top,
    x: halfWidth,
    y: -top,
  };
  const context = canvas(size, pixelRatio);
  const solid = confidence === "secure";
  drawPin(context, look, solid);
  drawSymbol(context, symbol, solid ? WHITE : look.marker);
  if (text) {
    context.fillStyle = look.cluster;
    context.lineWidth = badge.border;
    context.font = font;
    circleWithNumber(context, { ...badge, width: badgeWidth }, text);
  }
  return imageOf(context);
}

function group(look: Look, count: number, pixelRatio: number) {
  const text = String(count);
  const font = `bold 13px ${look.font}`;
  const radius = Math.max(
    GROUP.radius,
    measure(text, font) / 2 + GROUP.padding,
  );
  const outer = radius + GROUP.border;
  const context = canvas(
    { width: 2 * outer, height: 2 * outer, x: outer, y: outer },
    pixelRatio,
  );
  context.fillStyle = look.cluster;
  context.strokeStyle = WHITE;
  context.lineWidth = GROUP.border;
  context.font = font;
  circleWithNumber(context, { x: 0, y: 0, width: 2 * radius, radius }, text);
  return imageOf(context);
}

/** Markerbilder in den Farben und der Schrift der Gestaltung (docs/design.md, Marker). */
export function markerImages(css: CSSStyleDeclaration): MarkerImages {
  const look = {
    marker: css.getPropertyValue("--marker"),
    cluster: css.getPropertyValue("--cluster"),
    panel: css.getPropertyValue("--panel"),
    font: css.getPropertyValue("--font-ui"),
  };
  return {
    place: (marker, pixelRatio) => place(look, marker, pixelRatio),
    group: (count, pixelRatio) => group(look, count, pixelRatio),
  };
}
