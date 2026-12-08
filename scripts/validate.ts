import { checkDataset, loadDataset, type Finding } from "./datenpruefung.ts";

function check(dir: string, complete: boolean): Finding[] {
  return checkDataset(loadDataset(dir), complete).map((finding) => ({
    ...finding,
    file: `${dir}/${finding.file}`,
  }));
}

const findings = [...check("data/examples", false), ...check("data", true)];
for (const { warning, file, path, message } of findings) {
  console.log(`${warning ? "Warnung" : "Fehler"}  ${file}#${path}  ${message}`);
}
const errors = findings.filter((finding) => !finding.warning).length;
console.log(
  `Datenprüfung: ${errors} Fehler, ${findings.length - errors} Warnungen`,
);
process.exitCode = errors > 0 ? 1 : 0;
