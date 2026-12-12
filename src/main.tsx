import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { App } from "./App";
import { garantirSessao } from "./base/api";
import "./estilo.css";

garantirSessao();
createRoot(document.getElementById("raiz")!).render(<StrictMode><App /></StrictMode>);
