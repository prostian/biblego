import { mount } from "@vue/test-utils";
import { expect, test } from "vitest";
import App from "./App.vue";

test("zeigt den Namen der Seite", () => {
  expect(mount(App).get("h1").text()).toBe("BibleGo");
});
