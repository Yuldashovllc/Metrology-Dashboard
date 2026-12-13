import { useState, type FormEvent } from "react";
import { Link } from "wouter";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { AlertTriangle, CheckCircle2, Loader2, Ruler } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { addMonthsYmd, refreshInstruments } from "@/lib/utils";
import {
  apiJson,
  ApiXato,
  INPUT,
  LABEL,
  MIN_SABAB,
  refreshEtalonlar,
  TUGMA,
  TUGMA_OQ,
  YaroqlilikBelgisi,
  type AsbobEtaloni,
  type Etalon,
} from "@/lib/etalonlar";

type Ogohlantirish = { etalonId: number; nomi: string; zavodRaqami: string };

function bugun() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

/** Asbob tarixidagi har bir qiyoslashda ishlatilgan etalonlar (historyId bo'yicha). */
export function useAsbobEtalonlari(instrumentId: number) {
  return useQuery({
    queryKey: ["etalon-asbob", instrumentId],
    queryFn: () => apiJson<AsbobEtaloni[]>(`/api/instruments/${instrumentId}/etalonlar`),
    enabled: instrumentId > 0,
  });
}

/** Tarix yozuvi ostida: qaysi etalon bilan qiyoslangan va o'sha kuni yaroqli bo'lganmi. */
export function TarixEtalonlari({ etalonlar }: { etalonlar: AsbobEtaloni[] }) {
  if (etalonlar.length === 0) return null;
  const sabab = etalonlar.find((e) => e.ogohlantirishSababi)?.ogohlantirishSababi;
  return (
    <>
    <div className="mt-1 flex flex-wrap items-center gap-2">
      <Ruler className="w-3 h-3 text-[color:var(--c-6e6e73)]" />
      {etalonlar.map((e) => (
        <span key={e.etalonId} className="inline-flex items-center gap-1.5 text-xs">
          <Link href={`/etalonlar/${e.etalonId}`} className="text-[color:var(--c-0071e3)] hover:underline">
            {e.nomi} ({e.zavodRaqami})
          </Link>
          {!e.yaroqliEdi && <YaroqlilikBelgisi yaroqli={false} />}
        </span>
      ))}
    </div>
    {sabab && <OgohlantirishSababi sabab={sabab} />}
    </>
  );
}

/** Yaroqsiz etalon bilan saqlangan qiyoslash belgisi va yozilgan sabab. */
export function OgohlantirishSababi({ sabab }: { sabab: string }) {
  return (
    <p className="mt-1 flex gap-1.5 text-xs text-[color:var(--c-c0392b)]">
      <AlertTriangle className="w-3.5 h-3.5 flex-shrink-0 mt-px" />
      <span>
        <span className="font-medium">Yaroqsiz etalon bilan saqlangan.</span> Sabab: {sabab}
      </span>
    </p>
  );
}

/**
 * Asbob qiyoslanganini qayd etish: sana, keyingi muddat, guvohnoma va
 * ishlatilgan etalonlar. Etalon o'sha kuni yaroqli bo'lmasa, server
 * ogohlantiradi va foydalanuvchi tasdiqlagandagina saqlanadi.
 */
