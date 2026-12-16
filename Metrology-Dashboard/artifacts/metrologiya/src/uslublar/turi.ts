import type { ComponentType } from "react";

// Dizayn varianti (uslub). Har bir variant src/uslublar/<nom>/ papkasida turadi:
//   index.tsx  — shu turdagi obyektni default eksport qiladi
//   uslub.css  — ranglar (--c-*, --surface, shadcn o'zgaruvchilari) va ko'rinish qoidalari
//   kirish.tsx — kirmagan foydalanuvchi ko'radigan bosh sahifa (landing)
// Papka qo'shilsa, variant "Uslub" menyusida o'zi paydo bo'ladi (lib/uslublar.ts).
// Shuning uchun bir nechta variantni birlashtirish (merge) mumkin, ular bir-biriga xalal bermaydi.
export interface UslubVarianti {
  // localStorage va <html data-theme="..."> qiymati. Lotin harflari, bo'shliqsiz.
  nom: string;
  // "Uslub" menyusidagi nomi.
  label: string;
  // Variant faqat bitta rejimda ishlaydi: yorug' yoki qorong'i (tugma yashiriladi).
  rejim: "yorug" | "qorongi";
  // true bo'lsa, birlashtirilgandan keyin har bir brauzerda bir marta shu uslubga o'tiladi.
  standart?: boolean;
  // Menyudagi tartib (kichigi yuqorida).
  tartib?: number;
  // Kirish sahifasi. React.lazy bilan beriladi, shunda faqat kerak bo'lganda yuklanadi.
  Kirish: ComponentType;
}
