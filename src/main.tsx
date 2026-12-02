import React from "react";
import ReactDOM from "react-dom/client";
import { App } from "./components/App";
import { installDevtools } from "./lib/devtools";
import "./styles/globals.css";

installDevtools();

const rootEl = document.getElementById("root");
if (!rootEl) throw new Error("Root element not found");

ReactDOM.createRoot(rootEl).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
);
