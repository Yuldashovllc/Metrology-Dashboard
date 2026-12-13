import { useState, type FormEvent } from "react";
import { Link, useLocation } from "wouter";
import { useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, Loader2 } from "lucide-react";
import { useAuth } from "@/lib/auth";
import { useToast } from "@/hooks/use-toast";
import { addMonthsYmd } from "@/lib/utils";
import {
  apiJson,
  ApiXato,
  EtalonKartaMaydonlari,
  etalonniFormaga,
  formaniApiga,
  INPUT,
  KARTA,
  LABEL,
  refreshEtalonlar,
  TUGMA,
  TUGMA_OQ,
  type Etalon,
} from "@/lib/etalonlar";

// Yangi etalon: karta va birinchi (amaldagi) qiyoslash guvohnomasi.
export default function EtalonFormPage() {
  const { isAdmin } = useAuth();
  const [, setLocation] = useLocation();
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const [karta, setKarta] = useState(etalonniFormaga());
  const [sana, setSana] = useState("");
  const [muddat, setMuddat] = useState("");
  const [guvohnoma, setGuvohnoma] = useState("");
  const [tashkilot, setTashkilot] = useState("");
  const [saqlanmoqda, setSaqlanmoqda] = useState(false);

  if (!isAdmin) {
    return <div className="max-w-3xl mx-auto text-sm text-[color:var(--c-6e6e73)]">Etalon qo'shish faqat bo'lim xodimiga ruxsat etilgan.</div>;
  }

  const mpi = Number(karta.mpiOy);
  const taklifMuddat = sana && Number.isInteger(mpi) && mpi > 0 ? addMonthsYmd(sana, mpi) : "";

  async function saqla(e: FormEvent) {
    e.preventDefault();
    setSaqlanmoqda(true);
    try {
      const yangi = await apiJson<Etalon>("/api/etalonlar", {
        json: {
          ...formaniApiga(karta),
          sana,
          amalQilishMuddati: muddat || null,
          guvohnomaRaqami: guvohnoma.trim() || null,
          tashkilot: tashkilot.trim() || null,
        },
      });
      await refreshEtalonlar(queryClient);
      toast({ title: "Etalon qo'shildi", description: yangi.nomi });
      setLocation(`/etalonlar/${yangi.id}`);
    } catch (err) {
      toast({ title: "Xatolik", description: err instanceof ApiXato ? err.message : "Saqlashda xatolik yuz berdi.", variant: "destructive" });
    } finally {
      setSaqlanmoqda(false);
    }
  }

  return (
    <div className="max-w-4xl mx-auto space-y-6 font-sans">
      <Link href="/etalonlar" className="inline-flex items-center gap-2 text-sm text-[color:var(--c-0071e3)] hover:underline">
        <ArrowLeft className="w-4 h-4" /> Etalonlar
      </Link>
      <h1 className="text-2xl font-semibold tracking-tight text-[color:var(--c-1d1d1f)]">Yangi etalon</h1>

      <form onSubmit={saqla} className="space-y-6">
        <section className={`${KARTA} p-6 space-y-4`}>
          <h2 className="font-semibold text-[color:var(--c-1d1d1f)]">Etalon kartasi</h2>
          <EtalonKartaMaydonlari qiymat={karta} ozgartir={setKarta} disabled={saqlanmoqda} />
        </section>

        <section className={`${KARTA} p-6 space-y-4`}>
          <div>
            <h2 className="font-semibold text-[color:var(--c-1d1d1f)]">Amaldagi qiyoslash guvohnomasi</h2>
            <p className="text-sm text-[color:var(--c-6e6e73)] mt-1">
              Etalon qachon qiyoslangani va guvohnoma qachongacha amal qilishi. Keyingi qiyoslashlar etalon sahifasida qo'shiladi.
            </p>
          </div>
          <fieldset disabled={saqlanmoqda} className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <label className="space-y-2 block">
              <span className={LABEL}>Qiyoslash sanasi *</span>
              <input type="date" required value={sana} onChange={(e) => setSana(e.target.value)} className={INPUT} />
            </label>
            <label className="space-y-2 block">
              <span className={LABEL}>Amal qilish muddati{taklifMuddat ? "" : " *"}</span>
              <input
                type="date"
                required={!taklifMuddat}
                value={muddat}
                onChange={(e) => setMuddat(e.target.value)}
                className={INPUT}
              />
              {taklifMuddat && !muddat && (
                <span className="text-xs text-[color:var(--c-6e6e73)] block">Bo'sh qoldirilsa MPI bo'yicha: {taklifMuddat}</span>
              )}
            </label>
            <label className="space-y-2 block">
              <span className={LABEL}>Guvohnoma raqami</span>
              <input type="text" maxLength={200} value={guvohnoma} onChange={(e) => setGuvohnoma(e.target.value)} className={`${INPUT} font-mono`} />
            </label>
            <label className="space-y-2 block">
              <span className={LABEL}>Qiyoslagan tashkilot</span>
              <input type="text" maxLength={200} value={tashkilot} onChange={(e) => setTashkilot(e.target.value)} className={INPUT} />
            </label>
          </fieldset>
        </section>

        <div className="flex justify-end gap-3">
          <Link href="/etalonlar" className={TUGMA_OQ}>
            Bekor qilish
          </Link>
          <button type="submit" disabled={saqlanmoqda} className={TUGMA}>
            {saqlanmoqda && <Loader2 className="w-4 h-4 animate-spin" />} Saqlash
          </button>
        </div>
      </form>
    </div>
  );
}
