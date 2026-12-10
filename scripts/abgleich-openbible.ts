/**
 * Gibt für den Erfassungsbericht aus, welche Kandidaten in <ordner>/places.json
 * mehr als 10 km von OpenBible abweichen (FR-02).
 * Aufruf: npm run abgleich:openbible [-- <ordner>], Standard ist data.
 */
import { loadDataset } from "./datenpruefung.ts";
import { openBibleDeviations } from "./openbible.ts";

const [dir = "data"] = process.argv.slice(2);
const deviations = openBibleDeviations(loadDataset(dir));
for (const deviation of deviations) console.log(deviation);
console.log(`Abgleich mit OpenBible: ${deviations.length} Befunde`);
