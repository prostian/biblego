import { createApp } from "vue";
import "../ui/gestaltung.css";
import App from "./App.vue";
import WebglHinweis from "./WebglHinweis.vue";

// Only checks that WebGL2 exists: creating a context here would block the
// main thread on startup. A context that cannot be created is handled by the map.
const canShowMap = "WebGL2RenderingContext" in window;

createApp(canShowMap ? App : WebglHinweis).mount("#app");
