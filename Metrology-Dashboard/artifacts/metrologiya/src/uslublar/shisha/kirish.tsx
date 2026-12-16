import { Activity, ArrowRight, CalendarClock, CheckCircle2, Clock3, QrCode } from "lucide-react";
import { LoginForm } from "@/pages/login";
import {
  IMKONIYATLAR,
  Paydo,
  QADAMLAR,
  SanaluvchiSon,
  kirishgaOt,
  useOchiqKorsatkichlar,
} from "@/lib/kirish-umumiy";

// "Shisha" varianti uchun kirish sahifasi: harakatlanuvchi rangli dog'lar (aurora) ustida
// shaffof shisha kartochkalar. Animatsiya CSS'da (uslub.css), harakat kamaytirilganda to'xtaydi.

const SHISHA =
  "border border-white/80 bg-white/60 shadow-[0_20px_60px_-30px_rgba(60,40,160,0.45)] backdrop-blur-xl backdrop-saturate-150";

function Aurora() {
  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 overflow-hidden">
      <div className="shisha-dog absolute -left-[10%] -top-[20%] h-[55vmax] w-[55vmax] rounded-full bg-[radial-gradient(circle,rgba(124,92,255,0.38),transparent_65%)]" />
      <div className="shisha-dog shisha-dog-2 absolute -right-[15%] top-[5%] h-[50vmax] w-[50vmax] rounded-full bg-[radial-gradient(circle,rgba(45,196,214,0.32),transparent_65%)]" />
      <div className="shisha-dog absolute bottom-[-30%] left-[25%] h-[55vmax] w-[55vmax] rounded-full bg-[radial-gradient(circle,rgba(244,114,182,0.22),transparent_65%)]" />
    </div>
  );
}

