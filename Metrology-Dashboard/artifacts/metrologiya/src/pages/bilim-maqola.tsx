import { useState } from "react";
import { Link, useLocation, useParams } from "wouter";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, Loader2, Pencil, Printer, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/lib/auth";
import { formatDateUz } from "@/lib/utils";
import { MatnKorinish, Satr } from "@/lib/matn";
import { BILIM_KALIT, bilimApi, kategoriyaNomi, manbaQatorlari, useKategoriyalar, type Maqola } from "@/lib/bilim";

export default function BilimMaqolaPage() {
  const { id } = useParams<{ id: string }>();
  const { isAdmin } = useAuth();
  const { toast } = useToast();
  const [, setLocation] = useLocation();
  const queryClient = useQueryClient();
  const { data: kat } = useKategoriyalar();
  const [ochirish, setOchirish] = useState(false);

  const { data: m, isLoading, error } = useQuery({
    queryKey: [BILIM_KALIT, "maqola", id],
    queryFn: () => bilimApi<Maqola>(`/api/bilim/maqolalar/${id}`),
  });

  const arxivla = useMutation({
    mutationFn: () => bilimApi(`/api/bilim/maqolalar/${id}`, { method: "DELETE" }),
    onSuccess: () => {
      toast({ title: "Maqola arxivga o'tkazildi" });
      void queryClient.invalidateQueries({ queryKey: [BILIM_KALIT] });
      setLocation("/bilim");
    },
    onError: (e: Error) => toast({ title: "Arxivlab bo'lmadi", description: e.message, variant: "destructive" }),
  });

  if (isLoading) {
    return (
      <div className="flex items-center gap-2 text-sm text-[color:var(--c-6e6e73)]">
        <Loader2 className="w-4 h-4 animate-spin" /> Yuklanmoqda...
      </div>
    );
  }
  if (error || !m) {
    return (
      <div className="space-y-3">
        <p className="text-sm text-[color:var(--c-c0392b)]">{(error as Error | null)?.message ?? "Maqola topilmadi."}</p>
        <Link href="/bilim" className="text-sm text-[color:var(--c-0071e3)] hover:underline">
          Bilim bazasiga qaytish
        </Link>
      </div>
    );
  }

  const manbalar = manbaQatorlari(m.manbalar);

  return (
    <div className="max-w-3xl space-y-4">
      <div className="flex items-center justify-between gap-2 print:hidden">
        <Link href={`/bilim?kategoriya=${m.kategoriya}`} className="inline-flex items-center gap-1 text-sm text-[color:var(--c-0071e3)] hover:underline">
          <ArrowLeft className="w-4 h-4" /> {kategoriyaNomi(kat?.kategoriyalar, m.kategoriya)}
        </Link>
        <div className="flex gap-2">
          <Button type="button" size="sm" variant="outline" onClick={() => window.print()}>
            <Printer className="w-3.5 h-3.5 mr-1" /> Chop etish
          </Button>
          {isAdmin && !m.arxivlanganAt && (
            <>
              <Link
                href={`/bilim/${m.id}/tahrir`}
                className="inline-flex items-center gap-1 px-3 h-8 rounded-md border border-[color:var(--c-e5e5ea)] text-sm text-[color:var(--c-1d1d1f)] hover:bg-[color:var(--c-f5f5f7)]"
              >
                <Pencil className="w-3.5 h-3.5" /> Tahrirlash
              </Link>
              <Button type="button" size="sm" variant="ghost" onClick={() => setOchirish(true)}>
                <Trash2 className="w-3.5 h-3.5 mr-1" /> Arxivlash
              </Button>
            </>
          )}
        </div>
      </div>

      {m.arxivlanganAt && (
        <p className="text-sm rounded-lg bg-[color:var(--c-fef3c7)] text-[color:var(--c-b45309)] px-4 py-2">
          Bu maqola arxivda ({formatDateUz(m.arxivlanganAt.slice(0, 10))}). Uni faqat bo'lim xodimlari ko'radi.
        </p>
      )}

      <article className="bg-[color:var(--surface)] rounded-xl shadow-sm p-6 space-y-4">
        <header className="space-y-2">
          <h1 className="text-2xl font-semibold text-[color:var(--c-1d1d1f)]">{m.sarlavha}</h1>
          {m.qisqacha && (
            <p className="text-sm text-[color:var(--c-6e6e73)]">
              <Satr matn={m.qisqacha} />
            </p>
          )}
          <p className="text-xs text-[color:var(--c-6e6e73)]">
            {m.tayyor ? "Boshlang'ich maqola" : `Muallif: ${m.muallif ?? "—"}`}
            {" · "}Yangilangan: {formatDateUz(m.updatedAt.slice(0, 10))}
            {m.tahrirchi && !m.tayyor ? ` (${m.tahrirchi})` : ""}
          </p>
        </header>

        <MatnKorinish matn={m.matn} />

        {manbalar.length > 0 && (
          <section className="border-t border-[color:var(--c-e5e5ea)] pt-4 space-y-2">
            <h2 className="text-sm font-semibold text-[color:var(--c-1d1d1f)]">Manbalar</h2>
            <ol className="list-decimal pl-6 space-y-1 text-xs text-[color:var(--c-6e6e73)]">
              {manbalar.map((s, i) => (
                <li key={i}>
                  <Satr matn={s} />
                </li>
              ))}
            </ol>
            <p className="text-xs text-[color:var(--c-6e6e73)]">
              Hujjatning amaldagi tahririni har doim rasmiy manbada tekshiring. Maqola qonun yoki standart matnining o'rnini bosmaydi.
            </p>
          </section>
        )}

        {m.teglar && (
          <div className="flex flex-wrap gap-1.5 pt-1">
            {m.teglar
              .split(",")
              .map((t) => t.trim())
              .filter(Boolean)
              .map((t) => (
                <span key={t} className="px-2 py-0.5 rounded-full bg-[color:var(--c-f5f5f7)] text-xs text-[color:var(--c-6e6e73)]">
                  {t}
                </span>
              ))}
          </div>
        )}
      </article>

      <Dialog open={ochirish} onOpenChange={setOchirish}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Maqola arxivga o'tkazilsinmi?</DialogTitle>
          </DialogHeader>
          <p className="text-sm text-[color:var(--c-6e6e73)]">Maqola ro'yxatdan yo'qoladi, lekin arxivda qoladi va uni qaytarish mumkin.</p>
          <DialogFooter>
            <Button type="button" variant="ghost" onClick={() => setOchirish(false)}>
              Bekor qilish
            </Button>
            <Button type="button" variant="destructive" disabled={arxivla.isPending} onClick={() => arxivla.mutate()}>
              Arxivlash
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
