import { Activity, ArrowRight, Check } from "lucide-react";
import { LoginForm } from "@/pages/login";
import {
  IMKONIYATLAR,
  Paydo,
  QADAMLAR,
  SanaluvchiSon,
  kirishgaOt,
  useKorindi,
  useOchiqKorsatkichlar,
} from "@/lib/kirish-umumiy";

// "Toza" varianti uchun kirish sahifasi: oq fon, ingichka chiziqlar, ko'p bo'sh joy.
// Bezak sifatida o'ng tomonda strelkali manometr chizilgan (oddiy SVG, rasm fayl emas).

// Manometr shkalasi: 240 gradusli yoy, 0 dan 10 gacha. Strelka ekranga kirganda 6.4 ga buriladi.
function Manometr() {
  const { ref, korindi } = useKorindi<HTMLDivElement>();
  const cx = 120;
  const cy = 120;
  const r = 92;
  const boshBurchak = 150; // gradus, chap pastdan
  const yoy = 240;
  const nuqta = (burchak: number, radius: number) => {
    const rad = (burchak * Math.PI) / 180;
    return [cx + radius * Math.cos(rad), cy + radius * Math.sin(rad)];
  };
  const belgilar = Array.from({ length: 51 }, (_, i) => {
    const b = boshBurchak + (yoy * i) / 50;
    const katta = i % 5 === 0;
    const [x1, y1] = nuqta(b, r);
    const [x2, y2] = nuqta(b, r - (katta ? 12 : 6));
    return { x1, y1, x2, y2, katta, i, b };
  });
  const [ax, ay] = nuqta(boshBurchak, r + 6);
  const [bx, by] = nuqta(boshBurchak + yoy, r + 6);
  // Ish diapazoni (yashil) va chegaraviy (qizil) qismlar.
  const [gx1, gy1] = nuqta(boshBurchak + yoy * 0.2, r + 6);
  const [gx2, gy2] = nuqta(boshBurchak + yoy * 0.8, r + 6);
  const strelka = korindi ? boshBurchak + yoy * 0.64 : boshBurchak;

  return (
    <div ref={ref} className="relative">
      <svg viewBox="0 0 240 200" className="w-full" role="img" aria-label="Manometr shkalasi (bezak)">
        <path
          d={`M ${ax} ${ay} A ${r + 6} ${r + 6} 0 1 1 ${bx} ${by}`}
          fill="none"
          stroke="#e3e6eb"
          strokeWidth="4"
          strokeLinecap="round"
        />
        <path
          d={`M ${gx1} ${gy1} A ${r + 6} ${r + 6} 0 0 1 ${gx2} ${gy2}`}
          fill="none"
          stroke="#16a34a"
          strokeWidth="4"
          strokeLinecap="round"
        />
        <path
          d={`M ${gx2} ${gy2} A ${r + 6} ${r + 6} 0 0 1 ${bx} ${by}`}
          fill="none"
          stroke="#b42318"
          strokeWidth="4"
          strokeLinecap="round"
        />
        {belgilar.map((t) => (
          <line
            key={t.i}
            x1={t.x1}
            y1={t.y1}
            x2={t.x2}
            y2={t.y2}
            stroke={t.katta ? "#111827" : "#9ca3af"}
            strokeWidth={t.katta ? 1.6 : 1}
          />
        ))}
        {belgilar
          .filter((t) => t.katta)
          .map((t) => {
            const [x, y] = nuqta(t.b, r - 24);
            return (
              <text
                key={`n${t.i}`}
                x={x}
                y={y + 4}
                textAnchor="middle"
                fontSize="11"
                fill="#4b5563"
                fontFamily="Segoe UI, system-ui, sans-serif"
              >
                {t.i / 5}
              </text>
            );
          })}
        <g
          style={{
            transform: `rotate(${strelka}deg)`,
            transformOrigin: `${cx}px ${cy}px`,
            transition: "transform 1.6s cubic-bezier(.2,.8,.2,1)",
          }}
          className="motion-reduce:transition-none"
        >
          <line x1={cx - 14} y1={cy} x2={cx + r - 18} y2={cy} stroke="#1f4fd1" strokeWidth="2.5" strokeLinecap="round" />
        </g>
        <circle cx={cx} cy={cy} r="7" fill="#111827" />
        <circle cx={cx} cy={cy} r="2.5" fill="#ffffff" />
        <text x={cx} y={cy + 44} textAnchor="middle" fontSize="12" fill="#111827" fontWeight="600" fontFamily="Segoe UI, system-ui, sans-serif">
          MPa
        </text>
        <text x={cx} y={cy + 62} textAnchor="middle" fontSize="10" fill="#4b5563" fontFamily="Segoe UI, system-ui, sans-serif">
          aniqlik sinfi 1,5
        </text>
      </svg>
    </div>
  );
}