// Tizimdagi vosita kartasining sxematik ko'rinishi (namuna, haqiqiy vosita emas).
function NamunaKarta() {
  return (
    <div className="relative mx-auto w-full max-w-md">
      <div className={`relative rounded-3xl p-6 ${SHISHA}`}>
        <div className="flex items-start justify-between">
          <div>
            <p className="text-xs font-medium uppercase tracking-wider text-[#5b3fd6]">Vosita kartasi · namuna</p>
            <p className="mt-1 text-lg font-semibold text-[#1b1640]">Bosim o'lchagich (манометр)</p>
            <p className="text-sm text-[#4f4a6b]">Diapazon 0–1,6 MPa · aniqlik sinfi 1,5</p>
          </div>
          <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-[#5b3fd6] to-[#3b5bdb] text-white shadow-[0_8px_20px_-8px_rgba(91,63,214,0.7)]">
            <QrCode className="h-5 w-5" />
          </span>
        </div>
        <div className="mt-5 grid grid-cols-2 gap-3">
          <div className="rounded-2xl bg-white/70 p-3">
            <p className="text-xs text-[#4f4a6b]">Oxirgi qiyoslov</p>
            <p className="mt-0.5 font-semibold text-[#1b1640]">12 oy oldin</p>
          </div>
          <div className="rounded-2xl bg-white/70 p-3">
            <p className="text-xs text-[#4f4a6b]">Keyingisi</p>
            <p className="mt-0.5 font-semibold text-[#1b1640]">18 kundan keyin</p>
          </div>
        </div>
        <div className="mt-4 flex flex-wrap gap-2">
          <span className="inline-flex items-center gap-1 rounded-full bg-[#fcefd6] px-2.5 py-1 text-xs font-medium text-[#8a4b06]">
            <Clock3 className="h-3.5 w-3.5" /> Yaqinlashmoqda
          </span>
          <span className="inline-flex items-center gap-1 rounded-full bg-[#ebe7fd] px-2.5 py-1 text-xs font-medium text-[#3b2a9e]">
            <CalendarClock className="h-3.5 w-3.5" /> Rejada
          </span>
        </div>
      </div>
      <div className={`absolute -bottom-8 -left-6 hidden rounded-2xl px-4 py-3 sm:block ${SHISHA}`}>
        <p className="flex items-center gap-2 text-sm font-semibold text-[#116149]">
          <CheckCircle2 className="h-4 w-4" /> Qiyoslov natijasi yozildi
        </p>
        <p className="text-xs text-[#4f4a6b]">etalon va sana bilan birga</p>
      </div>
    </div>
  );
}

function Raqamlar() {
  const { xato, qatorlar } = useOchiqKorsatkichlar();
  if (xato) return null;
  return (
    <section aria-label="Bo'lim raqamlarda" className="relative mx-auto max-w-6xl px-4">
      <div className={`grid grid-cols-2 gap-2 rounded-3xl p-2 sm:grid-cols-3 lg:grid-cols-6 ${SHISHA}`}>
        {qatorlar.map((q, i) => (
          <Paydo key={q.nomi} kechikish={i * 70} className="rounded-2xl bg-white/50 px-3 py-5 text-center">
            <div className="bg-gradient-to-br from-[#3b2a9e] to-[#3b5bdb] bg-clip-text text-3xl font-semibold tabular-nums text-transparent">
              {q.qiymat === undefined ? "..." : <SanaluvchiSon qiymat={q.qiymat} />}
            </div>
            <div className="mt-1 text-xs leading-snug text-[#4f4a6b]">{q.nomi}</div>
          </Paydo>
        ))}
      </div>
    </section>
  );
}

export default function ShishaKirish() {
  return (
    <div className="relative min-h-screen bg-[#eef0fb] font-sans text-[#1b1640] antialiased selection:bg-[#7c5cff]/25">
      <Aurora />

      <header className="sticky top-3 z-30 px-4">
        <div className={`mx-auto flex h-14 max-w-5xl items-center justify-between rounded-full pl-5 pr-2 ${SHISHA}`}>
          <a href="#bosh" className="flex items-center gap-2 font-semibold">
            <Activity className="h-5 w-5 text-[#5b3fd6]" />
            <span>Metrologiya bo'limi</span>
          </a>
          <nav className="hidden items-center gap-7 text-sm text-[#4f4a6b] md:flex">
            <a href="#imkoniyatlar" className="hover:text-[#1b1640]">Imkoniyatlar</a>
            <a href="#qanday" className="hover:text-[#1b1640]">Qanday ishlaydi</a>
          </nav>
          <button
            type="button"
            onClick={kirishgaOt}
            className="rounded-full bg-gradient-to-r from-[#5b3fd6] to-[#3b5bdb] px-4 py-2 text-sm font-medium text-white shadow-[0_8px_20px_-8px_rgba(91,63,214,0.7)] hover:brightness-110 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#5b3fd6] focus-visible:ring-offset-2"
          >
            Tizimga kirish
          </button>
        </div>
      </header>

      <section id="bosh" className="relative mx-auto grid max-w-6xl items-center gap-14 px-4 pb-24 pt-16 lg:grid-cols-2 lg:pt-24">
        <div>
          <Paydo>
            <p className={`inline-flex items-center gap-2 rounded-full px-3 py-1 text-xs font-medium text-[#3b2a9e] ${SHISHA}`}>
              <span className="h-1.5 w-1.5 rounded-full bg-[#5b3fd6]" />
              Bo'limning ichki tizimi
            </p>
          </Paydo>
          <Paydo kechikish={100}>
            <h1 className="mt-6 text-4xl font-semibold leading-[1.08] tracking-tight sm:text-6xl">
              Har bir o'lchov{" "}
              <span className="bg-gradient-to-r from-[#5b3fd6] via-[#3b5bdb] to-[#0e8fa6] bg-clip-text text-transparent">
                o'z vaqtida qiyoslanadi.
              </span>
            </h1>
          </Paydo>
          <Paydo kechikish={200}>
            <p className="mt-6 max-w-xl text-lg leading-relaxed text-[#4f4a6b]">
              O'lchash vositalari reestri, qiyoslash (поверка) va kalibrlash muddatlari, etalonlar, me'yoriy
              hujjatlar va bilim bazasi bitta joyda.
            </p>
          </Paydo>
          <Paydo kechikish={300}>
            <div className="mt-9 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={kirishgaOt}
                className="group inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-[#5b3fd6] to-[#3b5bdb] px-6 py-3 text-sm font-semibold text-white shadow-[0_14px_30px_-12px_rgba(91,63,214,0.8)] hover:brightness-110 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#5b3fd6] focus-visible:ring-offset-2"
              >
                Tizimga kirish
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
              </button>
              <a href="#imkoniyatlar" className={`rounded-full px-6 py-3 text-sm font-medium text-[#1b1640] hover:bg-white/80 ${SHISHA}`}>
                Imkoniyatlar
              </a>
            </div>
          </Paydo>
        </div>
        <Paydo kechikish={200}>
          <NamunaKarta />
        </Paydo>
      </section>

      <Raqamlar />

      <section id="imkoniyatlar" className="relative mx-auto max-w-6xl scroll-mt-24 px-4 py-24 sm:py-32">
        <Paydo className="text-center">
          <p className="text-sm font-semibold uppercase tracking-widest text-[#5b3fd6]">Imkoniyatlar</p>
          <h2 className="mx-auto mt-3 max-w-2xl text-3xl font-semibold tracking-tight sm:text-5xl">
            Bo'lim ishi uchun kerakli hamma narsa
          </h2>
        </Paydo>
        <div className="mt-14 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {IMKONIYATLAR.map((m, i) => (
            <Paydo key={m.nomi} kechikish={(i % 3) * 100} className="h-full">
              <div className={`group h-full rounded-3xl p-7 transition hover:-translate-y-1 hover:bg-white/75 motion-reduce:transition-none motion-reduce:hover:translate-y-0 ${SHISHA}`}>
                <div className="inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-[#5b3fd6] to-[#3b5bdb] text-white shadow-[0_10px_24px_-10px_rgba(91,63,214,0.8)]">
                  <m.icon className="h-5 w-5" />
                </div>
                <h3 className="mt-5 text-lg font-semibold">{m.nomi}</h3>
                <p className="mt-2 text-sm leading-relaxed text-[#4f4a6b]">{m.matn}</p>
              </div>
            </Paydo>
          ))}
        </div>
      </section>

      <section id="qanday" className="relative scroll-mt-24 px-4 pb-24 sm:pb-32">
        <div className={`mx-auto max-w-6xl rounded-[2rem] p-8 sm:p-12 ${SHISHA}`}>
          <Paydo>
            <p className="text-sm font-semibold uppercase tracking-widest text-[#5b3fd6]">Qanday ishlaydi</p>
            <h2 className="mt-3 text-3xl font-semibold tracking-tight sm:text-4xl">Uch qadam, bitta tarix</h2>
          </Paydo>
          <ol className="mt-10 grid gap-6 md:grid-cols-3">
            {QADAMLAR.map((q, i) => (
              <li key={q.nomi}>
                <Paydo kechikish={i * 120} className="h-full">
                  <div className="h-full rounded-2xl bg-white/70 p-6">
                    <div className="flex items-center gap-3">
                      <span className="flex h-9 w-9 items-center justify-center rounded-full bg-gradient-to-br from-[#5b3fd6] to-[#3b5bdb] text-sm font-semibold text-white">
                        {i + 1}
                      </span>
                      <q.icon className="h-5 w-5 text-[#5b3fd6]" />
                    </div>
                    <h3 className="mt-4 text-lg font-semibold">{q.nomi}</h3>
                    <p className="mt-2 text-sm leading-relaxed text-[#4f4a6b]">{q.matn}</p>
                  </div>
                </Paydo>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section id="kirish" className="relative px-4 pb-24 sm:pb-32">
        <div className="mx-auto grid max-w-5xl items-center gap-12 lg:grid-cols-2">
          <Paydo>
            <h2 className="text-3xl font-semibold tracking-tight sm:text-5xl">Tizimga kirish</h2>
            <p className="mt-4 max-w-md leading-relaxed text-[#4f4a6b]">
              Login va parolni bo'lim administratori beradi. Sex vakillari kirgandan keyin qiyoslash, kalibrlash
              yoki ta'mirga so'rov yubora oladi.
            </p>
          </Paydo>
          <Paydo kechikish={150} className="flex justify-center lg:justify-end">
            <LoginForm autoFocus={false} className="rounded-3xl border border-white/80 bg-white/75 backdrop-blur-xl" />
          </Paydo>
        </div>
      </section>

      <footer className="relative border-t border-white/70 py-8">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-2 px-4 text-xs text-[#4f4a6b] sm:flex-row">
          <span>Metrologiya bo'limi · ichki tizim</span>
          <span>{new Date().getFullYear()}</span>
        </div>
      </footer>
    </div>
  );
}