export function AsbobQiyoslash({
  instrumentId,
  mpiOy,
  oxirgiQiyoslov,
  tashkilot: eskiTashkilot,
}: {
  instrumentId: number;
  mpiOy: number | null | undefined;
  oxirgiQiyoslov: string | null | undefined;
  tashkilot: string | null | undefined;
}) {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const [ochiq, setOchiq] = useState(false);
  const [sana, setSana] = useState(bugun());
  const [keyingi, setKeyingi] = useState("");
  const [guvohnoma, setGuvohnoma] = useState("");
  const [tashkilot, setTashkilot] = useState(eskiTashkilot ?? "");
  const [izoh, setIzoh] = useState("");
  const [tanlangan, setTanlangan] = useState<number[]>([]);
  const [ogohlantirishlar, setOgohlantirishlar] = useState<Ogohlantirish[]>([]);
  const [tasdiq, setTasdiq] = useState(false);
  const [sabab, setSabab] = useState("");
  const [band, setBand] = useState(false);
  const sababYetarli = sabab.trim().length >= MIN_SABAB;

  const sanaTogri = /^\d{4}-\d{2}-\d{2}$/.test(sana);
  const { data: etalonlar = [], isLoading } = useQuery({
    queryKey: ["etalonlar-sana", sana],
    queryFn: () => apiJson<Etalon[]>(`/api/etalonlar?sana=${sana}`),
    enabled: ochiq && sanaTogri,
  });

  const taklif = sanaTogri && mpiOy ? addMonthsYmd(sana, mpiOy) : "";

  function almashtir(id: number) {
    setTanlangan((t) => (t.includes(id) ? t.filter((x) => x !== id) : [...t, id]));
    setOgohlantirishlar([]);
    setTasdiq(false);
  }

  function yop() {
    setOchiq(false);
    setOgohlantirishlar([]);
    setTasdiq(false);
  }

  async function saqla(e: FormEvent) {
    e.preventDefault();
    setBand(true);
    try {
      await apiJson(`/api/instruments/${instrumentId}/qiyoslash`, {
        json: {
          sana,
          keyingiQiyoslov: keyingi || null,
          guvohnomaRaqami: guvohnoma.trim() || null,
          tashkilot: tashkilot.trim() || null,
          izoh: izoh.trim() || null,
          etalonIds: tanlangan,
          ogohlantirishniTasdiqlash: tasdiq,
          ogohlantirishSababi: tasdiq ? sabab.trim() : null,
        },
      });
      await Promise.all([refreshInstruments(queryClient), refreshEtalonlar(queryClient)]);
      toast({ title: "Qiyoslash qayd etildi" });
      setGuvohnoma("");
      setIzoh("");
      setKeyingi("");
      setTanlangan([]);
      setSabab("");
      yop();
    } catch (err) {
      const body = err instanceof ApiXato ? (err.body as { ogohlantirishlar?: Ogohlantirish[] } | null) : null;
      if (err instanceof ApiXato && err.status === 409 && body?.ogohlantirishlar?.length) {
        setOgohlantirishlar(body.ogohlantirishlar);
        setTasdiq(false);
      } else {
        toast({ title: "Xatolik", description: err instanceof ApiXato ? err.message : "Saqlashda xatolik yuz berdi.", variant: "destructive" });
      }
    } finally {
      setBand(false);
    }
  }

  if (!ochiq) {
    return (
      <button type="button" onClick={() => setOchiq(true)} className={TUGMA}>
        <CheckCircle2 className="w-4 h-4" /> Qiyoslashni qayd etish
      </button>
    );
  }

  return (
    <form onSubmit={saqla} className="w-full space-y-5">
      <div>
        <h3 className="text-sm font-semibold text-[color:var(--c-1d1d1f)]">Qiyoslashni qayd etish</h3>
        <p className="text-xs text-[color:var(--c-6e6e73)] mt-1">
          Oxirgi va keyingi qiyoslov sanasi, guvohnoma yangilanadi va tarixga yoziladi. Ishlatilgan etalonlarni belgilang.
        </p>
      </div>
      <fieldset disabled={band} className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <label className="space-y-2 block">
          <span className={LABEL}>Qiyoslash sanasi *</span>
          <input
            type="date"
            required
            min={oxirgiQiyoslov ?? undefined}
            max={bugun()}
            value={sana}
            onChange={(e) => {
              setSana(e.target.value);
              setOgohlantirishlar([]);
              setTasdiq(false);
            }}
            className={INPUT}
          />
        </label>
        <label className="space-y-2 block">
          <span className={LABEL}>Keyingi qiyoslov{taklif ? "" : " *"}</span>
          <input type="date" required={!taklif} value={keyingi} onChange={(e) => setKeyingi(e.target.value)} className={INPUT} />
          {taklif && !keyingi && <span className="text-xs text-[color:var(--c-6e6e73)] block">Bo'sh qoldirilsa MPI bo'yicha: {taklif}</span>}
        </label>
        <label className="space-y-2 block">
          <span className={LABEL}>Guvohnoma raqami</span>
          <input type="text" maxLength={200} value={guvohnoma} onChange={(e) => setGuvohnoma(e.target.value)} className={`${INPUT} font-mono`} />
        </label>
        <label className="space-y-2 block">
          <span className={LABEL}>Qiyoslagan tashkilot</span>
          <input type="text" maxLength={200} value={tashkilot} onChange={(e) => setTashkilot(e.target.value)} className={INPUT} />
        </label>
        <label className="space-y-2 block md:col-span-2">
          <span className={LABEL}>Izoh</span>
          <input type="text" maxLength={1000} value={izoh} onChange={(e) => setIzoh(e.target.value)} className={INPUT} />
        </label>
      </fieldset>

      <div className="space-y-2">
        <span className={LABEL}>Ishlatilgan etalonlar</span>
        {isLoading ? (
          <Loader2 className="w-4 h-4 animate-spin text-[color:var(--c-6e6e73)]" />
        ) : etalonlar.length === 0 ? (
          <p className="text-sm text-[color:var(--c-6e6e73)]">
            Registrda etalon yo'q.{" "}
            <Link href="/etalonlar/yangi" className="text-[color:var(--c-0071e3)] hover:underline">
              Etalon qo'shish
            </Link>
          </p>
        ) : (
          <div className="max-h-60 overflow-y-auto rounded-lg border border-[color:var(--c-e5e5ea)] divide-y divide-[color:var(--c-f5f5f7)]">
            {etalonlar.map((e) => (
              <label key={e.id} className="flex items-center gap-3 px-3 py-2 text-sm cursor-pointer hover:bg-[color:var(--c-f5f5f7)]">
                <input type="checkbox" checked={tanlangan.includes(e.id)} onChange={() => almashtir(e.id)} disabled={band} />
                <span className="flex-1 min-w-0">
                  <span className="text-[color:var(--c-1d1d1f)]">{e.nomi}</span>
                  <span className="text-xs font-mono text-[color:var(--c-6e6e73)] ml-2">{e.zavodRaqami}</span>
                  {e.kattalik && <span className="text-xs text-[color:var(--c-6e6e73)] ml-2">{e.kattalik}</span>}
                </span>
                {e.yaroqliEdi !== undefined && <YaroqlilikBelgisi yaroqli={e.yaroqliEdi} />}
              </label>
            ))}
          </div>
        )}
      </div>

      {ogohlantirishlar.length > 0 && (
        <div className="rounded-lg bg-[color:var(--c-fee2e2)] p-4 space-y-3 text-sm text-[color:var(--c-c0392b)]">
          <p className="flex gap-2 font-medium">
            <AlertTriangle className="w-4 h-4 flex-shrink-0 mt-0.5" />
            Bu etalonlar {sana} kuni yaroqli bo'lmagan: {ogohlantirishlar.map((o) => `${o.nomi} (${o.zavodRaqami})`).join(", ")}.
          </p>
          <p className="text-xs">
            Muddati o'tgan etalon bilan qilingan qiyoslash natijasi kuzatuvchan hisoblanmaydi (ISO/IEC 17025:2017, 6.4.13 va 6.5 bandlari).
            Faqat eski yozuvni kiritayotgan bo'lsangiz yoki boshqa sababni bilsangiz saqlang. Yozuv qizil belgilanadi.
          </p>
          <label className="flex items-center gap-2 text-[color:var(--c-1d1d1f)]">
            <input type="checkbox" checked={tasdiq} onChange={(e) => setTasdiq(e.target.checked)} />
            Bilaman, baribir saqlansin
          </label>
          {tasdiq && (
            <label className="space-y-2 block">
              <span className={LABEL}>Sabab * (kamida {MIN_SABAB} belgi)</span>
              <textarea
                value={sabab}
                onChange={(e) => setSabab(e.target.value)}
                maxLength={1000}
                required
                placeholder="Masalan: 2025-yilgi qog'oz jurnaldan kiritildi"
                className={`${INPUT} resize-none h-20 py-3`}
              />
              <span className="text-xs block">Sabab yozuv bilan saqlanadi va tarixda, etalon sahifasida va "Etalonlar" ro'yxatida ko'rinadi.</span>
            </label>
          )}
        </div>
      )}

      <div className="flex justify-end gap-3">
        <button type="button" onClick={yop} disabled={band} className={TUGMA_OQ}>
          Bekor qilish
        </button>
        <button type="submit" disabled={band || (ogohlantirishlar.length > 0 && (!tasdiq || !sababYetarli))} className={TUGMA}>
          {band && <Loader2 className="w-4 h-4 animate-spin" />} Saqlash
        </button>
      </div>
    </form>
  );
}
