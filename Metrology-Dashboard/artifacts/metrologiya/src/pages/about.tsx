import { Link } from "wouter";
import { ExternalLink, ClipboardList } from "lucide-react";
import { formatDateUz } from "@/lib/utils";
import {
  DEPT_CONTACTS,
  DEPT_INTRO,
  DEPT_NAME,
  DEPT_SERVICES,
  DEPT_TASKS,
  NORM_DOCS,
  NORM_DOCS_CHECKED_ON,
} from "@/lib/department";

function Section({ id, title, children }: { id: string; title: string; children: React.ReactNode }) {
  return (
    <section id={id} className="bg-white rounded-xl shadow-sm p-6 space-y-4">
      <h2 className="text-lg font-semibold text-[#1D1D1F]">{title}</h2>
      {children}
    </section>
  );
}

export default function AboutPage() {
  return (
    <div className="max-w-4xl space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold text-[#1D1D1F]">{DEPT_NAME}</h1>
          <p className="text-sm text-[#6E6E73] mt-1">Bo'lim vazifalari, xizmatlar, me'yoriy hujjatlar va aloqa</p>
        </div>
        <Link
          href="/requests"
          className="inline-flex items-center gap-2 px-4 py-2 bg-[#0071E3] text-white rounded-lg text-sm font-medium hover:opacity-90"
        >
          <ClipboardList className="w-4 h-4" />
          So'rov yuborish
        </Link>
      </div>

      <nav className="flex flex-wrap gap-2 text-xs">
        {[
          ["#vazifalar", "Vazifalar"],
          ["#xizmatlar", "Xizmatlar"],
          ["#hujjatlar", "Me'yoriy hujjatlar"],
          ["#aloqa", "Aloqa"],
        ].map(([href, label]) => (
          <a key={href} href={href} className="px-3 py-1 rounded-full bg-white border border-[#E5E5EA] text-[#6E6E73] hover:text-[#1D1D1F]">
            {label}
          </a>
        ))}
      </nav>

      <Section id="vazifalar" title="Bo'lim vazifalari">
        <p className="text-sm text-[#6E6E73]">{DEPT_INTRO}</p>
        <ul className="grid gap-3 md:grid-cols-2">
          {DEPT_TASKS.map((t) => (
            <li key={t.title} className="rounded-lg bg-[#F5F5F7] p-4 text-sm">
              <div className="font-medium text-[#1D1D1F]">{t.title}</div>
              <div className="text-[#6E6E73] mt-1">{t.text}</div>
            </li>
          ))}
        </ul>
      </Section>

      <Section id="xizmatlar" title="Xizmatlar">
        <p className="text-sm text-[#6E6E73]">Sexlar va bo'linmalar bu ishlar uchun "So'rovlar" sahifasi orqali murojaat qiladi.</p>
        <div className="grid gap-3 md:grid-cols-2">
          {DEPT_SERVICES.map((s) => (
            <div key={s.title} className="rounded-lg border border-[#E5E5EA] p-4 text-sm space-y-2">
              <div className="font-medium text-[#1D1D1F]">
                {s.title} <span className="text-[#6E6E73] font-normal">({s.term})</span>
              </div>
              <p className="text-[#6E6E73]">{s.text}</p>
              <p className="text-xs text-[#0071E3]">Asos: {s.basis}</p>
            </div>
          ))}
        </div>
      </Section>

      <Section id="hujjatlar" title="Me'yoriy hujjatlar">
        <p className="text-sm text-[#6E6E73]">
          "Tekshirildi" belgisi bor hujjatlar rasmiy manbada (lex.uz yoki gov.uz) {formatDateUz(NORM_DOCS_CHECKED_ON)} sanasida
          ko'rib chiqilgan. Amaldagi tahrirni har doim lex.uz'da tekshiring.
        </p>
        <ul className="divide-y divide-[#E5E5EA]">
          {NORM_DOCS.map((d) => (
            <li key={d.title} className="py-3 text-sm flex flex-col sm:flex-row sm:items-start gap-2 sm:gap-4">
              <div className="flex-1 space-y-1">
                <div className="font-medium text-[#1D1D1F]">{d.title}</div>
                <div className="text-xs text-[#6E6E73]">
                  {d.number}
                  {d.url && (
                    <>
                      {" · "}
                      <a href={d.url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-[#0071E3] hover:underline">
                        manba <ExternalLink className="w-3 h-3" />
                      </a>
                    </>
                  )}
                </div>
                <div className="text-[#6E6E73]">{d.use}</div>
              </div>
              <span
                className={`shrink-0 self-start rounded-full px-2 py-1 text-xs font-medium ${
                  d.verified ? "bg-[#DCFCE7] text-[#15803D]" : "bg-[#FEF3C7] text-[#B45309]"
                }`}
              >
                {d.verified ? "tekshirildi" : "tekshirilmadi"}
              </span>
            </li>
          ))}
        </ul>
      </Section>

      <Section id="aloqa" title="Aloqa">
        <div className="grid gap-3 md:grid-cols-3">
          {DEPT_CONTACTS.map((c) => (
            <div key={c.title} className="rounded-lg bg-[#F5F5F7] p-4 text-sm">
              <div className="font-medium text-[#1D1D1F] mb-1">{c.title}</div>
              {c.lines.map((l) => (
                <div key={l} className="text-[#6E6E73]">{l}</div>
              ))}
            </div>
          ))}
        </div>
      </Section>
    </div>
  );
}
