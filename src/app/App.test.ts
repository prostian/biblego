import { flushPromises, mount } from "@vue/test-utils";
import { afterEach, expect, test, vi } from "vitest";
import App from "./App.vue";
import { router } from "./router";

// happy-dom has no WebGL: the browser check fails, and so does MapLibre's context.
const hint = "BibleGo kann hier nicht starten";

const global = { plugins: [router] };

afterEach(() => vi.unstubAllGlobals());

test("ohne WebGL2 erscheint der Hinweis statt der Karte", () => {
  expect(mount(App, { global }).get("h1").text()).toBe(hint);
});

test("scheitert das Anlegen der Karte, erscheint der Hinweis", async () => {
  vi.stubGlobal("WebGL2RenderingContext", class {});
  const app = mount(App, { global, attachTo: document.body });
  await flushPromises();
  expect(app.get("h1").text()).toBe(hint);
});
