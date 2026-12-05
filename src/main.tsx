import React from "react";
import ReactDOM from "react-dom/client";
import { App } from "./components/App";
import { initializeTheme } from "./hooks/useTheme";
import { installDevtools } from "./lib/devtools";
import "./styles/globals.css";

initializeTheme();
installDevtools();

const rootEl = document.getElementById("root");
if (!rootEl) throw new Error("Root element not found");

ReactDOM.createRoot(rootEl).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
);
