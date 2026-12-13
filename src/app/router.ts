import {
  createRouter,
  createWebHistory,
  type RouteLocationNormalized,
} from "vue-router";
import { loadBasePackage } from "../data/grundpaket";
import { eventsAt } from "../features/karte";

// App.vue shows list, detail or legend in the sheet itself, by the route's name.
const sheetView = { components: {} };

/** Unknown IDs lead to the start view with a short hint (FR-15). */
const startWithHint = ({ hash }: RouteLocationNormalized) => ({
  path: "/",
  query: { unbekannt: null },
  hash,
});

async function checkEvent(to: RouteLocationNormalized) {
  const { events } = await loadBasePackage();
  return events.some(({ id }) => id === to.params.id) || startWithHint(to);
}

/** A place with a single event opens it directly (FR-12). */
async function checkPlace(to: RouteLocationNormalized) {
  const here = eventsAt(String(to.params.id), await loadBasePackage());
  if (here.length === 0) return startWithHint(to);
  if (here.length > 1) return true;
  return { name: "ereignis", params: { id: here[0].id }, hash: to.hash };
}

/**
 * A shared link opens on top of the start view: back then closes the sheet
 * instead of leaving the page (#20). Runs before the router takes over the
 * history; a reload keeps the history it has.
 */
function putStartBelow() {
  const { pathname, search, hash } = location;
  if (pathname + search === "/" || history.state !== null) return;
  history.replaceState(null, "", "/");
  history.pushState(null, "", pathname + search + hash);
}

putStartBelow();

/** German paths (FR-15, ADR 0001); the map position follows #karte= (src/map). */
export const router = createRouter({
  history: createWebHistory(),
  routes: [
    { path: "/", name: "start", ...sheetView },
    { path: "/legende", name: "legende", ...sheetView },
    { path: "/ereignis/:id", name: "ereignis", ...sheetView },
    { path: "/ort/:id", name: "ort", ...sheetView },
    // bibleland's journeys are the narrative strands now (FR-54).
    {
      path: "/reise/:id",
      redirect: ({ params, hash }) => ({
        path: `/erzaehlung/${params.id}`,
        hash,
      }),
    },
    // Every other path shows the start view, never a 404: /buch and
    // /erzaehlung until #53 and #51, /person, /graph and /suche from bibleland.
    { path: "/:pfad(.*)*", redirect: ({ hash }) => ({ path: "/", hash }) },
  ],
});

// A global guard, because route guards do not run between two places or events.
router.beforeEach((to) => {
  if (to.name === "ereignis") return checkEvent(to);
  if (to.name === "ort") return checkPlace(to);
});
