import { ArrowRight, Gauge } from "lucide-react";
import { LoginForm } from "@/pages/login";
import {
  IMKONIYATLAR,
  Paydo,
  QADAMLAR,
  SanaluvchiSon,
  kirishgaOt,
  useOchiqKorsatkichlar,
} from "@/lib/kirish-umumiy";

// "Pult" varianti uchun kirish sahifasi: boshqaruv xonasi ekrani (HMI) uslubida.
// Kulrang panellar, kichik bosh harfli yorliqlar, monoshrift raqamlar.
// Rang faqat holatni bildiradi: yashil "soz", sariq "diqqat".

const MONO = "font-['Cascadia_Mono',Consolas,'Liberation_Mono',ui-monospace,monospace]";

function Yorliq({ children }: { children: React.ReactNode }) {
  return <span className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#a0a8b3]">{children}</span>;
}

// Bezak: signal trendi (haqiqiy o'lchov emas). Chiziq doimiy siljiydi, harakat
// kamaytirilgan rejimda to'xtaydi.
function Trend() {
  const nuqtalar = Array.from({ length: 49 }, (_, i) => {
    const x = i * 10;
    const y = 70 - 18 * Math.sin(i / 4) - 8 * Math.sin(i / 1.7) - (i > 30 ? (i - 30) * 0.6 : 0);
    return `${x},${y.toFixed(1)}`;
  }).join(" ");
  return (
    <svg viewBox="0 0 480 130" className="h-full w-full" role="img" aria-label="Signal trendi (bezak)">
      {[20, 50, 80, 110].map((y) => (
        <line key={y} x1="0" x2="480" y1={y} y2={y} stroke="#262a30" strokeWidth="1" />
      ))}
      {Array.from({ length: 13 }, (_, i) => (
        <line key={i} x1={i * 40} x2={i * 40} y1="0" y2="130" stroke="#22262c" strokeWidth="1" />
      ))}
      <line x1="0" x2="480" y1="28" y2="28" stroke="#f2b84b" strokeWidth="1" strokeDasharray="3 3" />
      <text x="474" y="24" textAnchor="end" fontSize="9" fill="#f2b84b" fontFamily="Consolas, monospace">
        YUQORI CHEGARA
      </text>
      <polyline points={nuqtalar} fill="none" stroke="#6fb3dc" strokeWidth="1.6" className="pult-signal" />
    </svg>
  );
}

function TegPaneli() {
  const { xato, qatorlar } = useOchiqKorsatkichlar();
  return (
    <div className="border border-[#343a42] bg-[#1c1f24]">
      <div className="flex items-center justify-between border-b border-[#343a42] bg-[#23272d] px-4 py-2">
        <Yorliq>Bo'lim holati · umumiy</Yorliq>
        <span className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.12em] text-[#5fd38a]">
          <span className="pult-chiroq h-2 w-2 bg-[#5fd38a]" aria-hidden="true" />
          Aloqa bor
        </span>
      </div>
      <div className="h-36 border-b border-[#343a42] bg-[#15171b] px-2 py-2">
        <Trend />
      </div>
      {xato ? (
        <p className="px-4 py-6 text-sm text-[#a0a8b3]">Ko'rsatkichlarni hozir olib bo'lmadi. Tizimga kirib ko'ring.</p>
      ) : (
        <dl className="grid grid-cols-2 gap-px bg-[#343a42] sm:grid-cols-3">
          {qatorlar.map((q, i) => (
            <div key={q.nomi} className="bg-[#1c1f24] px-4 py-3">
              <dt className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.12em] text-[#8a939e]">
                <span className={MONO}>T-{String(i + 1).padStart(2, "0")}</span>
              </dt>
              <dd className={`mt-1 text-2xl font-medium tabular-nums text-[#e4e7eb] ${MONO}`}>
                {q.qiymat === undefined ? <span className="text-[#8a939e]">---</span> : <SanaluvchiSon qiymat={q.qiymat} />}
              </dd>
              <dd className="mt-0.5 text-xs leading-snug text-[#a0a8b3]">{q.nomi}</dd>
            </div>
          ))}
        </dl>
      )}
    </div>
  );
}

