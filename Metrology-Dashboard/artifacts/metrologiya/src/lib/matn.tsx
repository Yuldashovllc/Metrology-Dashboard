import { Fragment, type ReactNode } from "react";

// Bilim bazasi maqolalari uchun oddiy belgilash (Markdown'ning kichik qismi):
//   ## Sarlavha, ### Kichik sarlavha
//   - ro'yxat, 1. raqamli ro'yxat
//   | jadval | ustunlari |  (ikkinchi qator |---| bo'lsa, birinchi qator sarlavha)
//   **qalin**, `formula yoki kod`, [matn](https://havola)
//   Bo'sh qator — yangi xatboshi. Jadval ichida "|" belgisi kerak bo'lsa: \|
//
// HTML ishlatilmaydi: hamma narsa React elementlari sifatida chiqariladi,
// shuning uchun matndagi har qanday belgi xavfsiz ko'rsatiladi.

export type Blok =
  | { tur: "sarlavha"; daraja: 2 | 3; matn: string }
  | { tur: "xatboshi"; matn: string }
  | { tur: "royxat"; raqamli: boolean; bandlar: string[] }
  | { tur: "jadval"; sarlavha: string[] | null; qatorlar: string[][] };

const ROYXAT = /^\s*[-*]\s+(.*)$/;
const RAQAMLI = /^\s*\d+[.)]\s+(.*)$/;
const AJRATGICH = /^\s*\|?\s*:?-{3,}:?\s*(\|\s*:?-{3,}:?\s*)*\|?\s*$/;

/** Jadval qatorini katakchalarga bo'ladi; "\|" bo'linmaydi. */
export function katakchalar(qator: string): string[] {
  let s = qator.trim();
  if (s.startsWith("|")) s = s.slice(1);
  if (s.endsWith("|") && !s.endsWith("\\|")) s = s.slice(0, -1);
  const natija: string[] = [];
  let joriy = "";
  for (let i = 0; i < s.length; i++) {
    if (s[i] === "\\" && s[i + 1] === "|") {
      joriy += "|";
      i++;
    } else if (s[i] === "|") {
      natija.push(joriy.trim());
      joriy = "";
    } else {
      joriy += s[i];
    }
  }
  natija.push(joriy.trim());
  return natija;
}

