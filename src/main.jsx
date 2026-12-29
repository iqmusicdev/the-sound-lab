import React from "react";
import ReactDOM from "react-dom/client";
import App from "./App.jsx";
import { runLoader } from "./lib/loader.js";
import "./styles.css";

// Al recargar, el sitio siempre empieza en el Hero (sin volver a la posición anterior).
window.history.scrollRestoration = "manual";
if (performance.getEntriesByType("navigation")[0]?.type === "reload") {
  window.history.replaceState(null, "", window.location.pathname + window.location.search);
  window.scrollTo({ top: 0, behavior: "instant" });
}

ReactDOM.createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);

runLoader();
