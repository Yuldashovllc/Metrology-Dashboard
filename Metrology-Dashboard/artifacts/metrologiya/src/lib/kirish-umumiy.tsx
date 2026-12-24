import { useEffect, useRef, useState, type ReactNode } from "react";
import {
  BookOpen,
  Calculator,
  CalendarClock,
  ClipboardList,
  FileText,
  Gauge,
  History,
  ScanLine,
  ShieldCheck,
} from "lucide-react";
import {
  korsatkichlarniOl,
  sekinlash,
  sonniFormatla,
  type OchiqKorsatkichlar,
} from "@/lib/kirish";

// Kirish sahifalari (landing) uchun umumiy qismlar: matnlar, ko'rinishga kelish animatsiyasi,
// sanaluvchi son va ochiq ko'rsatkichlarni olish. Har bir dizayn varianti shularni ishlatadi,
// shunda matn va ma'lumot bir joyda qoladi, faqat ko'rinish farq qiladi.

export function harakatKamaytirilgan(): boolean {
  return (
    typeof window !== "undefined" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches
  );
}

// "Tizimga kirish" tugmasi: sahifadagi #kirish bo'limiga o'tadi va login maydonini tanlaydi.
export function kirishgaOt() {
  const bolim = document.getElementById("kirish");
  bolim?.scrollIntoView({
    behavior: harakatKamaytirilgan() ? "auto" : "smooth",
    block: "center",
  });
  window.setTimeout(
    () => document.getElementById("username")?.focus({ preventScroll: true }),
    450,
  );
}

// Element ekranga kirganda bir marta "true" bo'ladi.
export function useKorindi<T extends Element>() {
  const ref = useRef<T>(null);
  const [korindi, setKorindi] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (typeof IntersectionObserver === "undefined") {
      setKorindi(true);
      return;
    }
    const io = new IntersectionObserver(
      (yozuvlar) => {
        if (yozuvlar.some((y) => y.isIntersecting)) {
          setKorindi(true);
          io.disconnect();
        }
      },
      { threshold: 0.15 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);
  return { ref, korindi };
}

export function Paydo({
  children,
  kechikish = 0,
  className = "",
}: {
  children: ReactNode;
  kechikish?: number;
  className?: string;
}) {
  const { ref, korindi } = useKorindi<HTMLDivElement>();
  return (
    <div
      ref={ref}
      style={{ transitionDelay: `${kechikish}ms` }}
      className={`transition-all duration-700 ease-out motion-reduce:transition-none ${
        korindi
          ? "opacity-100 translate-y-0"
          : "opacity-0 translate-y-6 motion-reduce:opacity-100 motion-reduce:translate-y-0"
      } ${className}`}
    >
      {children}
    </div>
  );
}

export function SanaluvchiSon({ qiymat }: { qiymat: number }) {
  const { ref, korindi } = useKorindi<HTMLSpanElement>();
  const [korinadigan, setKorinadigan] = useState(0);
  useEffect(() => {
    if (!korindi) return;
    if (harakatKamaytirilgan()) {
      setKorinadigan(qiymat);
      return;
    }
    let kadr = 0;
    const boshi = performance.now();
    const davom = 1200;
    const qadam = (hozir: number) => {
      const t = (hozir - boshi) / davom;
      setKorinadigan(qiymat * sekinlash(t));
      if (t < 1) kadr = requestAnimationFrame(qadam);
    };
    kadr = requestAnimationFrame(qadam);
    return () => cancelAnimationFrame(kadr);
  }, [korindi, qiymat]);
  return <span ref={ref}>{sonniFormatla(korinadigan)}</span>;
}

export const IMKONIYATLAR = [
  {
    icon: Gauge,
    nomi: "O'lchash vositalari reestri",
    matn: "Har bir vosita zavod raqami, turi, diapazoni, sexi, holati va qiyoslash tarixi bilan. Excel orqali import va eksport, takrorlanishdan himoya.",
  },
  {
    icon: CalendarClock,
    nomi: "Qiyoslash va kalibrlash rejasi",
    matn: "12 oylik reja, muddati yaqinlashgan va o'tgan vositalar ro'yxati, elektron pochta orqali ogohlantirish.",
  },
  {
    icon: ShieldCheck,
    nomi: "Etalonlar",
    matn: "Etalonlarning qiyoslash tarixi va yaroqliligi. Har bir qiyoslashda qaysi etalon ishlatilgani yozib qo'yiladi.",
  },
  {
    icon: FileText,
    nomi: "Me'yoriy hujjatlar",
    matn: "Qonunlar, Vazirlar Mahkamasi qarorlari va standartlar: raqami, holati va rasmiy manbaga havola bilan.",
  },
  {
    icon: BookOpen,
    nomi: "Bilim bazasi",
    matn: "Metrologiya bo'yicha maqolalar va uch tildagi atamalar lug'ati: o'zbekcha, ruscha va inglizcha.",
  },
  {
    icon: Calculator,
    nomi: "Hisoblagichlar",
    matn: "Pt100 va 100П qarshilik termometrlari, 4-20 mA tok signali, birliklarni o'girish va o'lchash noaniqligini baholash.",
  },
];

export const QADAMLAR = [
  {
    icon: ClipboardList,
    nomi: "Vosita ro'yxatga olinadi",
    matn: "Qo'lda yoki Excel fayl orqali. Har bir vositaga QR yorliq chop etiladi.",
  },
  {
    icon: ScanLine,
    nomi: "Tizim muddatni kuzatadi",
    matn: "Qiyoslash muddati yaqinlashganda vosita rejaga tushadi va ogohlantirish yuboriladi.",
  },
  {
    icon: History,
    nomi: "Natija tarixga yoziladi",
    matn: "Qiyoslash sanasi, natijasi va ishlatilgan etalon vositaning kartasida saqlanadi.",
  },
];

export interface KorsatkichQatori {
  qiymat: number | undefined;
  nomi: string;
}

// Ochiq (kirishsiz) ko'rsatkichlar: faqat sanoqlar. Xato bo'lsa blok ko'rsatilmaydi.
export function useOchiqKorsatkichlar(): { xato: boolean; qatorlar: KorsatkichQatori[] } {
  const [k, setK] = useState<OchiqKorsatkichlar | null>(null);
  const [xato, setXato] = useState(false);

  useEffect(() => {
    const ac = new AbortController();
    korsatkichlarniOl(ac.signal)
      .then(setK)
      .catch((e: unknown) => {
        if (!(e instanceof DOMException && e.name === "AbortError"))
          setXato(true);
      });
    return () => ac.abort();
  }, []);

  const qatorlar: KorsatkichQatori[] = [
    { qiymat: k?.asboblar, nomi: "o'lchash vositasi ro'yxatda" },
    {
      qiymat: k?.yaqinQiyoslov,
      nomi: `tasi ${k?.yaqinKunlar ?? 30} kun ichida qiyoslanadi`,
    },
    { qiymat: k?.etalonlar, nomi: "etalon" },
    { qiymat: k?.sexlar, nomi: "sex va bo'lim" },
    { qiymat: k?.hujjatlar, nomi: "me'yoriy hujjat" },
    { qiymat: k?.maqolalar, nomi: "bilim bazasi maqolasi" },
  ];
  return { xato, qatorlar };
}
