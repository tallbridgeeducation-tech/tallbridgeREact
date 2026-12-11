import React from "react";
import ReactDOM from "react-dom/client";
import "./styles/index.css";
import App from "./app/App";
import { BrowserRouter } from "react-router";
import { LanguageProvider } from "./app/i18n/LanguageProvider";

ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <BrowserRouter><LanguageProvider><App /></LanguageProvider></BrowserRouter>
  </React.StrictMode>
);
