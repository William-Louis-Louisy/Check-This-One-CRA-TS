import "./utils/configureApi";
import React from "react";
import ReactDOM from "react-dom/client";
import "../src/styles/index.css";
import App from "./App";

if (import.meta.env.PROD && "serviceWorker" in navigator) {
  const register = () => {
    void navigator.serviceWorker.register(
      `${import.meta.env.BASE_URL}service-worker.js`, {updateViaCache:"none"}
    ).catch(() => console.warn("CTO: service worker unavailable."));
  };
  if (document.readyState === "complete") register();
  else window.addEventListener("load", register, {once:true});
}

const root = ReactDOM.createRoot(
  document.getElementById("root") as HTMLElement
);
root.render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
