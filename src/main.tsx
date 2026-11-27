import React from "react";
import ReactDOM from "react-dom/client";
import App from "./App";
import "./styles.css";
ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
);
if (import.meta.env.PROD && "serviceWorker" in navigator)
  window.addEventListener("load", () => {
    navigator.serviceWorker
      .register("/sw.js", { updateViaCache: "none" })
      .then((reg) => {
        // A previous visit may have left an already-installed worker waiting.
        if (reg.waiting && navigator.serviceWorker.controller)
          window.dispatchEvent(new Event("app-update"));
        reg.addEventListener("updatefound", () => {
          const worker = reg.installing;
          worker?.addEventListener("statechange", () => {
            if (
              worker.state === "installed" &&
              navigator.serviceWorker.controller
            )
              window.dispatchEvent(new Event("app-update"));
          });
        });
        // Safari can restore an installed app from the back/forward cache.
        // Recheck on that restoration without replacing a user's active form.
        window.addEventListener("pageshow", (event) => {
          if (event.persisted && navigator.onLine)
            void reg.update().catch(() => {});
        });
      })
      .catch(() => {});
  });
