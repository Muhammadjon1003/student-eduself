import { createRoot } from "react-dom/client";
import App from "./App.tsx";
import "./index.css";

const resetDevServiceWorker = async () => {
  if (!import.meta.env.DEV || !("serviceWorker" in navigator)) return false;

  const registrations = await navigator.serviceWorker.getRegistrations();
  const cacheKeys = "caches" in window ? await caches.keys() : [];

  await Promise.all([
    ...registrations.map((registration) => registration.unregister()),
    ...cacheKeys.map((key) => caches.delete(key)),
  ]);

  return registrations.length > 0 || cacheKeys.length > 0 || Boolean(navigator.serviceWorker.controller);
};

resetDevServiceWorker()
  .then((needsReload) => {
    if (needsReload) {
      window.location.reload();
      return;
    }

    createRoot(document.getElementById("root")!).render(<App />);
  })
  .catch(() => {
    createRoot(document.getElementById("root")!).render(<App />);
  });

if (import.meta.env.PROD && "serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("/sw.js").catch(() => {});
  });
}
