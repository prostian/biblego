/**
 * Symbole der Ereigniskategorien (FR-18), selbst gezeichnet.
 * Raster 24 × 24, nur Linien: gezeichnet mit `stroke`, ohne Füllung.
 */
export const categorySymbols = {
  // gekreuzte Schwerter: Klinge, Parierstange, Griff
  schlacht:
    "M5 3L17 15M14.5 17.5L19.5 12.5M19 3L7 15M4.5 12.5L9.5 17.5M17 15L20.5 18.5M7 15L3.5 18.5",
  // Pfeil
  reise: "M5 19L18 6M10 6H18V14",
  // Strahlenkranz
  gotteserscheinung:
    "M8 12a4 4 0 1 0 8 0a4 4 0 1 0-8 0ZM12 5.5V2.5M12 18.5V21.5M5.5 12H2.5M18.5 12H21.5M7.4 7.4L5.3 5.3M16.6 7.4L18.7 5.3M7.4 16.6L5.3 18.7M16.6 16.6L18.7 18.7",
  // Krone
  herrschaft: "M4.5 17L3 7L8.5 11L12 4.5L15.5 11L21 7L19.5 17ZM4.5 20.5H19.5",
  // aufgeschlagenes Buch
  verkuendigung:
    "M12 7C9.5 5.5 6.5 5.5 3.5 6.5V18.5C6.5 17.5 9.5 17.5 12 19C14.5 17.5 17.5 17.5 20.5 18.5V6.5C17.5 5.5 14.5 5.5 12 7V19",
  // Stern und Kreuz wie in Stammbäumen: * geboren, † gestorben
  "geburt-tod":
    "M7.5 7V17M3.2 9.5L11.8 14.5M3.2 14.5L11.8 9.5M17.5 3.5V20.5M14 9H21",
  // Tempel: Giebel, Säulen, Sockel
  "gruendung-zerstoerung":
    "M3 9L12 4L21 9ZM6 12V17.5M10 12V17.5M14 12V17.5M18 12V17.5M3 20.5H21",
};

export type Category = keyof typeof categorySymbols;

/** Tropfen 20 × 28 px, Spitze im Ursprung (docs/design.md, Marker). */
export const pinPath =
  "M0 0C-2 -6 -10 -11 -10 -18A10 10 0 1 1 10 -18C10 -11 2 -6 0 0Z";

/** Lage des Symbols: 14,4 px groß im Kopf des Tropfens, linke obere Ecke bei x, y. */
export const symbolPlacement = { x: -7.2, y: -25.2, scale: 0.6 };

const { x, y, scale } = symbolPlacement;
export const symbolInPin = `translate(${x} ${y}) scale(${scale})`;
