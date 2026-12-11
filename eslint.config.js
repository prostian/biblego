import {
  defineConfigWithVueTs,
  vueTsConfigs,
} from "@vue/eslint-config-typescript";
import skipFormatting from "eslint-config-prettier/flat";
import boundaries from "eslint-plugin-boundaries";
import pluginVue from "eslint-plugin-vue";

const allow = (from, to) => ({
  from: { element: { type: from } },
  allow: { to: { element: to } },
});

const onlyInMap = {
  name: "maplibre-gl",
  message: "MapLibre nur in src/map/ importieren.",
};
const browserGlobals = [
  "window",
  "document",
  "navigator",
  "location",
  "localStorage",
  "sessionStorage",
  "indexedDB",
];

export default defineConfigWithVueTs(
  { ignores: ["dist/"] },
  pluginVue.configs["flat/recommended"],
  vueTsConfigs.recommended,
  {
    rules: {
      "max-lines": ["error", 250],
      "max-lines-per-function": ["error", 40],
      complexity: ["error", 10],
      "max-depth": ["error", 3],
      "max-params": ["error", 3],
      "no-nested-ternary": "error",
      "vue/component-api-style": ["error", ["script-setup"]],
      // NFR-05: UI-Texte stehen in src/ui/texte.ts, nicht im Template.
      "vue/no-bare-strings-in-template": "error",
    },
  },
  {
    files: ["**/{utils,helpers,misc,common,shared,lib}/**"],
    rules: {
      "no-restricted-syntax": [
        "error",
        {
          selector: "Program",
          message: "Keine Sammelordner – siehe CLAUDE.md, Ordnerstruktur.",
        },
      ],
    },
  },
  {
    files: ["src/**"],
    plugins: { boundaries },
    settings: {
      "import/resolver": { node: { extensions: [".ts", ".vue"] } },
      "boundaries/elements": [
        { type: "app", pattern: "src/app" },
        { type: "feature", pattern: "src/features/*", capture: ["name"] },
        { type: "map", pattern: "src/map" },
        { type: "domain", pattern: "src/domain" },
        { type: "data", pattern: "src/data" },
        { type: "ui", pattern: "src/ui" },
      ],
    },
    rules: {
      "no-restricted-imports": ["error", { paths: [onlyInMap] }],
      "boundaries/no-unknown-files": "error",
      "boundaries/dependencies": [
        "error",
        {
          default: "disallow",
          policies: [
            allow("app", { type: "*" }),
            allow("feature", [
              { type: ["domain", "data", "map", "ui"] },
              {
                type: "feature",
                captured: { name: "{{ from.element.captured.name }}" },
              },
            ]),
            allow("map", { type: ["map", "domain"] }),
            allow("data", { type: ["data", "domain"] }),
            allow("ui", { type: ["ui", "domain"] }),
            allow("domain", { type: "domain" }),
          ],
        },
      ],
    },
  },
  {
    files: ["src/map/**"],
    rules: { "no-restricted-imports": "off" },
  },
  {
    files: ["src/domain/**"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          paths: [
            onlyInMap,
            { name: "vue", message: "src/domain/ bleibt frei von UI." },
          ],
        },
      ],
      "no-restricted-globals": [
        "error",
        ...browserGlobals.map((name) => ({
          name,
          message: "src/domain/ nutzt keine Browser-APIs.",
        })),
      ],
    },
  },
  skipFormatting,
);
