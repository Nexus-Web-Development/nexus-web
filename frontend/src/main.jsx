import React from "react";
import ReactDOM from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import { Analytics } from "@vercel/analytics/react";
import App from "./App.jsx";
import { fetchEarly } from "./lib/api.js";
import "./styles.css";

const isLocal =
  window.location.hostname === "localhost" ||
  window.location.hostname === "127.0.0.1";

const opening = window.location.pathname.replace(/^\/|\/$/g, "") || "home";
if (/^(home|about|team|events|projects|contact)$/.test(opening))
  fetchEarly(opening);

ReactDOM.createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <BrowserRouter>
      <App />
    </BrowserRouter>
    {!isLocal && <Analytics />}
  </React.StrictMode>,
);