export function bloklargaAjrat(matn: string): Blok[] {
  const qatorlar = matn.replace(/\r\n/g, "\n").split("\n");
  const bloklar: Blok[] = [];
  let i = 0;
  while (i < qatorlar.length) {
    const q = qatorlar[i];
    if (!q.trim()) {
      i++;
      continue;
    }
    const sarl = /^(#{2,3})\s+(.*)$/.exec(q.trim());
    if (sarl) {
      bloklar.push({ tur: "sarlavha", daraja: sarl[1].length === 2 ? 2 : 3, matn: sarl[2].trim() });
      i++;
      continue;
    }
    if (q.trim().startsWith("|")) {
      const jadvalQatorlari: string[] = [];
      while (i < qatorlar.length && qatorlar[i].trim().startsWith("|")) {
        jadvalQatorlari.push(qatorlar[i]);
        i++;
      }
      const sarlavhaBor = jadvalQatorlari.length > 1 && AJRATGICH.test(jadvalQatorlari[1]);
      const tanasi = jadvalQatorlari.filter((_, k) => !(sarlavhaBor && k === 1));
      const kat = tanasi.map(katakchalar);
      bloklar.push({ tur: "jadval", sarlavha: sarlavhaBor ? kat[0] : null, qatorlar: sarlavhaBor ? kat.slice(1) : kat });
      continue;
    }
    const r1 = ROYXAT.exec(q);
    const r2 = RAQAMLI.exec(q);
    if (r1 || r2) {
      const raqamli = !r1;
      const naqsh = raqamli ? RAQAMLI : ROYXAT;
      const bandlar: string[] = [];
      while (i < qatorlar.length) {
        const m = naqsh.exec(qatorlar[i]);
        if (m) {
          bandlar.push(m[1].trim());
          i++;
        } else if (qatorlar[i].trim() && /^\s{2,}/.test(qatorlar[i]) && bandlar.length) {
          // bandning davomi (bo'shliq bilan boshlangan qator)
          bandlar[bandlar.length - 1] += " " + qatorlar[i].trim();
          i++;
        } else {
          break;
        }
      }
      bloklar.push({ tur: "royxat", raqamli, bandlar });
      continue;
    }
    const xat: string[] = [];
    while (
      i < qatorlar.length &&
      qatorlar[i].trim() &&
      !/^#{2,3}\s/.test(qatorlar[i].trim()) &&
      !qatorlar[i].trim().startsWith("|") &&
      !ROYXAT.test(qatorlar[i]) &&
      !RAQAMLI.test(qatorlar[i])
    ) {
      xat.push(qatorlar[i].trim());
      i++;
    }
    bloklar.push({ tur: "xatboshi", matn: xat.join(" ") });
  }
  return bloklar;
}

export type Bolak =
  | { tur: "oddiy"; matn: string }
  | { tur: "qalin"; matn: string }
  | { tur: "kod"; matn: string }
  | { tur: "havola"; matn: string; url: string };

const INLINE = /`([^`]+)`|\*\*([^*]+)\*\*|\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)|(https?:\/\/[^\s<>()]+[^\s<>().,;:!?"'])/g;

/** Satr ichidagi belgilarni bo'laklarga ajratadi. Faqat http(s) havolalar. */
export function satrBolaklari(matn: string): Bolak[] {
  const natija: Bolak[] = [];
  let oxirgi = 0;
  for (const m of matn.matchAll(INLINE)) {
    const boshi = m.index ?? 0;
    if (boshi > oxirgi) natija.push({ tur: "oddiy", matn: matn.slice(oxirgi, boshi) });
    if (m[1] !== undefined) natija.push({ tur: "kod", matn: m[1] });
    else if (m[2] !== undefined) natija.push({ tur: "qalin", matn: m[2] });
    else if (m[3] !== undefined) natija.push({ tur: "havola", matn: m[3], url: m[4] });
    else natija.push({ tur: "havola", matn: m[5], url: m[5] });
    oxirgi = boshi + m[0].length;
  }
  if (oxirgi < matn.length) natija.push({ tur: "oddiy", matn: matn.slice(oxirgi) });
  return natija.map((b) => (b.tur === "oddiy" ? { ...b, matn: b.matn.replace(/\\\|/g, "|") } : b));
}

export function Satr({ matn }: { matn: string }) {
  return (
    <>
      {satrBolaklari(matn).map((b, i) => {
        switch (b.tur) {
          case "qalin":
            return <strong key={i} className="font-semibold text-[color:var(--c-1d1d1f)]">{b.matn}</strong>;
          case "kod":
            return (
              <code key={i} className="px-1.5 py-0.5 rounded bg-[color:var(--c-f5f5f7)] text-[0.9em] font-mono text-[color:var(--c-1d1d1f)]">
                {b.matn}
              </code>
            );
          case "havola":
            return (
              <a key={i} href={b.url} target="_blank" rel="noopener noreferrer" className="text-[color:var(--c-0071e3)] hover:underline break-all">
                {b.matn}
              </a>
            );
          default:
            return <Fragment key={i}>{b.matn}</Fragment>;
        }
      })}
    </>
  );
}

export function MatnKorinish({ matn }: { matn: string }) {
  const bloklar = bloklargaAjrat(matn);
  const qismlar: ReactNode[] = bloklar.map((b, i) => {
    switch (b.tur) {
      case "sarlavha":
        return b.daraja === 2 ? (
          <h2 key={i} className="text-lg font-semibold text-[color:var(--c-1d1d1f)] pt-2">
            <Satr matn={b.matn} />
          </h2>
        ) : (
          <h3 key={i} className="text-base font-semibold text-[color:var(--c-1d1d1f)] pt-1">
            <Satr matn={b.matn} />
          </h3>
        );
      case "royxat": {
        const Teg = b.raqamli ? "ol" : "ul";
        return (
          <Teg key={i} className={`${b.raqamli ? "list-decimal" : "list-disc"} pl-6 space-y-1`}>
            {b.bandlar.map((band, k) => (
              <li key={k}>
                <Satr matn={band} />
              </li>
            ))}
          </Teg>
        );
      }
      case "jadval":
        return (
          <div key={i} className="overflow-x-auto">
            <table className="w-full text-sm border-collapse">
              {b.sarlavha && (
                <thead>
                  <tr>
                    {b.sarlavha.map((k, j) => (
                      <th key={j} className="text-left font-semibold px-3 py-2 border-b border-[color:var(--c-e5e5ea)] bg-[color:var(--c-f5f5f7)]">
                        <Satr matn={k} />
                      </th>
                    ))}
                  </tr>
                </thead>
              )}
              <tbody>
                {b.qatorlar.map((q, r) => (
                  <tr key={r}>
                    {q.map((k, j) => (
                      <td key={j} className="px-3 py-2 border-b border-[color:var(--c-e5e5ea)] align-top">
                        <Satr matn={k} />
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        );
      default:
        return (
          <p key={i}>
            <Satr matn={b.matn} />
          </p>
        );
    }
  });
  return <div className="space-y-3 text-sm leading-relaxed text-[color:var(--c-1d1d1f)]">{qismlar}</div>;
}
