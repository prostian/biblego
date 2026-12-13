# Redaktionsrichtlinien

Den Erstbestand in `data/` erstellt Claude Code allein, ohne menschliche Redaktion (FR-55). Diese Regeln gelten für jedes Ereignis, jeden Ort und jede Datierung. Welche Felder es gibt und welche Pflicht sind, legt `schema/` fest. Was `npm run validate` automatisch prüft, steht in `schema/README.md` unter „Prüfungen“.

## Erfassungsregel (FR-01)

Nimm nur **Schlüsselereignisse** auf, also geografisch bedeutsame Wendepunkte einer Erzählung. Ein Ereignis kommt hinein, wenn mindestens eines davon zutrifft:

1. Eine Hauptperson wechselt den Ort.
2. Ein politisches oder militärisches Ereignis verändert Herrschaft oder Grenzen.
3. Das Ereignis ist allgemein bekannt und an einen Ort gebunden (Taufe Jesu, Bergpredigt, Turmbau).

- **Nicht aufnehmen:** Reden, Gleichnisse, Genealogien und Gesetzestexte ohne geografische Bedeutung.
- **Mehrere Ereignisse am selben Ort** erfasst du einzeln. Sie teilen sich denselben Ort (Josef: verkauft, bei Potifar, im Gefängnis, vor dem Pharao …).
- **Parallelberichte** (Mt/Mk/Lk, Könige/Chronik) werden **ein** Ereignis mit mehreren Stellen in `refs`.
- **Briefe:** Je Brief erfasst du den Abfassungsort (`letter-written`), den Empfänger (`letter-recipient`) und die im Brief genannten Reisen.
- **Stellen:** `refs` ist die Versspanne der ganzen Handlung, `key_verse` der Schlüsselvers innerhalb dieser Spanne.
- **IDs:** Eine `id` änderst du nie, auch nicht, wenn sich der Titel ändert. Links wie `/ereignis/<id>` hängen daran (FR-15).

## Regeln

### 1. Gib nur wieder, was der Text erzählt

In `title` und `summary` steht nur, was in den Stellen steht. Keine Deutung, keine Wertung, keine Aussage über Historizität oder Gattung.

Beispiel: Turmbau zu Babel, Gen 11,1–9.

- **Richtig:** „Die Menschen bauen in einer Ebene eine Stadt und einen Turm, dessen Spitze an den Himmel reichen soll. Gott verwirrt ihre Sprache und zerstreut sie über die ganze Erde. Sie hören auf, die Stadt zu bauen, die den Namen Babel erhält.“
- **Falsch:** „Die Erzählung erklärt die Vielfalt der Sprachen und warnt vor menschlichem Hochmut. Vermutlich geht sie auf die Zikkurat von Babylon zurück.“ Das ist eine Deutung („erklärt“), eine Wertung („Hochmut“) und eine Aussage über die Historizität („vermutlich geht sie zurück“).

### 2. Beleg jede Angabe (FR-05)

- Jede Koordinate, Datierung und Grenze bekommt einen Beleg (`sourceRef`). Die Quelle steht in `data/sources.json`.
- Jedes Ereignis ist mindestens durch seine Bibelstellen belegt.
- Ein Ort oder Kandidat mit `confidence: disputed` braucht mindestens einen Beleg vom Typ `dataset`, `reference` oder `url`, nicht nur `bible` oder `own`.
- Kennt OpenBible den Ort, trag seine OpenBible-ID in `external_ids.openbible` ein. Namensgleiche Orte (Rama, Kana, Bethsaida …) sind getrennte Datensätze mit eigener `id` und eigener OpenBible-ID.

### 3. Erfinde nichts

Was sich nicht belegen lässt, schätzt du nicht:

- **Ort ohne belegbare Lage:** `confidence: unknown`, ohne Koordinate, auch nicht 0/0.
- **Zeit ohne belegbare Spanne:** `precision: undatable`.
- **Ereignis ohne bestimmbaren Ort:** `place_origin: unknown`.
- **Grenze ohne Beleg:** nicht erfassen.

### 4. Stell Strittiges dar, entscheide es nicht

- Mehrere ernsthaft vertretene Lokalisierungen werden Kandidaten desselben Orts. Welcher davon `primary_candidate` ist, regelt FR-02.
- Datierungen folgen der katholischen Chronologie (FR-03).
- Formuliere „laut Erzählung“ und „Lage umstritten“.

