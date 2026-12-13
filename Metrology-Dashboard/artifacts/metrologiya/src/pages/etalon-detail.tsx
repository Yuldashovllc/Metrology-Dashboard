import { useEffect, useState, type FormEvent } from "react";
import { Link, useParams } from "wouter";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { AlertTriangle, Archive, ArrowLeft, Loader2, RotateCcw, Trash2 } from "lucide-react";
import { useAuth } from "@/lib/auth";
import { useToast } from "@/hooks/use-toast";
import { addMonthsYmd, formatDateUz, HOLAT_NOMI } from "@/lib/utils";
import { OgohlantirishSababi } from "@/components/asbob-qiyoslash";
import {
  apiJson,
  ApiXato,
  EtalonKartaMaydonlari,
  etalonniFormaga,
  EtalonStatusBadge,
  formaniApiga,
  INPUT,
  KARTA,
  LABEL,
  refreshEtalonlar,
  Tasdiq,
  TUGMA,
  TUGMA_OQ,
  YaroqlilikBelgisi,
  type Etalon,
  type EtalonFoydalanish,
  type EtalonQiyoslash,
} from "@/lib/etalonlar";

const XAVF_TUGMA =
  "inline-flex items-center justify-center gap-2 px-4 py-2 bg-[color:var(--c-fee2e2)] text-[color:var(--c-c0392b)] rounded-lg text-sm font-medium hover:bg-[color:var(--c-fee2e2)]/80 transition-colors disabled:opacity-50";

function xatoMatni(err: unknown, zaxira: string) {
  return err instanceof ApiXato ? err.message : zaxira;
}

