import { mount } from "@vue/test-utils";
import { expect, test } from "vitest";
import BottomSheet from "./BottomSheet.vue";

const stageOf = (sheet: ReturnType<typeof mount>) =>
  sheet.get("section").attributes("data-stage");

test("Antippen der Griffleiste schaltet Griff → halb → voll → Griff", async () => {
  const sheet = mount(BottomSheet);
  const grip = sheet.get("button");
  expect(stageOf(sheet)).toBe("griff");
  expect(grip.attributes("aria-label")).toBe("Bereich vergrößern");
  for (const stage of ["halb", "voll", "griff"]) {
    await grip.trigger("click");
    expect(stageOf(sheet)).toBe(stage);
  }
});

test("ganz geöffnet heißt die Griffleiste „verkleinern“", async () => {
  const sheet = mount(BottomSheet);
  await sheet.get("button").trigger("click");
  await sheet.get("button").trigger("click");
  expect(sheet.get("button").attributes("aria-label")).toBe(
    "Bereich verkleinern",
  );
});

test.each([
  [300, "halb"],
  [600, "voll"],
  [40, "griff"],
])(
  "Wischen um %i px nach oben rastet auf „%s“ ein",
  async (distance, stage) => {
    const sheet = mount(BottomSheet);
    const header = sheet.get(".kopf");
    await header.trigger("pointerdown", { clientY: 700, pointerId: 1 });
    await header.trigger("pointermove", {
      clientY: 700 - distance,
      pointerId: 1,
    });
    await header.trigger("pointerup", { pointerId: 1 });
    await sheet.get("button").trigger("click");
    // The click after a drag does not change the stage again.
    expect(stageOf(sheet)).toBe(stage);
  },
);

test("im Griff-Zustand ist der Inhalt nicht erreichbar", () => {
  const sheet = mount(BottomSheet, { slots: { default: "<a href='#'>x</a>" } });
  expect(sheet.get(".inhalt").attributes()).toHaveProperty("inert");
});