### 5. Prüf Bibelstellen gegen den Volltext

Kapitel und Verse aus `refs` und `key_verse` müssen im Volltext der Übersetzung existieren, und `key_verse` muss in einer `refs`-Spanne liegen. `npm run validate` prüft das (Prüfung 11), ein Verstoß ist ein Fehler.

### 6. Schreib Namen wie die Übersetzung

- **Bücher** heißen und kürzen sich ab wie in der Einheitsübersetzung: Genesis, 2 Samuel, Ijob; Gen, 2 Sam, Ijob.
- **Personen und Orte** schreibst du überall wie die Elberfelder 1905, in deuterokanonischen Büchern wie Allioli/Arndt 1914: in `title` und `summary`, in `persons.json`, `places.json` und `stories.json`. Beispiel: Tarah, nicht Terach.
- **Hauptname:** Schreibt die Übersetzung denselben Namen verschieden (Mose, Moses), gilt die häufigste Schreibung. Zähl dafür nur Stellen, die diese Person oder diesen Ort meinen.
- Kommt ein Name in der Übersetzung nicht vor (Qumran, Masada), nimm die übliche deutsche Form. Feste Bezeichnungen heutiger Fundstücke bleiben (Mescha-Stele, Kyros-Zylinder).
- Andere Schreibungen werden Aliase, bei Büchern `alt_names`. Verse bleiben wörtlich.
- **Gängiger Name:** Weicht der Elberfelder-Name deutlich vom gängigen ab (Noph – Memphis, Melite – Malta, Salzmeer – Totes Meer), trag den gängigen in `common_name` ein. Titel, Auswahlliste und Ortsangabe zeigen ihn dann in Klammern dahinter: „Der Schiffbruch vor Melite (Malta)“. Schreib ihn nicht selbst in den Titel, und nenn den Namen im Titel ungebeugt, sonst findet der Build ihn nicht. In Bibelkreisen bekannte Namen bekommen keinen Zusatz (Babel, Kores).

### 7. Personen und Orte müssen in der Stelle vorkommen

Jede Person und jeder Ort des Ereignisses muss mit Namen oder Alias in den Stellen vorkommen. `npm run validate` prüft das (Prüfung 11), ein Verstoß ist eine Warnung.

Bei einer Warnung:
- Schreibt der Text den Namen anders, ergänze die Schreibung als Alias (z. B. „Moses“ zu Mose). Ist sie häufiger als der Hauptname, wird sie nach Regel 6 der Hauptname.
- Sonst prüf die Zuordnung.

### 8. Erfass buchweise

Je Buch gibt es einen Pull Request. Arbeitsschritte:

1. **Erfassen:** Ereignisse, Orte und Datierungen des Buchs nach diesen Regeln anlegen. `npm run validate` muss ohne Fehler durchlaufen.
2. **Zweiter Durchgang (Pflicht):** Ein eigener Agent, der die Ereignisse nicht erstellt hat, prüft
   - alle Zusammenfassungen (`summary`) des Buchs gegen Regel 1,
   - alle Koordinaten und Datierungen gegen Regel 3: Stammt die Angabe aus ihrem Beleg, oder ist sie geschätzt?
   - ob ein Parallelbericht doppelt als eigenes Ereignis erfasst ist (Erfassungsregel).

   Er bekommt nur die Ereignisse des Buchs, ihre Orte mit Kandidaten und Belegen, den Text ihrer Stellen und diese Richtlinien, nicht den Verlauf der Erstellung. Bei Büchern mit Parallelbüchern bekommt er zusätzlich deren bereits erfasste Ereignisse: die Evangelien untereinander (Mt, Mk, Lk, Joh) sowie Samuel und Könige ↔ Chronik.
3. **Beheben:** Alle Befunde des zweiten Durchgangs behebst du vor dem Merge.
4. **Bericht im Pull Request** über:
   - die Anzahl der Ereignisse,
   - die offenen `unknown`-Fälle,
   - Abweichungen zu OpenBible, also Koordinaten, die mehr als 10 km abweichen (FR-02): die Ausgabe von `npm run abgleich:openbible`,
   - die Befunde des zweiten Durchgangs zu Regel 1, zu Regel 3 und zu Parallelberichten (auch „keine“) und wie sie behoben wurden.
