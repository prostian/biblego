import { createApp } from "vue";
import App from "./App.vue";
import WebglHinweis from "./WebglHinweis.vue";

const canShowMap =
  document.createElement("canvas").getContext("webgl2") !== null;

createApp(canShowMap ? App : WebglHinweis).mount("#app");