export default function PultKirish() {
  return (
    <div className="min-h-screen bg-[#14161a] font-sans text-[#e4e7eb] antialiased selection:bg-[#6fb3dc]/30">
      <header className="sticky top-0 z-30 border-b border-[#262a30] bg-[#0f1114]">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between px-4">
          <a href="#bosh" className="flex items-center gap-3">
            <span className="flex h-8 w-8 items-center justify-center border border-[#343a42] bg-[#1c1f24]">
              <Gauge className="h-4 w-4 text-[#5fd38a]" />
            </span>
            <span className={`text-xs font-semibold uppercase tracking-[0.16em] ${MONO}`}>Metrologiya bo'limi</span>
          </a>
          <nav className="hidden items-center gap-6 text-xs font-semibold uppercase tracking-[0.12em] text-[#a0a8b3] md:flex">
            <a href="#imkoniyatlar" className="hover:text-white">Imkoniyatlar</a>
            <a href="#qanday" className="hover:text-white">Ish tartibi</a>
          </nav>
          <button
            type="button"
            onClick={kirishgaOt}
            className="border border-[#6fb3dc] px-4 py-1.5 text-xs font-semibold uppercase tracking-[0.12em] text-[#6fb3dc] hover:bg-[#6fb3dc] hover:text-[#0b1116] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#6fb3dc] focus-visible:ring-offset-2 focus-visible:ring-offset-[#0f1114]"
          >
            Tizimga kirish
          </button>
        </div>
      </header>

      <section id="bosh" className="mx-auto grid max-w-6xl gap-10 px-4 py-14 lg:grid-cols-[1fr_1.1fr] lg:py-20">
        <div className="flex flex-col justify-center">
          <Paydo>
            <Yorliq>Metrologiya xizmati · nazorat paneli</Yorliq>
          </Paydo>
          <Paydo kechikish={80}>
            <h1 className="mt-4 border-l-[3px] border-[#6fb3dc] pl-4 text-4xl font-semibold leading-[1.1] sm:text-5xl">
              Har bir vosita nazoratda, har bir muddat ekranda.
            </h1>
          </Paydo>
          <Paydo kechikish={160}>
            <p className="mt-6 max-w-xl text-base leading-relaxed text-[#a0a8b3]">
              Reestr, qiyoslash (поверка) va kalibrlash muddatlari, etalonlar va me'yoriy hujjatlar bitta ekranda.
              Rang faqat holatni bildiradi: yashil soz, sariq muddati yaqin, qizil muddati o'tgan.
            </p>
          </Paydo>
          <Paydo kechikish={240}>
            <div className="mt-8 flex flex-wrap items-center gap-4">
              <button
                type="button"
                onClick={kirishgaOt}
                className="inline-flex items-center gap-2 bg-[#6fb3dc] px-5 py-3 text-sm font-semibold text-[#0b1116] hover:bg-[#8cc4e6] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#6fb3dc] focus-visible:ring-offset-2 focus-visible:ring-offset-[#14161a]"
              >
                Tizimga kirish
                <ArrowRight className="h-4 w-4" />
              </button>
              <ul className="flex gap-4 text-xs font-semibold uppercase tracking-[0.1em]">
                <li className="flex items-center gap-1.5 text-[#5fd38a]"><span className="h-2 w-2 bg-[#5fd38a]" />Soz</li>
                <li className="flex items-center gap-1.5 text-[#f2b84b]"><span className="h-2 w-2 bg-[#f2b84b]" />Yaqin</li>
                <li className="flex items-center gap-1.5 text-[#ff8078]"><span className="h-2 w-2 bg-[#ff8078]" />O'tgan</li>
              </ul>
            </div>
          </Paydo>
        </div>
        <Paydo kechikish={120}>
          <TegPaneli />
        </Paydo>
      </section>

      <section id="imkoniyatlar" className="scroll-mt-16 border-t border-[#262a30] py-16 sm:py-20">
        <div className="mx-auto max-w-6xl px-4">
          <Paydo>
            <Yorliq>Modullar</Yorliq>
            <h2 className="mt-3 text-2xl font-semibold sm:text-3xl">Bo'lim ishi uchun kerakli bloklar</h2>
          </Paydo>
          <div className="mt-10 grid gap-px border border-[#343a42] bg-[#343a42] sm:grid-cols-2 lg:grid-cols-3">
            {IMKONIYATLAR.map((m, i) => (
              <Paydo key={m.nomi} kechikish={(i % 3) * 70} className="h-full">
                <div className="h-full bg-[#1c1f24] p-6 transition-colors hover:bg-[#22262c]">
                  <div className="flex items-center justify-between">
                    <m.icon className="h-5 w-5 text-[#6fb3dc]" />
                    <span className={`text-[11px] text-[#8a939e] ${MONO}`}>M-{String(i + 1).padStart(2, "0")}</span>
                  </div>
                  <h3 className="mt-4 text-sm font-semibold uppercase tracking-[0.08em]">{m.nomi}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-[#a0a8b3]">{m.matn}</p>
                </div>
              </Paydo>
            ))}
          </div>
        </div>
      </section>

      <section id="qanday" className="scroll-mt-16 border-t border-[#262a30] bg-[#101215] py-16 sm:py-20">
        <div className="mx-auto max-w-6xl px-4">
          <Paydo>
            <Yorliq>Ish tartibi</Yorliq>
            <h2 className="mt-3 text-2xl font-semibold sm:text-3xl">Uch bosqich</h2>
          </Paydo>
          <ol className="mt-10 grid gap-4 md:grid-cols-3">
            {QADAMLAR.map((q, i) => (
              <li key={q.nomi}>
                <Paydo kechikish={i * 90} className="h-full">
                  <div className="h-full border border-[#343a42] bg-[#1c1f24]">
                    <div className="flex items-center justify-between border-b border-[#343a42] px-4 py-2">
                      <span className={`text-xs text-[#6fb3dc] ${MONO}`}>BOSQICH {i + 1}</span>
                      <q.icon className="h-4 w-4 text-[#8a939e]" />
                    </div>
                    <div className="p-4">
                      <h3 className="text-base font-semibold">{q.nomi}</h3>
                      <p className="mt-2 text-sm leading-relaxed text-[#a0a8b3]">{q.matn}</p>
                    </div>
                  </div>
                </Paydo>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section id="kirish" className="border-t border-[#262a30] py-16 sm:py-20">
        <div className="mx-auto grid max-w-6xl items-center gap-10 px-4 lg:grid-cols-2">
          <Paydo>
            <Yorliq>Kirish</Yorliq>
            <h2 className="mt-3 text-2xl font-semibold sm:text-3xl">Tizimga kirish</h2>
            <p className="mt-4 max-w-md text-sm leading-relaxed text-[#a0a8b3]">
              Login va parolni bo'lim administratori beradi. Sex vakillari kirgandan keyin qiyoslash, kalibrlash yoki
              ta'mirga so'rov yubora oladi.
            </p>
          </Paydo>
          <Paydo kechikish={120} className="flex justify-center lg:justify-end">
            <LoginForm autoFocus={false} className="rounded-[3px] border border-[#343a42]" />
          </Paydo>
        </div>
      </section>

      <footer className="border-t border-[#262a30] bg-[#0f1114] py-6">
        <div className={`mx-auto flex max-w-6xl flex-col items-center justify-between gap-2 px-4 text-[11px] uppercase tracking-[0.12em] text-[#8a939e] sm:flex-row ${MONO}`}>
          <span>Metrologiya bo'limi · ichki tizim</span>
          <span>{new Date().getFullYear()}</span>
        </div>
      </footer>
    </div>
  );
}