export default function EtalonDetailPage() {
  const { id } = useParams();
  const { isAdmin } = useAuth();
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const { data: etalon, isLoading, error } = useQuery({
    queryKey: ["etalon", id],
    queryFn: () => apiJson<Etalon>(`/api/etalonlar/${id}`),
  });
  const { data: yozuvlar = [] } = useQuery({
    queryKey: ["etalon-qiyoslashlar", id],
    queryFn: () => apiJson<EtalonQiyoslash[]>(`/api/etalonlar/${id}/qiyoslashlar`),
  });
  const { data: foydalanish } = useQuery({
    queryKey: ["etalon-foydalanish", id],
    queryFn: () => apiJson<EtalonFoydalanish>(`/api/etalonlar/${id}/foydalanish`),
  });

  const [karta, setKarta] = useState(etalonniFormaga());
  const [band, setBand] = useState(false);
  useEffect(() => {
    if (etalon) setKarta(etalonniFormaga(etalon));
  }, [etalon]);

  // Yangi qiyoslash natijasi formasi
  const [sana, setSana] = useState("");
  const [natija, setNatija] = useState<"yaroqli" | "yaroqsiz">("yaroqli");
  const [muddat, setMuddat] = useState("");
  const [guvohnoma, setGuvohnoma] = useState("");
  const [tashkilot, setTashkilot] = useState("");
  const [izoh, setIzoh] = useState("");

  if (isLoading) {
    return (
      <div className="flex h-60 items-center justify-center">
        <Loader2 className="h-6 w-6 animate-spin text-[color:var(--c-6e6e73)]" />
      </div>
    );
  }
  if (error || !etalon) {
    return (
      <div className="max-w-3xl mx-auto space-y-4">
        <Link href="/etalonlar" className="inline-flex items-center gap-2 text-sm text-[color:var(--c-0071e3)] hover:underline">
          <ArrowLeft className="w-4 h-4" /> Etalonlar
        </Link>
        <p className="text-sm text-[color:var(--c-6e6e73)]">{xatoMatni(error, "Etalon topilmadi.")}</p>
      </div>
    );
  }

  const arxivda = etalon.holat === "hisobdan_chiqarilgan";
  const tahrir = isAdmin && !arxivda;
  const mpi = etalon.mpiOy ?? 0;
  const taklifMuddat = natija === "yaroqli" && sana && mpi > 0 ? addMonthsYmd(sana, mpi) : "";
  const items = foydalanish?.items ?? [];
  const shubhaliDan = foydalanish?.shubhaliDan ?? null;
  const shubhaliSoni = shubhaliDan ? items.filter((i) => i.qiyoslashSanasi >= shubhaliDan).length : 0;
  const yaroqsizEdiSoni = items.filter((i) => !i.yaroqliEdi).length;

  async function amal(fn: () => Promise<unknown>, muvaffaqiyat: string, zaxira: string) {
    setBand(true);
    try {
      await fn();
      await refreshEtalonlar(queryClient);
      toast({ title: muvaffaqiyat });
      return true;
    } catch (err) {
      toast({ title: "Xatolik", description: xatoMatni(err, zaxira), variant: "destructive" });
      return false;
    } finally {
      setBand(false);
    }
  }

  async function kartaniSaqla(e: FormEvent) {
    e.preventDefault();
    await amal(
      () => apiJson(`/api/etalonlar/${id}`, { method: "PATCH", json: formaniApiga(karta) }),
      "Etalon kartasi saqlandi",
      "Saqlashda xatolik yuz berdi.",
    );
  }

  async function yozuvQosh(e: FormEvent) {
    e.preventDefault();
    const ok = await amal(
      () =>
        apiJson(`/api/etalonlar/${id}/qiyoslashlar`, {
          json: {
            sana,
            natija,
            amalQilishMuddati: natija === "yaroqli" ? muddat || null : null,
            guvohnomaRaqami: guvohnoma.trim() || null,
            tashkilot: tashkilot.trim() || null,
            izoh: izoh.trim() || null,
          },
        }),
      natija === "yaroqli" ? "Qiyoslash natijasi qo'shildi" : "Etalon yaroqsiz deb belgilandi",
      "Yozuvni saqlashda xatolik yuz berdi.",
    );
    if (ok) {
      setSana("");
      setMuddat("");
      setGuvohnoma("");
      setTashkilot("");
      setIzoh("");
      setNatija("yaroqli");
    }
  }

  return (
    <div className="max-w-6xl mx-auto space-y-6 font-sans">
      <Link href="/etalonlar" className="inline-flex items-center gap-2 text-sm text-[color:var(--c-0071e3)] hover:underline">
        <ArrowLeft className="w-4 h-4" /> Etalonlar
      </Link>

      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-[color:var(--c-1d1d1f)]">{etalon.nomi}</h1>
          <p className="text-sm font-mono text-[color:var(--c-6e6e73)] mt-1">SN: {etalon.zavodRaqami}</p>
        </div>
        <div className="flex flex-col items-start sm:items-end gap-1">
          {arxivda ? (
            <span className="text-sm text-[color:var(--c-6e6e73)]">Hisobdan chiqarilgan</span>
          ) : (
            <EtalonStatusBadge status={etalon.status} qolganKun={etalon.qolganKun} />
          )}
          <span className="text-sm text-[color:var(--c-6e6e73)]">
            Amal qiladi: <span className="font-mono text-[color:var(--c-1d1d1f)]">{formatDateUz(etalon.keyingiQiyoslov)}</span>
          </span>
          {etalon.holat === "tamirda" && <span className="text-xs text-[color:var(--c-b45309)]">{HOLAT_NOMI.tamirda}</span>}
        </div>
      </div>

      {shubhaliDan && (
        <div className="rounded-xl bg-[color:var(--c-fee2e2)] p-4 flex gap-3 text-sm text-[color:var(--c-c0392b)]">
          <AlertTriangle className="w-5 h-5 flex-shrink-0" />
          <p>
            Etalon oxirgi qiyoslashda yaroqsiz deb topilgan. {formatDateUz(shubhaliDan)} dan beri u bilan {shubhaliSoni} ta asbob qiyoslangan.
            Bu natijalar qayta ko'rib chiqilishi kerak (ISO/IEC 17025:2017, 6.4.9 va 7.10 bandlari).
          </p>
        </div>
      )}

      {/* Karta */}
      <form onSubmit={kartaniSaqla} className={`${KARTA} p-6 space-y-6`}>
        <h2 className="font-semibold text-[color:var(--c-1d1d1f)]">Etalon kartasi</h2>
        <EtalonKartaMaydonlari qiymat={karta} ozgartir={setKarta} disabled={!tahrir || band} />
        {isAdmin && (
          <div className="flex flex-col-reverse sm:flex-row justify-between gap-3 pt-4 border-t border-[color:var(--c-e5e5ea)]">
            {arxivda ? (
              <button
                type="button"
                disabled={band}
                onClick={() => amal(() => apiJson(`/api/etalonlar/${id}/restore`, { method: "POST" }), "Etalon qayta tiklandi", "Tiklashda xatolik.")}
                className={TUGMA_OQ}
              >
                <RotateCcw className="w-4 h-4" /> Qayta tiklash
              </button>
            ) : (
              <Tasdiq
                tugma={
                  <button type="button" disabled={band} className={XAVF_TUGMA}>
                    <Archive className="w-4 h-4" /> Hisobdan chiqarish
                  </button>
                }
                sarlavha="Etalonni hisobdan chiqarasizmi?"
                matn="Etalon ro'yxatdan olinadi va asbob qiyoslashida tanlab bo'lmaydi. Kartasi, qiyoslash yozuvlari va u bilan qiyoslangan asboblar ro'yxati saqlanadi. Keyin qayta tiklash mumkin."
                ha="Ha, hisobdan chiqarish"
                onHa={() => amal(() => apiJson(`/api/etalonlar/${id}`, { method: "DELETE" }), "Etalon hisobdan chiqarildi", "Xatolik yuz berdi.")}
              />
            )}
            {tahrir && (
              <button type="submit" disabled={band} className={TUGMA}>
                {band && <Loader2 className="w-4 h-4 animate-spin" />} Kartani saqlash
              </button>
            )}
          </div>
        )}
      </form>

      {/* Etalonning qiyoslash yozuvlari */}
      <section className={`${KARTA} p-6 space-y-4`}>
        <div>
          <h2 className="font-semibold text-[color:var(--c-1d1d1f)]">Etalonning qiyoslash tarixi</h2>
          <p className="text-sm text-[color:var(--c-6e6e73)] mt-1">
            Har bir guvohnoma va uning amal qilish muddati. Asbob qiyoslangan kuni etalon yaroqli bo'lganmi, shu yozuvlardan hisoblanadi.
          </p>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-xs uppercase tracking-wide text-[color:var(--c-6e6e73)] border-b border-[color:var(--c-f5f5f7)]">
                <th className="py-2 pr-4 font-medium">Sana</th>
                <th className="py-2 pr-4 font-medium">Natija</th>
                <th className="py-2 pr-4 font-medium">Amal qiladi</th>
                <th className="py-2 pr-4 font-medium">Guvohnoma</th>
                <th className="py-2 pr-4 font-medium">Tashkilot</th>
                <th className="py-2 pr-4 font-medium">Izoh</th>
                {tahrir && <th className="py-2" />}
              </tr>
            </thead>
            <tbody className="divide-y divide-[color:var(--c-f5f5f7)]">
              {yozuvlar.map((y) => (
                <tr key={y.id}>
                  <td className="py-2 pr-4 font-mono whitespace-nowrap">{formatDateUz(y.sana)}</td>
                  <td className="py-2 pr-4">
                    {y.natija === "yaroqli" ? (
                      <span className="text-[color:var(--c-1a7f37)]">Yaroqli</span>
                    ) : (
                      <span className="text-[color:var(--c-c0392b)] font-medium">Yaroqsiz</span>
                    )}
                  </td>
                  <td className="py-2 pr-4 font-mono whitespace-nowrap">{y.amalQilishMuddati ? formatDateUz(y.amalQilishMuddati) : "—"}</td>
                  <td className="py-2 pr-4 font-mono">{y.guvohnomaRaqami ?? "—"}</td>
                  <td className="py-2 pr-4">{y.tashkilot ?? "—"}</td>
                  <td className="py-2 pr-4 text-[color:var(--c-6e6e73)]">
                    {y.izoh ?? ""}
                    {y.changedBy && <span className="block text-xs">{y.changedBy}</span>}
                  </td>
                  {tahrir && (
                    <td className="py-2 text-right">
                      {yozuvlar.length > 1 && (
                        <Tasdiq
                          tugma={
                            <button type="button" disabled={band} aria-label="Yozuvni o'chirish" className="p-1.5 rounded-md text-[color:var(--c-6e6e73)] hover:text-[color:var(--c-c0392b)] hover:bg-[color:var(--c-fee2e2)]">
                              <Trash2 className="w-4 h-4" />
                            </button>
                          }
                          sarlavha="Yozuvni o'chirasizmi?"
                          matn="Faqat xato kiritilgan yozuvni o'chiring. Etalon muddati va asboblar qiyoslangan kuni etalon yaroqli bo'lgani qolgan yozuvlardan qayta hisoblanadi."
                          ha="Ha, o'chirish"
                          onHa={() =>
                            amal(() => apiJson(`/api/etalonlar/${id}/qiyoslashlar/${y.id}`, { method: "DELETE" }), "Yozuv o'chirildi", "O'chirishda xatolik.")
                          }
                        />
                      )}
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {tahrir && (
          <form onSubmit={yozuvQosh} className="pt-4 border-t border-[color:var(--c-e5e5ea)] space-y-4">
            <h3 className="text-sm font-semibold text-[color:var(--c-1d1d1f)]">Yangi qiyoslash natijasi</h3>
            <fieldset disabled={band} className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <label className="space-y-2 block">
                <span className={LABEL}>Qiyoslash sanasi *</span>
                <input type="date" required value={sana} onChange={(e) => setSana(e.target.value)} className={INPUT} />
              </label>
              <label className="space-y-2 block">
                <span className={LABEL}>Natija</span>
                <select value={natija} onChange={(e) => setNatija(e.target.value as "yaroqli" | "yaroqsiz")} className={INPUT}>
                  <option value="yaroqli">Yaroqli</option>
                  <option value="yaroqsiz">Yaroqsiz</option>
                </select>
              </label>
              {natija === "yaroqli" ? (
                <label className="space-y-2 block">
                  <span className={LABEL}>Amal qilish muddati{taklifMuddat ? "" : " *"}</span>
                  <input type="date" required={!taklifMuddat} value={muddat} onChange={(e) => setMuddat(e.target.value)} className={INPUT} />
                  {taklifMuddat && !muddat && <span className="text-xs text-[color:var(--c-6e6e73)] block">Bo'sh qoldirilsa MPI bo'yicha: {taklifMuddat}</span>}
                </label>
              ) : (
                <p className="text-xs text-[color:var(--c-c0392b)] self-end pb-2">
                  Yaroqsiz natija oldingi guvohnomaning qolgan muddatini bekor qiladi. Shu sanadan boshlab etalon asbob qiyoslashida ogohlantirish bilan chiqadi.
                </p>
              )}
              <label className="space-y-2 block">
                <span className={LABEL}>{natija === "yaroqli" ? "Guvohnoma raqami" : "Yaroqsizlik haqida bildirishnoma raqami"}</span>
                <input type="text" maxLength={200} value={guvohnoma} onChange={(e) => setGuvohnoma(e.target.value)} className={`${INPUT} font-mono`} />
              </label>
              <label className="space-y-2 block">
                <span className={LABEL}>Qiyoslagan tashkilot</span>
                <input type="text" maxLength={200} value={tashkilot} onChange={(e) => setTashkilot(e.target.value)} className={INPUT} />
              </label>
              <label className="space-y-2 block">
                <span className={LABEL}>Izoh</span>
                <input type="text" maxLength={1000} value={izoh} onChange={(e) => setIzoh(e.target.value)} className={INPUT} />
              </label>
            </fieldset>
            <div className="flex justify-end">
              <button type="submit" disabled={band} className={natija === "yaroqli" ? TUGMA : XAVF_TUGMA}>
                {band && <Loader2 className="w-4 h-4 animate-spin" />}
                {natija === "yaroqli" ? "Natijani qo'shish" : "Yaroqsiz deb belgilash"}
              </button>
            </div>
          </form>
        )}
      </section>

      {/* Kuzatuvchanlik */}
      <section className={`${KARTA} p-6 space-y-4`}>
        <div>
          <h2 className="font-semibold text-[color:var(--c-1d1d1f)]">Shu etalon bilan qiyoslangan asboblar</h2>
          <p className="text-sm text-[color:var(--c-6e6e73)] mt-1">
            O'lchov kuzatuvchanligi (ISO/IEC 17025:2017, 6.5 bandi): qaysi ishchi asbob qachon shu etalon bilan qiyoslangan.
            {yaroqsizEdiSoni > 0 && ` ${yaroqsizEdiSoni} ta qiyoslashda etalon o'sha kuni yaroqsiz bo'lgan.`}
          </p>
        </div>
        {items.length === 0 ? (
          <p className="text-sm text-[color:var(--c-6e6e73)]">
            Hali birorta asbob qiyoslashiga bog'lanmagan. Asbob sahifasida "Qiyoslashni qayd etish" orqali bog'lanadi.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-xs uppercase tracking-wide text-[color:var(--c-6e6e73)] border-b border-[color:var(--c-f5f5f7)]">
                  <th className="py-2 pr-4 font-medium">Qiyoslash sanasi</th>
                  <th className="py-2 pr-4 font-medium">Asbob</th>
                  <th className="py-2 pr-4 font-medium">Sex</th>
                  <th className="py-2 pr-4 font-medium">Etalon o'sha kuni</th>
                  <th className="py-2 pr-4 font-medium">Kim kiritgan</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[color:var(--c-f5f5f7)]">
                {items.map((i) => {
                  const shubhali = !!shubhaliDan && i.qiyoslashSanasi >= shubhaliDan;
                  return (
                    <tr key={i.historyId} className={shubhali ? "bg-[color:var(--c-fee2e2)]/40" : undefined}>
                      <td className="py-2 pr-4 font-mono whitespace-nowrap">{formatDateUz(i.qiyoslashSanasi)}</td>
                      <td className="py-2 pr-4">
                        <Link href={`/instruments/${i.instrumentId}`} className="text-[color:var(--c-0071e3)] hover:underline">
                          {i.nomi}
                        </Link>
                        <span className="block text-xs font-mono text-[color:var(--c-6e6e73)]">SN: {i.zavodRaqami}</span>
                      </td>
                      <td className="py-2 pr-4">{i.sex}</td>
                      <td className="py-2 pr-4">
                        <YaroqlilikBelgisi yaroqli={i.yaroqliEdi} />
                        {shubhali && i.yaroqliEdi && <span className="block text-xs text-[color:var(--c-c0392b)] mt-1">Qayta ko'rib chiqing</span>}
                        {i.ogohlantirishSababi && <OgohlantirishSababi sabab={i.ogohlantirishSababi} />}
                      </td>
                      <td className="py-2 pr-4 text-[color:var(--c-6e6e73)]">{i.changedBy ?? "—"}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}

