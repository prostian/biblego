import { createApp } from "vue";
import "../ui/gestaltung.css";
import App from "./App.vue";
import { router } from "./router";

createApp(App).use(router).mount("#app");
