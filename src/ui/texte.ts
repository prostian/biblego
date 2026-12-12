/** Alle UI-Texte (NFR-05). Vorerst nur Deutsch; Templates enthalten keinen festen Text. */
export const texts = {
  mapTitle: "Karte",
  mapCredits: "Quellen der Karte",
  legend: "Legende",
  sheet: { grow: "Bereich vergrößern", shrink: "Bereich verkleinern" },
  placeList: {
    close: "Liste schließen",
    jump: "Springen zum Buch",
    events: (count: number) =>
      count === 1 ? "1 Ereignis" : `${count} Ereignisse`,
  },
  webglHint: {
    title: "BibleGo kann hier nicht starten",
    cause:
      "Die Karte braucht eine Grafikfunktion (WebGL\u00a02), die dein Browser nicht bereitstellt.",
    remedy:
      "Öffne BibleGo in einem aktuellen Browser, zum Beispiel Chrome, Edge, Firefox oder Safari. Ist dein Browser schon aktuell, schalte in seinen Einstellungen die Hardwarebeschleunigung ein.",
  },
  categories: {
    schlacht: "Schlacht",
    reise: "Reise",
    gotteserscheinung: "Gotteserscheinung",
    herrschaft: "Herrschaft",
    verkuendigung: "Verkündigung",
    "geburt-tod": "Geburt und Tod",
    "gruendung-zerstoerung": "Gründung und Zerstörung",
  },
};
