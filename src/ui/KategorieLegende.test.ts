import { mount } from "@vue/test-utils";
import { expect, test } from "vitest";
import eventSchema from "../../schema/event.schema.json";
import KategorieLegende from "./KategorieLegende.vue";
import { categorySymbols } from "./symbole";
import { texts } from "./texte";

const schemaCategories = eventSchema.properties.category.enum;

test("jede Kategorie des Schemas hat genau ein Symbol", () => {
  expect(Object.keys(categorySymbols)).toEqual(schemaCategories);
  expect(new Set(Object.values(categorySymbols)).size).toBe(
    schemaCategories.length,
  );
});

test("die Legende erklärt alle Symbole mit Namen", () => {
  const entries = mount(KategorieLegende).findAll("li");
  expect(entries.map((entry) => entry.text())).toEqual(
    schemaCategories.map(
      (category) => texts.categories[category as keyof typeof texts.categories],
    ),
  );
  for (const entry of entries) {
    expect(entry.find(".symbol").attributes("d")).toBeTruthy();
  }
});
