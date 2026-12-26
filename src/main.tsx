import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "./styles/globals.css";
import { App } from "./App";

const rootEl = document.getElementById("root");
if (rootEl) {
  createRoot(rootEl).render(
    <StrictMode>
      <App />
    </StrictMode>,
  );
}

// Disable right-click context menu & long-press callout for a native game feel
document.addEventListener("contextmenu", (event) => {
  event.preventDefault();
});

// Register PWA Service Worker for offline play & installability
if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("/sw.js").catch(() => {
      // ignore SW registration failure in restricted contexts
    });
  });
}
