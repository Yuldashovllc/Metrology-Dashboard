import { lazy } from "react";
import type { UslubVarianti } from "@/uslublar/turi";

// "Toza": oq fon, ingichka chiziqlar, to'q ko'k urg'u. Idoraviy, sokin ko'rinish.
const toza: UslubVarianti = {
  nom: "toza",
  label: "Toza (yorug')",
  rejim: "yorug",
  standart: true,
  tartib: 10,
  Kirish: lazy(() => import("./kirish")),
};

export default toza;