function HolatKartasi() {
  const { xato, qatorlar } = useOchiqKorsatkichlar();
  return (
    <div className="rounded-xl border border-[#e3e6eb] bg-white p-6 shadow-[0_1px_2px_rgba(16,24,40,0.04),0_12px_32px_-12px_rgba(16,24,40,0.12)]">
      <div className="flex items-center justify-between">
        <span className="text-sm font-semibold text-[#111827]">Bo'lim holati</span>
        <span className="inline-flex items-center gap-1.5 rounded-full bg-[#dcf5e5] px-2.5 py-0.5 text-xs font-medium text-[#166534]">
          <span className="h-1.5 w-1.5 rounded-full bg-[#16a34a]" />
          Tizim ishlamoqda
        </span>
      </div>
      <div className="mx-auto mt-2 max-w-[300px]">
        <Manometr />
      </div>
      {!xato && (
        <dl className="mt-2 grid grid-cols-2 divide-x divide-[#e3e6eb] border-t border-[#e3e6eb] pt-4">
          {qatorlar.slice(0, 2).map((q) => (
            <div key={q.nomi} className="px-3 first:pl-0">
              <dd className="text-2xl font-semibold tabular-nums text-[#111827]">
                {q.qiymat === undefined ? "..." : <SanaluvchiSon qiymat={q.qiymat} />}
              </dd>
              <dt className="mt-0.5 text-xs leading-snug text-[#4b5563]">{q.nomi}</dt>
            </div>
          ))}
        </dl>
      )}
    </div>
  );
}

function Raqamlar() {
  const { xato, qatorlar } = useOchiqKorsatkichlar();
  if (xato) return null;
  return (
    <section aria-label="Bo'lim raqamlarda" className="border-y border-[#e3e6eb] bg-white">
      <div className="mx-auto grid max-w-6xl grid-cols-2 sm:grid-cols-3 lg:grid-cols-6">
        {qatorlar.map((q, i) => (
          <Paydo
            key={q.nomi}
            kechikish={i * 60}
            className="border-[#e3e6eb] px-4 py-7 [&:not(:last-child)]:border-r"
          >
            <div className="text-3xl font-semibold tracking-tight tabular-nums text-[#111827]">
              {q.qiymat === undefined ? <span className="text-[#9ca3af]">...</span> : <SanaluvchiSon qiymat={q.qiymat} />}
            </div>
            <div className="mt-1.5 text-xs leading-snug text-[#4b5563] sm:text-sm">{q.nomi}</div>
          </Paydo>
        ))}
      </div>
    </section>
  );
}

