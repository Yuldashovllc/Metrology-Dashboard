import { useMemo, useState, type ReactNode } from "react";
import { useLocation, useSearch } from "wouter";
import { Plus, ShieldAlert, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";
import {
  NE43_NOMI, keltirilganXatolikFoiz, mutlaqXatolik, ne43Holati, olchashSignalimi, qiymatdanTok, shkalaFoizi, tokdanQiymat,
} from "@/lib/hisob/tok-signal";
import {
  EGRI_CHIZIQLAR, PT100_SINFLAR, T_MAX, T_MIN, diapazondami, harorat, qarshilik, qarshilikChegarasi, ruxsatChetlanish, sinfDiapazoni,
  type EgriChiziq, type ElementTuri, type Pt100Sinf,
} from "@/lib/hisob/pt100";
import { TAQSIMOT_NOMI, aTuri, budjet, type BudjetQatori, type Taqsimot } from "@/lib/hisob/noaniqlik";
import {
  BOSIM_PA,
  bosimniOzgartir,
  chiroyli,
  haroratniOzgartir,
  type BosimBirligi,
  type HaroratBirligi,
} from "@/lib/hisob/birliklar";

type Bolim = "tok" | "pt100" | "noaniqlik" | "birliklar";

const BOLIMLAR: { kalit: Bolim; nomi: string }[] = [
  { kalit: "tok", nomi: "4–20 mA" },
  { kalit: "pt100", nomi: "Pt100 / 100П" },
  { kalit: "noaniqlik", nomi: "Noaniqlik byudjeti" },
  { kalit: "birliklar", nomi: "Birliklar" },
];

/** Vergul yoki nuqta bilan yozilgan sonni o'qiydi. Bo'sh yoki noto'g'ri bo'lsa NaN. */
function son(s: string): number {
  const t = s.trim().replace(",", ".");
  return t === "" ? NaN : Number(t);
}

function Maydon({ id, label, value, onChange, birlik }: { id: string; label: string; value: string; onChange: (v: string) => void; birlik?: string }) {
  return (
    <div className="space-y-1.5">
      <Label htmlFor={id}>{label}</Label>
      <div className="flex items-center gap-2">
        <Input id={id} inputMode="decimal" value={value} onChange={(e) => onChange(e.target.value)} />
        {birlik && <span className="text-sm text-[color:var(--c-6e6e73)] whitespace-nowrap">{birlik}</span>}
      </div>
    </div>
  );
}

function Natija({ nomi, qiymat, ton }: { nomi: string; qiymat: ReactNode; ton?: "yaxshi" | "yomon" | "ogoh" }) {
  return (
    <div
      className={cn(
        "rounded-lg px-4 py-3",
        ton === "yaxshi" && "bg-[color:var(--c-dcfce7)] text-[color:var(--c-15803d)]",
        ton === "yomon" && "bg-[color:var(--c-fee2e2)] text-[color:var(--c-c0392b)]",
        ton === "ogoh" && "bg-[color:var(--c-fef3c7)] text-[color:var(--c-b45309)]",
        !ton && "bg-[color:var(--c-f5f5f7)] text-[color:var(--c-1d1d1f)]",
      )}
    >
      <div className="text-xs opacity-80">{nomi}</div>
      <div className="text-lg font-semibold tabular-nums">{qiymat}</div>
    </div>
  );
}

function Manba({ children }: { children: ReactNode }) {
  return <p className="text-xs text-[color:var(--c-6e6e73)] border-t border-[color:var(--c-e5e5ea)] pt-3">{children}</p>;
}

function Panel({ children }: { children: ReactNode }) {
  return <div className="bg-[color:var(--surface)] rounded-xl shadow-sm p-6 space-y-5">{children}</div>;
}

/** Tezkor hisob rasmiy yozuv yoki xavfsizlik funksiyasi o'rnida ishlatilmasligi uchun. */
function Ogohlantirish() {
  return (
    <div role="note" className="flex gap-3 rounded-lg px-4 py-3 text-sm bg-[color:var(--c-fef3c7)] text-[color:var(--c-b45309)]">
      <ShieldAlert className="w-5 h-5 shrink-0" />
      <p>
        <strong>Faqat tezkor tekshiruv uchun.</strong> Natijani rasmiy qiyoslov (поверка) bayonnomasiga asos qilmang. Yong'in va gaz
        (fire &amp; gas) hamda boshqa xavfsizlik tizimlarida (SIS) ishlatmang.
      </p>
    </div>
  );
}

/** Ishorali son, n xonagacha yaxlitlangan: "+0,012". */
function ishorali(x: number, xona = 3): string {
  const y = Number(x.toFixed(xona));
  return `${y > 0 ? "+" : ""}${chiroyli(y)}`;
}

// 4–20 mA bo'limi uchun tayyor misollar.
const TOK_NAMUNALARI = [
  { nomi: "Bosim 0 … 1,6 MPa", lo: "0", hi: "1,6", birlik: "MPa", etalon: "0,8" },
  { nomi: "Harorat −50 … 150 °C", lo: "-50", hi: "150", birlik: "°C", etalon: "50" },
];

function TokSignal() {
  const [lo, setLo] = useState("0");
  const [hi, setHi] = useState("1,6");
  const [birlik, setBirlik] = useState("MPa");
  const [tok, setTok] = useState("12");
  const [etalon, setEtalon] = useState("0,8");
  const [chegara, setChegara] = useState("0,5");

  const s = { lo: son(lo), hi: son(hi) };
  const shkalaTogri = Number.isFinite(s.lo) && Number.isFinite(s.hi) && s.lo !== s.hi;
  const I = son(tok);
  const x = son(etalon);
  const ch = son(chegara);
  // Nosozlik yoki belgilanmagan oraliqdagi tok o'lchash natijasi emas: qiymat va xatolik chiqarilmaydi.
  const olchov = Number.isFinite(I) && olchashSignalimi(I);
  const xatolik = shkalaTogri && olchov && Number.isFinite(x) ? keltirilganXatolikFoiz(I, x, s) : NaN;
  const holat = Number.isFinite(I) ? ne43Holati(I) : null;

  return (
    <Panel>
      <div className="flex flex-wrap items-center gap-2 text-sm">
        <span className="text-[color:var(--c-6e6e73)]">Tayyor shkala:</span>
        {TOK_NAMUNALARI.map((n) => (
          <Button
            key={n.nomi}
            type="button"
            size="sm"
            variant="outline"
            onClick={() => {
              setLo(n.lo);
              setHi(n.hi);
              setBirlik(n.birlik);
              setEtalon(n.etalon);
            }}
          >
            {n.nomi}
          </Button>
        ))}
      </div>
      <div className="grid sm:grid-cols-3 gap-4">
        <Maydon id="t-lo" label="Shkala boshi (4 mA)" value={lo} onChange={setLo} />
        <Maydon id="t-hi" label="Shkala oxiri (20 mA)" value={hi} onChange={setHi} />
        <div className="space-y-1.5">
          <Label htmlFor="t-birlik">Birlik</Label>
          <Input id="t-birlik" value={birlik} onChange={(e) => setBirlik(e.target.value)} />
        </div>
      </div>
      {!shkalaTogri && <p className="text-sm text-[color:var(--c-c0392b)]">Shkala boshi va oxiri har xil son bo'lsin.</p>}

      <div className="grid sm:grid-cols-3 gap-4">
        <Maydon id="t-tok" label="O'lchangan tok" value={tok} onChange={setTok} birlik="mA" />
        <Maydon id="t-etalon" label="Etalon bo'yicha qiymat" value={etalon} onChange={setEtalon} birlik={birlik} />
        <Maydon id="t-chegara" label="Ruxsat etilgan keltirilgan xatolik" value={chegara} onChange={setChegara} birlik="%" />
      </div>

      {shkalaTogri && (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
          <Natija nomi="Tok bo'yicha qiymat" qiymat={olchov ? `${chiroyli(tokdanQiymat(I, s), 6)} ${birlik}` : "—"} />
          <Natija nomi="Etalon uchun kutilgan tok" qiymat={Number.isFinite(x) ? `${chiroyli(qiymatdanTok(x, s), 6)} mA` : "—"} />
          <Natija nomi="Shkala foizi (etalon)" qiymat={Number.isFinite(x) ? `${chiroyli(shkalaFoizi(x, s), 5)} %` : "—"} />
          <Natija
            nomi="Mutlaq xatolik (tok bo'yicha − etalon)"
            qiymat={Number.isFinite(xatolik) ? `${chiroyli(mutlaqXatolik(I, x, s), 4)} ${birlik}` : "—"}
          />
          <Natija
            nomi="Keltirilgan xatolik"
            qiymat={Number.isFinite(xatolik) ? `${chiroyli(xatolik, 4)} %` : "—"}
            ton={Number.isFinite(xatolik) && Number.isFinite(ch) ? (Math.abs(xatolik) <= ch ? "yaxshi" : "yomon") : undefined}
          />
        </div>
      )}
      {holat && (
        <Natija nomi="Signal holati (NAMUR NE 43)" qiymat={NE43_NOMI[holat]} ton={holat === "normal" ? undefined : holat.startsWith("nosozlik") ? "yomon" : "ogoh"} />
      )}
      {holat && !olchov && (
        <p className="text-sm text-[color:var(--c-c0392b)]">Bu tok o'lchash natijasini bildirmaydi, shuning uchun qiymat va xatolik hisoblanmadi.</p>
      )}

      <Manba>
        Chiziqli bog'lanish: I = 4 + (x − boshi) / (oxiri − boshi) · 16 mA. Keltirilgan xatolik shkala diapazoniga (16 mA) nisbatan olinadi.
        Signal holatlari: NAMUR NE 43 tavsiyasi (o'lchash signali 3,8 … 20,5 mA, nosozlik ≤ 3,6 mA yoki ≥ 21 mA; oradagi 3,6 … 3,8 va 20,5 … 21 mA oraliqlarini NE 43 belgilamagan). Ko'p o'zgartkichlarda
        nosozlik toki sozlanadi: pasportiga qarang. Asbobning
        ruxsat etilgan xatoligini uning pasportidan yoki turi tasdiqlangan hujjatdan oling. Kalibrlash natijasi bo'yicha qaror qilishda
        etalon noaniqligini ham hisobga oling.
      </Manba>
    </Panel>
  );
}

const SELECT = "w-full h-9 rounded-md border border-[color:var(--c-e5e5ea)] bg-transparent px-2 text-sm";

/** Hisob xato bersa (diapazondan tashqari, noto'g'ri R0) xabarini qaytaradi. */
function hisobla(f: () => number): { q: number; xato?: string } {
  try {
    return { q: f() };
  } catch (e) {
    return { q: NaN, xato: (e as Error).message };
  }
}

function Pt100() {
  // Boshida hech biri tanlanmagan: noto'g'ri egri chiziq harorat xatosini sezdirmaydi.
  const [egri, setEgri] = useState<EgriChiziq | null>(null);
  const [r0, setR0] = useState("100");
  const [r, setR] = useState("");
  const [etalon, setEtalon] = useState("");
  const [t, setT] = useState("");
  const [sinf, setSinf] = useState<Pt100Sinf>("B");
  const [tur, setTur] = useState<ElementTuri>("simli");

  return (
    <Panel>
      <fieldset className="space-y-2">
        <legend className="text-sm font-medium">Datchikdagi belgi (egri chiziq)</legend>
        <div className="grid sm:grid-cols-2 gap-3">
          {(Object.keys(EGRI_CHIZIQLAR) as EgriChiziq[]).map((k) => {
            const e = EGRI_CHIZIQLAR[k];
            return (
              <label
                key={k}
                className={cn(
                  "flex items-start gap-3 rounded-lg border px-4 py-3 cursor-pointer",
                  egri === k
                    ? "border-[color:var(--c-0071e3)] bg-[color:var(--c-eff6ff)]"
                    : "border-[color:var(--c-e5e5ea)] hover:bg-[color:var(--c-f5f5f7)]",
                )}
              >
                <input type="radio" name="p-egri" value={k} checked={egri === k} onChange={() => setEgri(k)} className="mt-1" />
                <span>
                  <span className="block font-semibold text-[color:var(--c-1d1d1f)]">
                    {e.belgi} <span className="font-normal text-sm">({k === "pt385" ? "Pt1000 ham" : "50П ham"})</span>
                  </span>
                  <span className="block text-xs text-[color:var(--c-6e6e73)]">
                    {e.standart}, α = {e.alfa} °C⁻¹
                  </span>
                </span>
              </label>
            );
          })}
        </div>
        <p className="text-xs text-[color:var(--c-6e6e73)]">
          Noto'g'ri tanlansa qarshilik normal ko'rinadi, harorat esa xato chiqadi: 100 °C da 1,6 °C, 500 °C da 8,6 °C. Hujjatdagi
          "ГОСТ" so'zi yetarli emas, chunki ГОСТ 6651-2009 ikkala egri chiziqni ham o'z ichiga oladi.
        </p>
      </fieldset>

      {egri === null ? (
        <p className="rounded-lg px-4 py-3 text-sm bg-[color:var(--c-f5f5f7)] text-[color:var(--c-1d1d1f)]">Hisoblash uchun avval datchik belgisini tanlang.</p>
      ) : (
        <>
          <div className="grid sm:grid-cols-3 gap-4">
            <Maydon id="p-r0" label="R0 (0 °C da)" value={r0} onChange={setR0} birlik="Ω" />
            <div className="space-y-1.5">
              <Label htmlFor="p-sinf">Sinf</Label>
              <select id="p-sinf" className={SELECT} value={sinf} onChange={(e) => setSinf(e.target.value as Pt100Sinf)}>
                {(Object.keys(PT100_SINFLAR) as Pt100Sinf[]).map((k) => (
                  <option key={k} value={k}>
                    {k}
                  </option>
                ))}
              </select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="p-tur">Sezgir element</Label>
              <select id="p-tur" className={SELECT} value={tur} onChange={(e) => setTur(e.target.value as ElementTuri)}>
                <option value="simli">Simli (wire-wound)</option>
                <option value="plyonkali">Plyonkali (thin film)</option>
              </select>
            </div>
          </div>
          <QarshilikdanHarorat egri={egri} r0={son(r0)} sinf={sinf} tur={tur} r={r} setR={setR} etalon={etalon} setEtalon={setEtalon} />
          <HaroratdanQarshilik egri={egri} r0={son(r0)} t={t} setT={setT} />
        </>
      )}

      <Manba>
        Callendar–Van Dusen tenglamasi, −200 … 850 °C. Pt100, IEC 60751:2022: A = 3,9083·10⁻³, B = −5,775·10⁻⁷, C = −4,183·10⁻¹². 100П,
        ГОСТ 6651-2009, 5.2-band: A = 3,9690·10⁻³, B = −5,841·10⁻⁷, C = −4,330·10⁻¹² (C faqat 0 °C dan past). Sinflar ikkala standartda bir
        xil: AA ±(0,1 + 0,0017·|t|), A ±(0,15 + 0,002·|t|), B ±(0,3 + 0,005·|t|), C ±(0,6 + 0,01·|t|) °C. Natijalar{" "}
        <a className="underline" href="https://github.com/Yuldashovllc/kipia-signal" target="_blank" rel="noreferrer">
          kipia-signal
        </a>{" "}
        kutubxonasi bilan solishtirilgan. Ulanish simlari qarshiligi hisobga kirmaydi: 2 simli sxemada uni oldin ayiring (100 Ω
        datchikda 0,39 Ω taxminan 1 °C).
      </Manba>
    </Panel>
  );
}

function QarshilikdanHarorat({
  egri, r0, sinf, tur, r, setR, etalon, setEtalon,
}: {
  egri: EgriChiziq; r0: number; sinf: Pt100Sinf; tur: ElementTuri;
  r: string; setR: (v: string) => void; etalon: string; setEtalon: (v: string) => void;
}) {
  const R = son(r);
  const T0 = son(etalon);
  const h = Number.isFinite(R) ? hisobla(() => harorat(R, r0, egri)) : { q: NaN };
  const xatolik = h.q - T0;
  // Ruxsat etilgan chetlanish haqiqiy haroratda olinadi: etalon berilgan bo'lsa undan, bo'lmasa hisoblangan haroratdan.
  const tSinf = Number.isFinite(T0) ? T0 : h.q;
  const chet = Number.isFinite(tSinf) ? ruxsatChetlanish(tSinf, sinf) : NaN;
  const ichida = Number.isFinite(tSinf) ? diapazondami(tSinf, sinf, tur, egri) : true;
  const [a, b] = sinfDiapazoni(sinf, tur, egri);
  const boshqa: EgriChiziq = egri === "pt385" ? "pt391" : "pt385";
  const h2 = Number.isFinite(h.q) ? hisobla(() => harorat(R, r0, boshqa)).q : NaN;
  const chegara = Number.isFinite(r0) && r0 > 0 ? qarshilikChegarasi(r0, egri) : null;

  return (
    <div className="space-y-3">
      <h2 className="text-sm font-semibold text-[color:var(--c-1d1d1f)]">Qarshilikdan harorat va xatolik</h2>
      <div className="grid sm:grid-cols-2 gap-4">
        <Maydon id="p-r" label="O'lchangan qarshilik" value={r} onChange={setR} birlik="Ω" />
        <Maydon id="p-etalon" label="Etalon termometr harorati (xatolik uchun)" value={etalon} onChange={setEtalon} birlik="°C" />
      </div>
      {h.xato && (
        <p className="text-sm text-[color:var(--c-c0392b)]">
          {h.xato}
          {chegara && ` Ruxsat etilgan oraliq: ${chiroyli(chegara[0], 5)} … ${chiroyli(chegara[1], 5)} Ω.`}
        </p>
      )}
      <div className="grid sm:grid-cols-3 gap-3">
        <Natija nomi={`Harorat, ${EGRI_CHIZIQLAR[egri].belgi} egri chizig'i`} qiymat={Number.isFinite(h.q) ? `${chiroyli(Number(h.q.toFixed(3)))} °C` : "—"} />
        <Natija
          nomi="Xatolik (o'lchangan − etalon)"
          qiymat={Number.isFinite(xatolik) ? `${ishorali(xatolik)} °C` : "—"}
          ton={Number.isFinite(xatolik) && ichida ? (Math.abs(xatolik) <= chet + 1e-9 ? "yaxshi" : "yomon") : undefined}
        />
        <Natija nomi={`Ruxsat etilgan chetlanish, ${sinf} sinf`} qiymat={Number.isFinite(chet) ? `±${chiroyli(chet, 4)} °C` : "—"} ton={ichida ? undefined : "ogoh"} />
      </div>
      {!ichida && (
        <p className="text-sm text-[color:var(--c-b45309)]">
          Bu harorat {sinf} sinfning {tur === "simli" ? "simli" : "plyonkali"} element uchun diapazonidan tashqarida ({a} … {b} °C), shuning
          uchun xatolik sinf bilan solishtirilmadi.
        </p>
      )}
      {Number.isFinite(h2) && (
        <p className="text-sm text-[color:var(--c-6e6e73)]">
          Datchik aslida {EGRI_CHIZIQLAR[boshqa].belgi} bo'lsa, shu qarshilikda harorat {chiroyli(Number(h2.toFixed(2)))} °C bo'ladi (farqi{" "}
          {ishorali(h2 - h.q, 2)} °C).
        </p>
      )}
    </div>
  );
}

function HaroratdanQarshilik({ egri, r0, t, setT }: { egri: EgriChiziq; r0: number; t: string; setT: (v: string) => void }) {
  const T = son(t);
  const r = Number.isFinite(T) ? hisobla(() => qarshilik(T, r0, egri)) : { q: NaN };
  return (
    <div className="space-y-3">
      <h2 className="text-sm font-semibold text-[color:var(--c-1d1d1f)]">Haroratdan qarshilik</h2>
      <div className="grid sm:grid-cols-2 gap-4 items-end">
        <Maydon id="p-t" label={`Harorat (${T_MIN} … ${T_MAX} °C)`} value={t} onChange={setT} birlik="°C" />
        <Natija nomi={`Qarshilik, ${EGRI_CHIZIQLAR[egri].belgi} egri chizig'i`} qiymat={Number.isFinite(r.q) ? `${chiroyli(Number(r.q.toFixed(3)))} Ω` : "—"} />
      </div>
      {r.xato && <p className="text-sm text-[color:var(--c-c0392b)]">{r.xato}</p>}
    </div>
  );
}

interface Qator {
  nomi: string;
  qiymat: string;
  taqsimot: Taqsimot;
  k: string;
  sezgirlik: string;
}

const BOSH_QATORLAR: Qator[] = [
  { nomi: "Etalon (sertifikatdan)", qiymat: "0,02", taqsimot: "normal", k: "2", sezgirlik: "1" },
  { nomi: "Shkala ajratish qobiliyati (yarim bo'linma)", qiymat: "0,005", taqsimot: "tekis", k: "", sezgirlik: "1" },
];

function Noaniqlik() {
  const [qatorlar, setQatorlar] = useState<Qator[]>(BOSH_QATORLAR);
  const [olchashlar, setOlchashlar] = useState("0,602; 0,598; 0,610; 0,605; 0,600");
  const [k, setK] = useState("2");
  const [birlik, setBirlik] = useState("MPa");

  const takroriy = useMemo(() => {
    const qiymatlar = olchashlar
      .split(/[;\s]+/)
      .map(son)
      .filter((x) => Number.isFinite(x));
    try {
      return qiymatlar.length >= 2 ? aTuri(qiymatlar) : null;
    } catch {
      return null;
    }
  }, [olchashlar]);

  const natija = useMemo(() => {
    const kirish: BudjetQatori[] = qatorlar
      .filter((q) => Number.isFinite(son(q.qiymat)))
      .map((q) => ({
        nomi: q.nomi || "Nomsiz",
        qiymat: son(q.qiymat),
        taqsimot: q.taqsimot,
        k: son(q.k),
        sezgirlik: Number.isFinite(son(q.sezgirlik)) ? son(q.sezgirlik) : 1,
      }));
    if (takroriy) kirish.push({ nomi: `Takroriylik, A turi (n = ${takroriy.n})`, qiymat: takroriy.u, taqsimot: "normal", k: 1 });
    try {
      return { ok: true as const, r: budjet(kirish, son(k)) };
    } catch (e) {
      return { ok: false as const, xato: (e as Error).message };
    }
  }, [qatorlar, takroriy, k]);

  function ozgartir(i: number, q: Partial<Qator>) {
    setQatorlar(qatorlar.map((x, j) => (j === i ? { ...x, ...q } : x)));
  }

  return (
    <Panel>
      <div className="grid sm:grid-cols-3 gap-4">
        <div className="sm:col-span-2 space-y-1.5">
          <Label htmlFor="n-olch">Takroriy o'lchashlar (A turi), nuqta-vergul yoki bo'sh joy bilan</Label>
          <Input id="n-olch" value={olchashlar} onChange={(e) => setOlchashlar(e.target.value)} />
        </div>
        <div className="grid grid-cols-2 gap-2">
          <Maydon id="n-k" label="Qamrov koeff. k" value={k} onChange={setK} />
          <div className="space-y-1.5">
            <Label htmlFor="n-birlik">Birlik</Label>
            <Input id="n-birlik" value={birlik} onChange={(e) => setBirlik(e.target.value)} />
          </div>
        </div>
      </div>
      {takroriy && (
        <p className="text-sm text-[color:var(--c-6e6e73)]">
          O'rtacha {chiroyli(takroriy.ortacha, 6)} {birlik}, s = {chiroyli(takroriy.s, 4)}, u = s/√n = {chiroyli(takroriy.u, 4)} {birlik}
        </p>
      )}

      <div className="space-y-2">
        <div className="hidden md:grid grid-cols-[2fr_1fr_1.6fr_0.6fr_0.7fr_auto] gap-2 text-xs text-[color:var(--c-6e6e73)]">
          <span>B turi manbasi</span>
          <span>Qiymat (U yoki a)</span>
          <span>Taqsimot</span>
          <span>k</span>
          <span>Sezgirlik cᵢ</span>
          <span />
        </div>
        {qatorlar.map((q, i) => (
          <div key={i} className="grid grid-cols-2 md:grid-cols-[2fr_1fr_1.6fr_0.6fr_0.7fr_auto] gap-2 items-center">
            <Input aria-label="Manba nomi" className="col-span-2 md:col-span-1" value={q.nomi} onChange={(e) => ozgartir(i, { nomi: e.target.value })} />
            <Input aria-label="Qiymat" inputMode="decimal" value={q.qiymat} onChange={(e) => ozgartir(i, { qiymat: e.target.value })} />
            <select
              aria-label="Taqsimot"
              className="h-9 rounded-md border border-[color:var(--c-e5e5ea)] bg-transparent px-2 text-sm"
              value={q.taqsimot}
              onChange={(e) => ozgartir(i, { taqsimot: e.target.value as Taqsimot })}
            >
              {(Object.keys(TAQSIMOT_NOMI) as Taqsimot[]).map((t) => (
                <option key={t} value={t}>
                  {TAQSIMOT_NOMI[t]}
                </option>
              ))}
            </select>
            <Input aria-label="k" inputMode="decimal" disabled={q.taqsimot !== "normal"} value={q.k} onChange={(e) => ozgartir(i, { k: e.target.value })} />
            <Input aria-label="Sezgirlik" inputMode="decimal" value={q.sezgirlik} onChange={(e) => ozgartir(i, { sezgirlik: e.target.value })} />
            <Button type="button" size="icon" variant="ghost" aria-label="O'chirish" onClick={() => setQatorlar(qatorlar.filter((_, j) => j !== i))}>
              <Trash2 className="w-4 h-4" />
            </Button>
          </div>
        ))}
        <Button
          type="button"
          size="sm"
          variant="outline"
          onClick={() => setQatorlar([...qatorlar, { nomi: "", qiymat: "", taqsimot: "tekis", k: "", sezgirlik: "1" }])}
        >
          <Plus className="w-3.5 h-3.5 mr-1" /> Manba qo'shish
        </Button>
      </div>

      {natija.ok ? (
        <div className="space-y-3">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-xs text-[color:var(--c-6e6e73)]">
                  <th className="py-1 pr-3 font-medium">Manba</th>
                  <th className="py-1 pr-3 font-medium">uᵢ, {birlik}</th>
                  <th className="py-1 font-medium">Ulushi (uᵢ² bo'yicha)</th>
                </tr>
              </thead>
              <tbody>
                {natija.r.qatorlar.map((q, i) => (
                  <tr key={i} className="border-t border-[color:var(--c-e5e5ea)]">
                    <td className="py-1.5 pr-3">{q.nomi}</td>
                    <td className="py-1.5 pr-3 tabular-nums">{chiroyli(q.u, 4)}</td>
                    <td className="py-1.5">
                      <div className="flex items-center gap-2">
                        <div className="h-2 rounded bg-[color:var(--c-0071e3)]" style={{ width: `${Math.max(2, q.ulush)}px`, maxWidth: "100px" }} />
                        <span className="tabular-nums">{chiroyli(q.ulush, 3)} %</span>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="grid sm:grid-cols-2 gap-3">
            <Natija nomi="Yig'ma standart noaniqlik u_c" qiymat={`${chiroyli(natija.r.uc, 4)} ${birlik}`} />
            <Natija nomi={`Kengaytirilgan noaniqlik U (k = ${chiroyli(natija.r.k, 3)})`} qiymat={`±${chiroyli(natija.r.U, 3)} ${birlik}`} />
          </div>
        </div>
      ) : (
        <p className="text-sm text-[color:var(--c-c0392b)]">{natija.xato}</p>
      )}

      <Manba>
        JCGM 100:2008 (GUM): to'g'ri burchakli taqsimotda u = a/√3 (4.3.7), uchburchakda a/√6 (4.3.9), A turi u = s/√n (4.2.3), yig'ma
        noaniqlik u_c = √Σ(cᵢ·uᵢ)² korrelyatsiyasiz holat uchun (5.1.2), U = k·u_c (6.2.1). U-shakl (arksinus) taqsimot uchun a/√2:
        EA-4/02 M. k = 2 taxminan 95 % ishonchlilikka faqat erkinlik darajalari soni yetarlicha katta bo'lganda mos keladi (GUM 6.3.3, G ilova).
        Bu hisob korrelyatsiyalangan kirish kattaliklarini hisobga olmaydi.
      </Manba>
    </Panel>
  );
}

const BOSIM_BIRLIKLARI = Object.keys(BOSIM_PA) as BosimBirligi[];
const HARORAT_BIRLIKLARI: HaroratBirligi[] = ["°C", "K", "°F"];

function Birliklar() {
  const [bosim, setBosim] = useState("1");
  const [bosimDan, setBosimDan] = useState<BosimBirligi>("kgf/cm²");
  const [har, setHar] = useState("20");
  const [harDan, setHarDan] = useState<HaroratBirligi>("°C");
  const p = son(bosim);
  const h = son(har);

  return (
    <Panel>
      <div className="space-y-3">
        <h2 className="text-sm font-semibold text-[color:var(--c-1d1d1f)]">Bosim</h2>
        <div className="flex gap-2 max-w-sm">
          <Input aria-label="Bosim qiymati" inputMode="decimal" value={bosim} onChange={(e) => setBosim(e.target.value)} />
          <select aria-label="Bosim birligi" className="h-9 rounded-md border border-[color:var(--c-e5e5ea)] bg-transparent px-2 text-sm" value={bosimDan} onChange={(e) => setBosimDan(e.target.value as BosimBirligi)}>
            {BOSIM_BIRLIKLARI.map((b) => (
              <option key={b} value={b}>
                {b}
              </option>
            ))}
          </select>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
          {BOSIM_BIRLIKLARI.filter((b) => b !== bosimDan).map((b) => (
            <Natija key={b} nomi={b} qiymat={Number.isFinite(p) ? chiroyli(bosimniOzgartir(p, bosimDan, b), 7) : "—"} />
          ))}
        </div>
      </div>

      <div className="space-y-3">
        <h2 className="text-sm font-semibold text-[color:var(--c-1d1d1f)]">Harorat</h2>
        <div className="flex gap-2 max-w-sm">
          <Input aria-label="Harorat qiymati" inputMode="decimal" value={har} onChange={(e) => setHar(e.target.value)} />
          <select aria-label="Harorat birligi" className="h-9 rounded-md border border-[color:var(--c-e5e5ea)] bg-transparent px-2 text-sm" value={harDan} onChange={(e) => setHarDan(e.target.value as HaroratBirligi)}>
            {HARORAT_BIRLIKLARI.map((b) => (
              <option key={b} value={b}>
                {b}
              </option>
            ))}
          </select>
        </div>
        <div className="grid grid-cols-2 gap-2 max-w-sm">
          {HARORAT_BIRLIKLARI.filter((b) => b !== harDan).map((b) => (
            <Natija key={b} nomi={b} qiymat={Number.isFinite(h) ? chiroyli(haroratniOzgartir(h, harDan, b), 7) : "—"} />
          ))}
        </div>
      </div>

      <Manba>
        Koeffitsientlar: NIST SP 811 (2008), B ilova va ISO 80000-4. 1 bar = 10⁵ Pa; 1 kgf/cm² = 98 066,5 Pa; 1 atm = 101 325 Pa; 1 mmHg
        (shartli) = 133,322 387 415 Pa; 1 mmH₂O (shartli) = 9,806 65 Pa; 1 psi ≈ 6 894,757 Pa. T (K) = t (°C) + 273,15.
      </Manba>
    </Panel>
  );
}

export default function HisoblagichlarPage() {
  const search = useSearch();
  const [, setLocation] = useLocation();
  const b = new URLSearchParams(search).get("b");
  const bolim: Bolim = BOLIMLAR.some((x) => x.kalit === b) ? (b as Bolim) : "tok";

  return (
    <div className="max-w-5xl space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-[color:var(--c-1d1d1f)]">Hisoblagichlar</h1>
        <p className="text-sm text-[color:var(--c-6e6e73)] mt-1">
          Qiyoslash va kalibrlashda kerak bo'ladigan tezkor hisoblar. Har bir hisob ostida formula manbasi ko'rsatilgan. Natijalar
          saqlanmaydi.
        </p>
      </div>
      <div className="flex flex-wrap gap-2">
        {BOLIMLAR.map((x) => (
          <button
            key={x.kalit}
            type="button"
            onClick={() => setLocation(`/hisoblagichlar?b=${x.kalit}`)}
            className={cn(
              "px-3 py-1.5 rounded-full text-sm",
              bolim === x.kalit
                ? "bg-[color:var(--c-0071e3)] text-white"
                : "bg-[color:var(--c-f5f5f7)] text-[color:var(--c-1d1d1f)] hover:bg-[color:var(--c-e5e5ea)]",
            )}
          >
            {x.nomi}
          </button>
        ))}
      </div>
      {(bolim === "tok" || bolim === "pt100") && <Ogohlantirish />}
      {bolim === "tok" && <TokSignal />}
      {bolim === "pt100" && <Pt100 />}
      {bolim === "noaniqlik" && <Noaniqlik />}
      {bolim === "birliklar" && <Birliklar />}
    </div>
  );
}
