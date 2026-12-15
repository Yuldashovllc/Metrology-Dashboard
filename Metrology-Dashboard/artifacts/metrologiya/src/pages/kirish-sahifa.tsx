import { useEffect, useRef, useState, type ReactNode } from "react";
import {
  Activity,
  ArrowRight,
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
import { useTheme } from "@/lib/theme";
import { LoginForm } from "@/pages/login";
import {
  korsatkichlarniOl,
  sekinlash,
  sonniFormatla,
  type OchiqKorsatkichlar,
} from "@/lib/kirish";

// Kirmagan foydalanuvchi ko'radigan bosh sahifa (landing).
// Hamma narsa shu faylda: fon animatsiyasi oddiy <canvas>, ko'rinishga kelish esa
// IntersectionObserver bilan. Yangi kutubxona qo'shilmagan.

function harakatKamaytirilgan(): boolean {
  return (
    typeof window !== "undefined" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches
  );
}

// Fon: o'lchash to'ri (millimetrovka) va ustidan sekin oqib o'tuvchi signal chiziqlari,
// xuddi ossillograf ekranidagidek. Tab yashirin bo'lsa yoki foydalanuvchi harakatni
// kamaytirishni so'ragan bo'lsa, bitta qotgan kadr chiziladi.
function OlchovFoni() {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;

    let w = 0;
    let h = 0;
    let kadr = 0;
    const qotgan = harakatKamaytirilgan();

    function olcham() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = canvas!.clientWidth;
      h = canvas!.clientHeight;
      canvas!.width = Math.round(w * dpr);
      canvas!.height = Math.round(h * dpr);
      ctx!.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    const chiziqlar = [
      {
        rang: "56, 189, 248",
        amp: 0.06,
        toq: 1.6,
        tezlik: 0.35,
        y: 0.62,
        faza: 0,
      },
      {
        rang: "45, 212, 191",
        amp: 0.04,
        toq: 2.4,
        tezlik: -0.22,
        y: 0.7,
        faza: 1.7,
      },
      {
        rang: "129, 140, 248",
        amp: 0.08,
        toq: 1.1,
        tezlik: 0.15,
        y: 0.78,
        faza: 3.1,
      },
    ];

    function chiz(t: number) {
      ctx!.clearRect(0, 0, w, h);

      // Mayda va yirik katakchalar.
      const kichik = 24;
      ctx!.lineWidth = 1;
      ctx!.strokeStyle = "rgba(148, 163, 184, 0.05)";
      ctx!.beginPath();
      for (let x = 0; x <= w; x += kichik) {
        ctx!.moveTo(x + 0.5, 0);
        ctx!.lineTo(x + 0.5, h);
      }
      for (let y = 0; y <= h; y += kichik) {
        ctx!.moveTo(0, y + 0.5);
        ctx!.lineTo(w, y + 0.5);
      }
      ctx!.stroke();
      ctx!.strokeStyle = "rgba(148, 163, 184, 0.09)";
      ctx!.beginPath();
      for (let x = 0; x <= w; x += kichik * 5) {
        ctx!.moveTo(x + 0.5, 0);
        ctx!.lineTo(x + 0.5, h);
      }
      for (let y = 0; y <= h; y += kichik * 5) {
        ctx!.moveTo(0, y + 0.5);
        ctx!.lineTo(w, y + 0.5);
      }
      ctx!.stroke();

      // Skanerlovchi vertikal chiziq (sekin chapdan o'ngga yuradi).
      const sx = ((t * 0.04) % 1) * w;
      const grad = ctx!.createLinearGradient(sx - 120, 0, sx, 0);
      grad.addColorStop(0, "rgba(56, 189, 248, 0)");
      grad.addColorStop(1, "rgba(56, 189, 248, 0.07)");
      ctx!.fillStyle = grad;
      ctx!.fillRect(sx - 120, 0, 120, h);

      // Signal chiziqlari.
      for (const c of chiziqlar) {
        ctx!.beginPath();
        for (let x = 0; x <= w; x += 4) {
          const u = x / Math.max(w, 1);
          const y =
            h * c.y +
            Math.sin(u * Math.PI * 2 * c.toq + t * c.tezlik + c.faza) *
              h *
              c.amp +
            Math.sin(u * Math.PI * 7 + t * c.tezlik * 1.7) * h * c.amp * 0.18;
          if (x === 0) ctx!.moveTo(x, y);
          else ctx!.lineTo(x, y);
        }
        ctx!.strokeStyle = `rgba(${c.rang}, 0.35)`;
        ctx!.lineWidth = 1.5;
        ctx!.shadowColor = `rgba(${c.rang}, 0.6)`;
        ctx!.shadowBlur = 8;
        ctx!.stroke();
        ctx!.shadowBlur = 0;
      }
    }

    function aylana(ms: number) {
      chiz(ms / 1000);
      kadr = requestAnimationFrame(aylana);
    }

    function boshla() {
      cancelAnimationFrame(kadr);
      if (qotgan || document.hidden) chiz(4);
      else kadr = requestAnimationFrame(aylana);
    }

    olcham();
    boshla();
    const ro = new ResizeObserver(() => {
      olcham();
      if (qotgan || document.hidden) chiz(4);
    });
    ro.observe(canvas);
    document.addEventListener("visibilitychange", boshla);
    return () => {
      cancelAnimationFrame(kadr);
      ro.disconnect();
      document.removeEventListener("visibilitychange", boshla);
    };
  }, []);

  return (
    <canvas
      ref={ref}
      aria-hidden="true"
      className="absolute inset-0 h-full w-full"
    />
  );
}

