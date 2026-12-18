import { Activity } from "lucide-react";
import { LoginForm } from "@/pages/login";
import { IMKONIYATLAR, Paydo, QADAMLAR, SanaluvchiSon, useOchiqKorsatkichlar } from "@/lib/kirish-umumiy";

// "Zich" varianti uchun kirish sahifasi: bitta ekran. Login shakli darhol ko'rinadi
// (telefonda eng tepada, katta ekranda o'ngda),
// yonida bo'lim raqamlari jadval ko'rinishida va imkoniyatlarning qisqa ro'yxati.

function RaqamlarJadvali() {
  const { xato, qatorlar } = useOchiqKorsatkichlar();
  if (xato) {
    return <p className="text-sm text-[#5c5c57]">Ko'rsatkichlarni hozir olib bo'lmadi.</p>;
  }
  return (
    <table className="w-full text-sm">
      <caption className="sr-only">Bo'lim raqamlarda</caption>
      <tbody>
        {qatorlar.map((q) => (
          <tr key={q.nomi} className="border-b border-[#e2e2de] last:border-0">
            <th scope="row" className="py-2 pr-4 text-left font-normal text-[#5c5c57]">
              {q.nomi}
            </th>
            <td className="py-2 text-right font-semibold tabular-nums text-[#1c1c1a]">
              {q.qiymat === undefined ? <span className="text-[#6b6b66]">...</span> : <SanaluvchiSon qiymat={q.qiymat} />}
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

export default function ZichKirish() {
  return (
    <div className="flex min-h-screen flex-col bg-[#f4f4f2] font-sans text-[#1c1c1a] antialiased selection:bg-[#b5ddd8]">
      <header className="bg-[#1b1f24] text-white">
        <div className="mx-auto flex h-12 max-w-6xl items-center justify-between px-4">
          <span className="flex items-center gap-2 text-sm font-semibold">
            <Activity className="h-4 w-4 text-[#2dd4bf]" />
            Metrologiya bo'limi
          </span>
          <span className="text-xs text-[#c2c7ce]">Ichki tizim</span>
        </div>
      </header>

      <main className="mx-auto grid w-full max-w-6xl flex-1 gap-5 px-4 py-6 lg:grid-cols-[1fr_380px] lg:py-10">
        <div id="kirish" className="lg:col-start-2 lg:row-start-1">
          <div className="flex justify-center lg:sticky lg:top-6">
            <LoginForm autoFocus={false} className="rounded-md border border-[#e2e2de]" />
          </div>
        </div>

        <div className="space-y-5 lg:col-start-1 lg:row-start-1">
          <Paydo>
            <h1 className="text-2xl font-semibold leading-tight sm:text-3xl">O'lchash vositalari hisobi</h1>
            <p className="mt-2 max-w-2xl text-sm leading-relaxed text-[#5c5c57]">
              Reestr, qiyoslash (поверка) va kalibrlash muddatlari, etalonlar, me'yoriy hujjatlar va bilim bazasi.
              Kirish uchun login va parolni bo'lim administratori beradi.
            </p>
          </Paydo>

          <div className="grid gap-5 md:grid-cols-2">
            <Paydo kechikish={60}>
              <section aria-labelledby="zich-raqamlar" className="h-full rounded-md border border-[#e2e2de] bg-white p-4">
                <h2 id="zich-raqamlar" className="text-xs font-semibold uppercase tracking-wider text-[#5c5c57]">
                  Bo'lim raqamlarda
                </h2>
                <div className="mt-2">
                  <RaqamlarJadvali />
                </div>
              </section>
            </Paydo>
            <Paydo kechikish={120}>
              <section aria-labelledby="zich-ish" className="h-full rounded-md border border-[#e2e2de] bg-white p-4">
                <h2 id="zich-ish" className="text-xs font-semibold uppercase tracking-wider text-[#5c5c57]">
                  Ish tartibi
                </h2>
                <ol className="mt-3 space-y-3">
                  {QADAMLAR.map((q, i) => (
                    <li key={q.nomi} className="flex gap-3">
                      <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded bg-[#dcefec] text-xs font-semibold text-[#134e4a]">
                        {i + 1}
                      </span>
                      <div>
                        <div className="text-sm font-semibold">{q.nomi}</div>
                        <p className="text-sm leading-snug text-[#5c5c57]">{q.matn}</p>
                      </div>
                    </li>
                  ))}
                </ol>
              </section>
            </Paydo>
          </div>

          <Paydo kechikish={180}>
            <section aria-labelledby="zich-imk" className="rounded-md border border-[#e2e2de] bg-white">
              <h2 id="zich-imk" className="border-b border-[#e2e2de] px-4 py-2.5 text-xs font-semibold uppercase tracking-wider text-[#5c5c57]">
                Imkoniyatlar
              </h2>
              <ul className="grid divide-y divide-[#e2e2de] sm:grid-cols-2 sm:divide-y-0">
                {IMKONIYATLAR.map((m, i) => (
                  <li
                    key={m.nomi}
                    className={`flex gap-3 px-4 py-3 sm:border-[#e2e2de] ${i % 2 === 0 ? "sm:border-r" : ""} ${i < IMKONIYATLAR.length - 2 ? "sm:border-b" : ""}`}
                  >
                    <m.icon className="mt-0.5 h-4 w-4 shrink-0 text-[#0f766e]" />
                    <div>
                      <div className="text-sm font-semibold">{m.nomi}</div>
                      <p className="text-sm leading-snug text-[#5c5c57]">{m.matn}</p>
                    </div>
                  </li>
                ))}
              </ul>
            </section>
          </Paydo>
        </div>

      </main>

      <footer className="border-t border-[#e2e2de] py-4">
        <div className="mx-auto flex max-w-6xl justify-between px-4 text-xs text-[#5c5c57]">
          <span>Metrologiya bo'limi · ichki tizim</span>
          <span>{new Date().getFullYear()}</span>
        </div>
      </footer>
    </div>
  );
}
