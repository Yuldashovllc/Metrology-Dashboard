import { lazy } from "react";
import type { UslubVarianti } from "@/uslublar/turi";

// "Shisha": yumshoq rangli gradient fon ustida shaffof "shisha" panellar, binafsha-ko'k urg'u.
const shisha: UslubVarianti = {
  nom: "shisha",
  label: "Shisha (gradient)",
  rejim: "yorug",
  standart: true,
  tartib: 20,
  Kirish: lazy(() => import("./kirish")),
};

export default shisha;
