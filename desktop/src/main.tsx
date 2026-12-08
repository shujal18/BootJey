import React from "react";
import ReactDOM from "react-dom/client";
import App from "./App";
import "./index.css";
import { ThemeProvider } from "./lib/theme";
import { DesktopProvider } from "./state/DesktopContext";

ReactDOM.createRoot(document.getElementById("root") as HTMLElement).render(
  <React.StrictMode>
    <ThemeProvider>
      <DesktopProvider>
        <App />
      </DesktopProvider>
    </ThemeProvider>
  </React.StrictMode>,
);
