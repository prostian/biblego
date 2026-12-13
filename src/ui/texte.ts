/** Alle UI-Texte (NFR-05). Vorerst nur Deutsch; Templates enthalten keinen festen Text. */
export const texts = {
  mapTitle: "Karte",
  mapCredits: "Quellen der Karte",
  unknownLink: "Link nicht gefunden. Du siehst die Startansicht.",
  legend: {
    title: "Legende",
    place: "Lage des Orts",
    unknown: "Lage unbekannt: kein Marker",
  },
  sheet: { grow: "Bereich vergrößern", shrink: "Bereich verkleinern" },
  placeList: {
    close: "Liste schließen",
    jump: "Springen zum Buch",
    events: (count: number) =>
      count === 1 ? "1 Ereignis" : `${count} Ereignisse`,
  },
  detail: {
    backToList: "Zurück zur Liste",
    close: "Schließen",
    steps: "Ereignisse der Reihe nach",
    previous: "Voriges Ereignis",
    next: "Nächstes Ereignis",
    share: "Teilen",
    copied: "Link kopiert",
    notCopied: (link: string) => `Kopieren nicht möglich. Link: ${link}`,
    quoted: (verse: string) => `„${verse}“`,
    wholeStory: "Die ganze Erzählung:",
    place: "Ort",
    time: "Zeit",
    basis: "Grundlage:",
    story: "Teil von",
    position: (title: string, position: number, count: number) =>
      `${title} (${position} von ${count})`,
    confidence: {
      secure: "Lage gesichert",
      probable: "Lage wahrscheinlich",
      disputed: "Lage umstritten",
      unknown: "Lage unbekannt",
    } as Record<string, string>,
    sources: "Belege",
    placeSources: "Lage",
    dateSources: "Datierung",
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
