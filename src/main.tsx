import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import Licencias from "./Licencias";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <Licencias />
  </StrictMode>,
);
