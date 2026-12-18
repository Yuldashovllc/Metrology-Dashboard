import { lazy } from "react";
import type { UslubVarianti } from "@/uslublar/turi";

// "Zich": ixcham, ma'lumotga boy ko'rinish. Ekranga ko'proq qator sig'adi,
// kirish sahifasida login shakli darhol ko'rinadi.
const zich: UslubVarianti = {
  nom: "zich",
  label: "Zich (ixcham)",
  rejim: "yorug",
  standart: true,
  tartib: 40,
  Kirish: lazy(() => import("./kirish")),
};

export default zich;