// Element ekranga kirganda bir marta "true" bo'ladi.
function useKorindi<T extends Element>() {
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

function Paydo({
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

function SanaluvchiSon({ qiymat }: { qiymat: number }) {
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

const IMKONIYATLAR = [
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
    matn: "Pt100 qarshilik termometri, 4-20 mA tok signali, birliklarni o'girish va o'lchash noaniqligini baholash.",
  },
];

const QADAMLAR = [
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

function Korsatkichlar() {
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

  if (xato) return null;

  const qatorlar: { qiymat: number | undefined; nomi: string }[] = [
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

  return (
    <section
      aria-label="Bo'lim raqamlarda"
      className="relative border-y border-white/10 bg-white/[0.02] backdrop-blur-sm"
    >
      <div className="mx-auto grid max-w-6xl grid-cols-2 gap-px px-4 sm:grid-cols-3 lg:grid-cols-6">
        {qatorlar.map((q, i) => (
          <Paydo
            key={q.nomi}
            kechikish={i * 80}
            className="px-2 py-8 text-center"
          >
            <div className="text-3xl font-semibold tracking-tight text-white sm:text-4xl tabular-nums">
              {q.qiymat === undefined ? (
                <span className="text-white/30">...</span>
              ) : (
                <SanaluvchiSon qiymat={q.qiymat} />
              )}
            </div>
            <div className="mt-2 text-xs leading-snug text-slate-400 sm:text-sm">
              {q.nomi}
            </div>
          </Paydo>
        ))}
      </div>
    </section>
  );
}

export default function KirishSahifasi() {
  const { theme } = useTheme();

  function kirishgaOt() {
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

  return (
    <div className="min-h-screen bg-[#060b16] text-slate-200 antialiased selection:bg-sky-400/30">
      {/* Yuqori panel */}
      <header className="fixed inset-x-0 top-0 z-30 border-b border-white/5 bg-[#060b16]/70 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4">
          <a
            href="#bosh"
            className="flex items-center gap-2 font-semibold text-white"
          >
            {theme === "korxona" ? (
              <span className="rounded-md bg-white p-1">
                <img
                  src={`${import.meta.env.BASE_URL}logo-korxona.png`}
                  alt="Korxona logotipi"
                  className="h-6 w-auto"
                />
              </span>
            ) : (
              <Activity className="h-5 w-5 text-sky-400" />
            )}
            <span>Metrologiya bo'limi</span>
          </a>
          <nav className="hidden items-center gap-8 text-sm text-slate-400 md:flex">
            <a
              href="#imkoniyatlar"
              className="transition-colors hover:text-white"
            >
              Imkoniyatlar
            </a>
            <a href="#qanday" className="transition-colors hover:text-white">
              Qanday ishlaydi
            </a>
          </nav>
          <button
            type="button"
            onClick={kirishgaOt}
            className="rounded-full bg-white px-4 py-2 text-sm font-medium text-slate-900 transition hover:bg-sky-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-400"
          >
            Tizimga kirish
          </button>
        </div>
      </header>

      {/* Bosh qism */}
      <section
        id="bosh"
        className="relative flex min-h-[92vh] items-center overflow-hidden pt-16"
      >
        <OlchovFoni />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top,rgba(56,189,248,0.18),transparent_55%),radial-gradient(ellipse_at_bottom_right,rgba(99,102,241,0.15),transparent_50%)]"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 h-40 bg-gradient-to-b from-transparent to-[#060b16]"
        />
        <div className="relative mx-auto w-full max-w-6xl px-4">
          <Paydo>
            <p className="mb-5 inline-flex items-center gap-2 rounded-full border border-sky-400/20 bg-sky-400/10 px-3 py-1 text-xs font-medium text-sky-300">
              <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-sky-400 motion-reduce:animate-none" />
              Bo'limning ichki tizimi
            </p>
          </Paydo>
          <Paydo kechikish={100}>
            <h1 className="max-w-4xl text-4xl font-semibold leading-[1.05] tracking-tight text-white sm:text-6xl lg:text-7xl">
              O'lchovlar aniq.
              <br />
              <span className="bg-gradient-to-r from-sky-300 via-cyan-200 to-indigo-300 bg-clip-text text-transparent">
                Muddatlar nazoratda.
              </span>
            </h1>
          </Paydo>
          <Paydo kechikish={200}>
            <p className="mt-6 max-w-2xl text-base leading-relaxed text-slate-400 sm:text-lg">
              O'lchash vositalari reestri, qiyoslash (поверка) va kalibrlash
              muddatlari, etalonlar, me'yoriy hujjatlar va bilim bazasi bitta
              joyda.
            </p>
          </Paydo>
          <Paydo kechikish={300}>
            <div className="mt-10 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={kirishgaOt}
                className="group inline-flex items-center gap-2 rounded-full bg-sky-400 px-6 py-3 text-sm font-semibold text-slate-950 shadow-[0_0_40px_-8px_rgba(56,189,248,0.7)] transition hover:bg-sky-300 focus:outline-none focus-visible:ring-2 focus-visible:ring-white"
              >
                Tizimga kirish
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
              </button>
              <a
                href="#imkoniyatlar"
                className="rounded-full border border-white/15 px-6 py-3 text-sm font-medium text-slate-200 transition hover:border-white/30 hover:bg-white/5"
              >
                Imkoniyatlar bilan tanishish
              </a>
            </div>
          </Paydo>
        </div>
      </section>

      <Korsatkichlar />

      {/* Imkoniyatlar */}
      <section
        id="imkoniyatlar"
        className="mx-auto max-w-6xl scroll-mt-20 px-4 py-24 sm:py-32"
      >
        <Paydo>
          <p className="text-sm font-medium uppercase tracking-widest text-sky-400">
            Imkoniyatlar
          </p>
          <h2 className="mt-3 max-w-2xl text-3xl font-semibold tracking-tight text-white sm:text-5xl">
            Bo'lim ishi uchun kerakli hamma narsa
          </h2>
        </Paydo>
        <div className="mt-14 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {IMKONIYATLAR.map((m, i) => (
            <Paydo key={m.nomi} kechikish={(i % 3) * 100}>
              <div className="group h-full rounded-2xl border border-white/10 bg-gradient-to-b from-white/[0.05] to-transparent p-6 transition hover:border-sky-400/30 hover:from-sky-400/[0.07]">
                <div className="inline-flex h-11 w-11 items-center justify-center rounded-xl border border-white/10 bg-white/5 text-sky-300 transition group-hover:text-sky-200">
                  <m.icon className="h-5 w-5" />
                </div>
                <h3 className="mt-5 text-lg font-semibold text-white">
                  {m.nomi}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-400">
                  {m.matn}
                </p>
              </div>
            </Paydo>
          ))}
        </div>
      </section>

      {/* Qanday ishlaydi */}
      <section
        id="qanday"
        className="relative scroll-mt-20 border-t border-white/5 py-24 sm:py-32"
      >
        <div className="mx-auto max-w-6xl px-4">
          <Paydo>
            <p className="text-sm font-medium uppercase tracking-widest text-sky-400">
              Qanday ishlaydi
            </p>
            <h2 className="mt-3 max-w-2xl text-3xl font-semibold tracking-tight text-white sm:text-5xl">
              Uch qadam, bitta tarix
            </h2>
          </Paydo>
          <ol className="mt-14 grid gap-8 md:grid-cols-3">
            {QADAMLAR.map((q, i) => (
              <li key={q.nomi}>
                <Paydo kechikish={i * 120}>
                  <div className="flex items-center gap-4">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-sky-400/30 bg-sky-400/10 text-sm font-semibold text-sky-300">
                      {i + 1}
                    </span>
                    <span className="h-px flex-1 bg-gradient-to-r from-sky-400/30 to-transparent" />
                    <q.icon className="h-5 w-5 text-slate-500" />
                  </div>
                  <h3 className="mt-6 text-xl font-semibold text-white">
                    {q.nomi}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-slate-400">
                    {q.matn}
                  </p>
                </Paydo>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* Kirish */}
      <section
        id="kirish"
        className="relative overflow-hidden border-t border-white/5 py-24 sm:py-32"
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_center,rgba(56,189,248,0.12),transparent_60%)]"
        />
        <div className="relative mx-auto grid max-w-6xl items-center gap-12 px-4 lg:grid-cols-2">
          <Paydo>
            <h2 className="text-3xl font-semibold tracking-tight text-white sm:text-5xl">
              Tizimga kirish
            </h2>
            <p className="mt-4 max-w-md text-base leading-relaxed text-slate-400">
              Login va parolni bo'lim administratori beradi. Sex vakillari
              kirgandan keyin qiyoslash, kalibrlash yoki ta'mirga so'rov yubora
              oladi.
            </p>
          </Paydo>
          <Paydo kechikish={150} className="flex justify-center lg:justify-end">
            <LoginForm autoFocus={false} className="ring-1 ring-white/10" />
          </Paydo>
        </div>
      </section>

      <footer className="border-t border-white/5 py-8">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-2 px-4 text-xs text-slate-500 sm:flex-row">
          <span>Metrologiya bo'limi · ichki tizim</span>
          <span>{new Date().getFullYear()}</span>
        </div>
      </footer>
    </div>
  );
}
