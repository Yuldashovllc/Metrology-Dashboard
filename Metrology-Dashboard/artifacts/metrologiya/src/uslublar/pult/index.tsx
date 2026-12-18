import { lazy } from "react";
import type { UslubVarianti } from "@/uslublar/turi";

// "Pult": boshqaruv xonasi (SCADA/HMI) ko'rinishi. To'q grafit fon, to'g'ri burchaklar,
// raqamlar monoshriftda. Rang faqat holatni bildiradi (ISA-101 tamoyili).
const pult: UslubVarianti = {
  nom: "pult",
  label: "Pult (boshqaruv xonasi)",
  rejim: "qorongi",
  standart: true,
  tartib: 30,
  Kirish: lazy(() => import("./kirish")),
};

export default pult;