export default function TozaKirish() {
  return (
    <div className="min-h-screen bg-[#f6f7f9] font-sans text-[#111827] antialiased selection:bg-[#c9d6f8]">
      <header className="sticky top-0 z-30 border-b border-[#e3e6eb] bg-white/90 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4">
          <a href="#bosh" className="flex items-center gap-2.5 font-semibold">
            <span className="flex h-8 w-8 items-center justify-center rounded-md bg-[#1f4fd1] text-white">
              <Activity className="h-4 w-4" />
            </span>
            <span>Metrologiya bo'limi</span>
          </a>
          <nav className="hidden items-center gap-8 text-sm text-[#4b5563] md:flex">
            <a href="#imkoniyatlar" className="hover:text-[#111827]">Imkoniyatlar</a>
            <a href="#qanday" className="hover:text-[#111827]">Qanday ishlaydi</a>
          </nav>
          <button
            type="button"
            onClick={kirishgaOt}
            className="rounded-md border border-[#d5dae1] bg-white px-4 py-2 text-sm font-medium text-[#111827] hover:bg-[#f3f4f6] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1f4fd1]"
          >
            Tizimga kirish
          </button>
        </div>
      </header>

      <section id="bosh" className="mx-auto grid max-w-6xl items-center gap-12 px-4 py-16 lg:grid-cols-[1.15fr_1fr] lg:py-24">
        <div>
          <Paydo>
            <p className="text-sm font-semibold uppercase tracking-wider text-[#1f4fd1]">
              Korxonaning metrologiya xizmati
            </p>
          </Paydo>
          <Paydo kechikish={80}>
            <h1 className="mt-4 text-4xl font-semibold leading-[1.1] tracking-tight sm:text-5xl lg:text-[3.4rem]">
              O'lchash vositalari hisobi bir joyda va tartibda.
            </h1>
          </Paydo>
          <Paydo kechikish={160}>
            <p className="mt-6 max-w-xl text-lg leading-relaxed text-[#4b5563]">
              Reestr, qiyoslash (поверка) va kalibrlash muddatlari, etalonlar, me'yoriy hujjatlar va bilim
              bazasi. Har bir vositaning tarixi bitta kartada.
            </p>
          </Paydo>
          <Paydo kechikish={240}>
            <div className="mt-8 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={kirishgaOt}
                className="inline-flex items-center gap-2 rounded-md bg-[#1f4fd1] px-5 py-3 text-sm font-semibold text-white hover:bg-[#1a43b3] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1f4fd1] focus-visible:ring-offset-2"
              >
                Tizimga kirish
                <ArrowRight className="h-4 w-4" />
              </button>
              <a href="#imkoniyatlar" className="px-3 py-3 text-sm font-medium text-[#1f4fd1] hover:underline">
                Imkoniyatlar bilan tanishish
              </a>
            </div>
          </Paydo>
          <Paydo kechikish={320}>
            <ul className="mt-10 grid gap-3 text-sm text-[#374151] sm:grid-cols-3">
              {["Muddatlar nazorati", "Etalonlar tarixi", "Me'yoriy hujjatlar"].map((m) => (
                <li key={m} className="flex items-center gap-2">
                  <Check className="h-4 w-4 text-[#16a34a]" />
                  {m}
                </li>
              ))}
            </ul>
          </Paydo>
        </div>
        <Paydo kechikish={150}>
          <HolatKartasi />
        </Paydo>
      </section>

      <Raqamlar />

      <section id="imkoniyatlar" className="mx-auto max-w-6xl scroll-mt-20 px-4 py-20 sm:py-28">
        <Paydo>
          <h2 className="max-w-2xl text-3xl font-semibold tracking-tight sm:text-4xl">
            Bo'lim ishi uchun kerakli hamma narsa
          </h2>
          <p className="mt-3 max-w-2xl text-[#4b5563]">
            Har bir bo'lim bir xil tartibda ishlaydi: ma'lumot bir marta kiritiladi va hamma joyda ishlatiladi.
          </p>
        </Paydo>
        <div className="mt-12 grid gap-px overflow-hidden rounded-xl border border-[#e3e6eb] bg-[#e3e6eb] sm:grid-cols-2 lg:grid-cols-3">
          {IMKONIYATLAR.map((m, i) => (
            <Paydo key={m.nomi} kechikish={(i % 3) * 80} className="h-full">
              <div className="group h-full bg-white p-7 transition-colors hover:bg-[#f8f9fb]">
                <div className="flex items-center justify-between">
                  <m.icon className="h-5 w-5 text-[#1f4fd1]" />
                  <span className="font-mono text-xs text-[#6b7280]">{String(i + 1).padStart(2, "0")}</span>
                </div>
                <h3 className="mt-5 text-base font-semibold">{m.nomi}</h3>
                <p className="mt-2 text-sm leading-relaxed text-[#4b5563]">{m.matn}</p>
              </div>
            </Paydo>
          ))}
        </div>
      </section>

      <section id="qanday" className="scroll-mt-20 border-t border-[#e3e6eb] bg-white py-20 sm:py-28">
        <div className="mx-auto max-w-6xl px-4">
          <Paydo>
            <h2 className="text-3xl font-semibold tracking-tight sm:text-4xl">Uch qadam, bitta tarix</h2>
          </Paydo>
          <ol className="relative mt-12 grid gap-10 md:grid-cols-3">
            <span aria-hidden="true" className="absolute left-0 right-0 top-5 hidden h-px bg-[#e3e6eb] md:block" />
            {QADAMLAR.map((q, i) => (
              <li key={q.nomi} className="relative">
                <Paydo kechikish={i * 100}>
                  <span className="relative flex h-10 w-10 items-center justify-center rounded-full border border-[#c9d6f8] bg-[#eef2fd] text-sm font-semibold text-[#1a3fae]">
                    {i + 1}
                  </span>
                  <h3 className="mt-5 flex items-center gap-2 text-lg font-semibold">
                    <q.icon className="h-4 w-4 text-[#6b7280]" />
                    {q.nomi}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-[#4b5563]">{q.matn}</p>
                </Paydo>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section id="kirish" className="border-t border-[#e3e6eb] py-20 sm:py-28">
        <div className="mx-auto grid max-w-6xl items-center gap-12 px-4 lg:grid-cols-2">
          <Paydo>
            <h2 className="text-3xl font-semibold tracking-tight sm:text-4xl">Tizimga kirish</h2>
            <p className="mt-4 max-w-md leading-relaxed text-[#4b5563]">
              Login va parolni bo'lim administratori beradi. Sex vakillari kirgandan keyin qiyoslash, kalibrlash
              yoki ta'mirga so'rov yubora oladi.
            </p>
          </Paydo>
          <Paydo kechikish={120} className="flex justify-center lg:justify-end">
            <LoginForm autoFocus={false} className="rounded-xl border border-[#e3e6eb] shadow-[0_12px_32px_-12px_rgba(16,24,40,0.15)]" />
          </Paydo>
        </div>
      </section>

      <footer className="border-t border-[#e3e6eb] bg-white py-8">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-2 px-4 text-xs text-[#6b7280] sm:flex-row">
          <span>Metrologiya bo'limi · ichki tizim</span>
          <span>{new Date().getFullYear()}</span>
        </div>
      </footer>
    </div>
  );
}
