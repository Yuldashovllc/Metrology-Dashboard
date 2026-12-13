import { useEffect, useState, type FormEvent } from "react";
import { Link, useLocation, useSearch } from "wouter";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Archive, BookOpenText, Languages, Loader2, Pencil, Plus, RotateCcw, Search, Trash2, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/lib/auth";
import { cn } from "@/lib/utils";
import { Satr } from "@/lib/matn";
import {
  BILIM_KALIT,
  bilimApi,
  kategoriyaNomi,
  useKategoriyalar,
  type Atama,
  type MaqolaQator,
} from "@/lib/bilim";

type Bolim = "maqolalar" | "atamalar";

function useKechiktirilgan(qiymat: string, ms = 300): string {
  const [k, setK] = useState(qiymat);
  useEffect(() => {
    const t = setTimeout(() => setK(qiymat), ms);
    return () => clearTimeout(t);
  }, [qiymat, ms]);
  return k;
}

export default function BilimPage() {
  const { isAdmin } = useAuth();
  const search = useSearch();
  const [, setLocation] = useLocation();
  const params = new URLSearchParams(search);
  const bolim: Bolim = params.get("bolim") === "atamalar" ? "atamalar" : "maqolalar";
  const kategoriya = params.get("kategoriya") ?? "";
  const arxiv = isAdmin && params.get("arxiv") === "1";

  const [qidiruv, setQidiruv] = useState(params.get("q") ?? "");
  const q = useKechiktirilgan(qidiruv.trim());

  function ochish(yangi: Partial<{ bolim: Bolim; kategoriya: string; arxiv: boolean }>) {
    const p = new URLSearchParams();
    const b = yangi.bolim ?? bolim;
    if (b === "atamalar") p.set("bolim", "atamalar");
    const k = yangi.kategoriya ?? kategoriya;
    if (b === "maqolalar" && k) p.set("kategoriya", k);
    if (yangi.arxiv ?? arxiv) p.set("arxiv", "1");
    const s = p.toString();
    setLocation(`/bilim${s ? `?${s}` : ""}`);
  }

  const { data: kat } = useKategoriyalar();

  return (
    <div className="max-w-5xl space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold text-[color:var(--c-1d1d1f)]">Bilim bazasi</h1>
          <p className="text-sm text-[color:var(--c-6e6e73)] mt-1">
            Metrologiya va KIPiA bo'yicha qisqa maqolalar va atamalar lug'ati. Har bir maqolada manbalar ko'rsatilgan.
          </p>
        </div>
        {isAdmin && !arxiv && bolim === "maqolalar" && (
          <Link
            href="/bilim/yangi"
            className="inline-flex items-center gap-2 px-4 py-2 bg-[color:var(--c-0071e3)] text-white rounded-lg text-sm font-medium hover:opacity-90"
          >
            <Plus className="w-4 h-4" /> Yangi maqola
          </Link>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-2">
        {(
          [
            ["maqolalar", BookOpenText, "Maqolalar", kat?.kategoriyalar.reduce((s, k) => s + k.soni, 0)],
            ["atamalar", Languages, "Atamalar lug'ati", kat?.atamalar],
          ] as const
        ).map(([b, Icon, nomi, soni]) => (
          <button
            key={b}
            type="button"
            onClick={() => ochish({ bolim: b, kategoriya: "" })}
            className={cn(
              "inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium border",
              bolim === b
                ? "bg-[color:var(--c-0071e3)] text-white border-transparent"
                : "bg-[color:var(--surface)] text-[color:var(--c-1d1d1f)] border-[color:var(--c-e5e5ea)]",
            )}
          >
            <Icon className="w-4 h-4" /> {nomi}
            {soni !== undefined && <span className="opacity-70">({soni})</span>}
          </button>
        ))}
        {isAdmin && (
          <button
            type="button"
            onClick={() => ochish({ arxiv: !arxiv })}
            className={cn(
              "ml-auto inline-flex items-center gap-2 px-3 py-2 rounded-lg text-xs border",
              arxiv
                ? "bg-[color:var(--c-fef3c7)] text-[color:var(--c-b45309)] border-transparent"
                : "text-[color:var(--c-6e6e73)] border-[color:var(--c-e5e5ea)]",
            )}
          >
            <Archive className="w-3.5 h-3.5" /> {arxiv ? "Arxivdan chiqish" : "Arxiv"}
          </button>
        )}
      </div>

      <div className="relative">
        <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-[color:var(--c-6e6e73)]" />
        <Input
          value={qidiruv}
          onChange={(e) => setQidiruv(e.target.value)}
          placeholder={bolim === "atamalar" ? "Atama, ruscha yoki inglizcha nomi bo'yicha qidirish" : "Sarlavha, matn yoki kalit so'z bo'yicha qidirish"}
          className="pl-9 pr-9 bg-[color:var(--surface)]"
        />
        {qidiruv && (
          <button
            type="button"
            aria-label="Tozalash"
            onClick={() => setQidiruv("")}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-[color:var(--c-6e6e73)]"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>

      {arxiv && (
        <p className="text-sm rounded-lg bg-[color:var(--c-fef3c7)] text-[color:var(--c-b45309)] px-4 py-2">
          Arxivdagi yozuvlar boshqa foydalanuvchilarga ko'rinmaydi. Kerak bo'lsa, "Qaytarish" tugmasi bilan tiklang.
        </p>
      )}

      {bolim === "maqolalar" ? (
        <Maqolalar q={q} kategoriya={kategoriya} arxiv={arxiv} onKategoriya={(k) => ochish({ kategoriya: k })} />
      ) : (
        <Atamalar q={q} arxiv={arxiv} />
      )}
    </div>
  );
}

function Maqolalar({ q, kategoriya, arxiv, onKategoriya }: { q: string; kategoriya: string; arxiv: boolean; onKategoriya: (k: string) => void }) {
  const { isAdmin } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const { data: kat } = useKategoriyalar();
  const p = new URLSearchParams();
  if (q) p.set("q", q);
  if (kategoriya) p.set("kategoriya", kategoriya);
  if (arxiv) p.set("arxiv", "1");
  const { data, isLoading, error } = useQuery({
    queryKey: [BILIM_KALIT, "maqolalar", p.toString()],
    queryFn: () => bilimApi<MaqolaQator[]>(`/api/bilim/maqolalar?${p.toString()}`),
  });
  const tiklash = useMutation({
    mutationFn: (id: number) => bilimApi(`/api/bilim/maqolalar/${id}/tiklash`, { method: "POST" }),
    onSuccess: () => {
      toast({ title: "Maqola qaytarildi" });
      void queryClient.invalidateQueries({ queryKey: [BILIM_KALIT] });
    },
    onError: (e: Error) => toast({ title: "Qaytarib bo'lmadi", description: e.message, variant: "destructive" }),
  });

  return (
    <div className="space-y-4">
      {!arxiv && (
        <div className="flex flex-wrap gap-2 text-xs">
          <button
            type="button"
            onClick={() => onKategoriya("")}
            className={cn(
              "px-3 py-1 rounded-full border",
              !kategoriya ? "bg-[color:var(--c-dbeafe)] text-[color:var(--c-1d4ed8)] border-transparent" : "border-[color:var(--c-e5e5ea)] text-[color:var(--c-6e6e73)]",
            )}
          >
            Hammasi
          </button>
          {kat?.kategoriyalar.map((k) => (
            <button
              key={k.kalit}
              type="button"
              onClick={() => onKategoriya(k.kalit)}
              className={cn(
                "px-3 py-1 rounded-full border",
                kategoriya === k.kalit
                  ? "bg-[color:var(--c-dbeafe)] text-[color:var(--c-1d4ed8)] border-transparent"
                  : "border-[color:var(--c-e5e5ea)] text-[color:var(--c-6e6e73)] hover:text-[color:var(--c-1d1d1f)]",
              )}
            >
              {k.nomi} ({k.soni})
            </button>
          ))}
        </div>
      )}

      {isLoading ? (
        <div className="flex items-center gap-2 text-sm text-[color:var(--c-6e6e73)]">
          <Loader2 className="w-4 h-4 animate-spin" /> Yuklanmoqda...
        </div>
      ) : error ? (
        <p className="text-sm text-[color:var(--c-c0392b)]">{(error as Error).message}</p>
      ) : !data?.length ? (
        <p className="text-sm text-[color:var(--c-6e6e73)] bg-[color:var(--surface)] rounded-xl p-6">
          {q ? "Qidiruv bo'yicha maqola topilmadi." : arxiv ? "Arxiv bo'sh." : "Bu bo'limda hali maqola yo'q."}
        </p>
      ) : (
        <ul className="grid gap-3 md:grid-cols-2">
          {data.map((m) => (
            <li key={m.id} className="bg-[color:var(--surface)] rounded-xl shadow-sm p-5 flex flex-col gap-2">
              <div className="text-xs text-[color:var(--c-0071e3)]">{kategoriyaNomi(kat?.kategoriyalar, m.kategoriya)}</div>
              {arxiv ? (
                <div className="font-medium text-[color:var(--c-1d1d1f)]">{m.sarlavha}</div>
              ) : (
                <Link href={`/bilim/${m.id}`} className="font-medium text-[color:var(--c-1d1d1f)] hover:text-[color:var(--c-0071e3)]">
                  {m.sarlavha}
                </Link>
              )}
              {m.qisqacha && (
                <p className="text-sm text-[color:var(--c-6e6e73)]">
                  <Satr matn={m.qisqacha} />
                </p>
              )}
              {arxiv && isAdmin && (
                <div className="flex gap-2 pt-1">
                  <Link href={`/bilim/${m.id}`} className="text-xs text-[color:var(--c-0071e3)] hover:underline">
                    Ko'rish
                  </Link>
                  <button
                    type="button"
                    disabled={tiklash.isPending}
                    onClick={() => tiklash.mutate(m.id)}
                    className="inline-flex items-center gap-1 text-xs text-[color:var(--c-15803d)] hover:underline"
                  >
                    <RotateCcw className="w-3 h-3" /> Qaytarish
                  </button>
                </div>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

const BOSH_ATAMA = { atama: "", ruscha: "", inglizcha: "", tarif: "", manba: "" };

function Atamalar({ q, arxiv }: { q: string; arxiv: boolean }) {
  const { isAdmin } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const p = new URLSearchParams();
  if (q) p.set("q", q);
  if (arxiv) p.set("arxiv", "1");
  const { data, isLoading, error } = useQuery({
    queryKey: [BILIM_KALIT, "atamalar", p.toString()],
    queryFn: () => bilimApi<Atama[]>(`/api/bilim/atamalar?${p.toString()}`),
  });

  const [tahrir, setTahrir] = useState<{ id: number | null; qiymat: typeof BOSH_ATAMA } | null>(null);
  const [ochirish, setOchirish] = useState<Atama | null>(null);

  const yangilash = () => queryClient.invalidateQueries({ queryKey: [BILIM_KALIT] });

  const saqlash = useMutation({
    mutationFn: (v: { id: number | null; qiymat: typeof BOSH_ATAMA }) =>
      v.id
        ? bilimApi(`/api/bilim/atamalar/${v.id}`, { method: "PATCH", json: v.qiymat })
        : bilimApi("/api/bilim/atamalar", { method: "POST", json: v.qiymat }),
    onSuccess: (_d, v) => {
      toast({ title: v.id ? "Atama saqlandi" : "Atama qo'shildi" });
      setTahrir(null);
      void yangilash();
    },
    onError: (e: Error) => toast({ title: "Saqlanmadi", description: e.message, variant: "destructive" }),
  });

  const arxivla = useMutation({
    mutationFn: (id: number) => bilimApi(`/api/bilim/atamalar/${id}`, { method: "DELETE" }),
    onSuccess: () => {
      toast({ title: "Atama arxivga o'tkazildi" });
      setOchirish(null);
      void yangilash();
    },
    onError: (e: Error) => toast({ title: "Arxivlab bo'lmadi", description: e.message, variant: "destructive" }),
  });

  const tiklash = useMutation({
    mutationFn: (id: number) => bilimApi(`/api/bilim/atamalar/${id}/tiklash`, { method: "POST" }),
    onSuccess: () => {
      toast({ title: "Atama qaytarildi" });
      void yangilash();
    },
    onError: (e: Error) => toast({ title: "Qaytarib bo'lmadi", description: e.message, variant: "destructive" }),
  });

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    if (tahrir) saqlash.mutate(tahrir);
  }

  return (
    <div className="space-y-4">
      {isAdmin && !arxiv && (
        <div className="flex justify-end">
          <Button type="button" variant="outline" onClick={() => setTahrir({ id: null, qiymat: BOSH_ATAMA })}>
            <Plus className="w-4 h-4 mr-1" /> Atama qo'shish
          </Button>
        </div>
      )}

      {isLoading ? (
        <div className="flex items-center gap-2 text-sm text-[color:var(--c-6e6e73)]">
          <Loader2 className="w-4 h-4 animate-spin" /> Yuklanmoqda...
        </div>
      ) : error ? (
        <p className="text-sm text-[color:var(--c-c0392b)]">{(error as Error).message}</p>
      ) : !data?.length ? (
        <p className="text-sm text-[color:var(--c-6e6e73)] bg-[color:var(--surface)] rounded-xl p-6">
          {q ? "Qidiruv bo'yicha atama topilmadi." : arxiv ? "Arxiv bo'sh." : "Lug'at hali bo'sh."}
        </p>
      ) : (
        <ul className="bg-[color:var(--surface)] rounded-xl shadow-sm divide-y divide-[color:var(--c-e5e5ea)]">
          {data.map((a) => (
            <li key={a.id} className="p-4 text-sm flex flex-col sm:flex-row gap-3">
              <div className="sm:w-56 shrink-0 space-y-0.5">
                <div className="font-semibold text-[color:var(--c-1d1d1f)]">{a.atama}</div>
                {a.ruscha && <div className="text-xs text-[color:var(--c-6e6e73)]">ru: {a.ruscha}</div>}
                {a.inglizcha && <div className="text-xs text-[color:var(--c-6e6e73)]">en: {a.inglizcha}</div>}
              </div>
              <div className="flex-1 space-y-1">
                <p className="text-[color:var(--c-1d1d1f)]">
                  <Satr matn={a.tarif} />
                </p>
                {a.manba && <p className="text-xs text-[color:var(--c-6e6e73)]">Manba: <Satr matn={a.manba} /></p>}
              </div>
              {isAdmin && (
                <div className="flex sm:flex-col gap-2 shrink-0">
                  {arxiv ? (
                    <Button type="button" size="sm" variant="outline" disabled={tiklash.isPending} onClick={() => tiklash.mutate(a.id)}>
                      <RotateCcw className="w-3.5 h-3.5 mr-1" /> Qaytarish
                    </Button>
                  ) : (
                    <>
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        onClick={() =>
                          setTahrir({
                            id: a.id,
                            qiymat: { atama: a.atama, ruscha: a.ruscha ?? "", inglizcha: a.inglizcha ?? "", tarif: a.tarif, manba: a.manba ?? "" },
                          })
                        }
                      >
                        <Pencil className="w-3.5 h-3.5 mr-1" /> Tahrirlash
                      </Button>
                      <Button type="button" size="sm" variant="ghost" onClick={() => setOchirish(a)}>
                        <Trash2 className="w-3.5 h-3.5 mr-1" /> Arxivlash
                      </Button>
                    </>
                  )}
                </div>
              )}
            </li>
          ))}
        </ul>
      )}

      <Dialog open={tahrir !== null} onOpenChange={(o) => !o && setTahrir(null)}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>{tahrir?.id ? "Atamani tahrirlash" : "Yangi atama"}</DialogTitle>
          </DialogHeader>
          {tahrir && (
            <form onSubmit={onSubmit} className="space-y-3">
              {(
                [
                  ["atama", "Atama (o'zbekcha) *", 150],
                  ["ruscha", "Ruscha", 200],
                  ["inglizcha", "Inglizcha", 200],
                ] as const
              ).map(([k, nomi, max]) => (
                <div key={k} className="space-y-1">
                  <Label htmlFor={`atama-${k}`}>{nomi}</Label>
                  <Input
                    id={`atama-${k}`}
                    maxLength={max}
                    value={tahrir.qiymat[k]}
                    onChange={(e) => setTahrir({ ...tahrir, qiymat: { ...tahrir.qiymat, [k]: e.target.value } })}
                  />
                </div>
              ))}
              <div className="space-y-1">
                <Label htmlFor="atama-tarif">Ta'rif *</Label>
                <Textarea
                  id="atama-tarif"
                  rows={4}
                  maxLength={3000}
                  value={tahrir.qiymat.tarif}
                  onChange={(e) => setTahrir({ ...tahrir, qiymat: { ...tahrir.qiymat, tarif: e.target.value } })}
                />
              </div>
              <div className="space-y-1">
                <Label htmlFor="atama-manba">Manba (hujjat, band yoki havola)</Label>
                <Input
                  id="atama-manba"
                  maxLength={500}
                  value={tahrir.qiymat.manba}
                  onChange={(e) => setTahrir({ ...tahrir, qiymat: { ...tahrir.qiymat, manba: e.target.value } })}
                />
              </div>
              <DialogFooter>
                <Button type="button" variant="ghost" onClick={() => setTahrir(null)}>
                  Bekor qilish
                </Button>
                <Button type="submit" disabled={saqlash.isPending}>
                  {saqlash.isPending && <Loader2 className="w-4 h-4 mr-1 animate-spin" />} Saqlash
                </Button>
              </DialogFooter>
            </form>
          )}
        </DialogContent>
      </Dialog>

      <Dialog open={ochirish !== null} onOpenChange={(o) => !o && setOchirish(null)}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>"{ochirish?.atama}" arxivga o'tkazilsinmi?</DialogTitle>
          </DialogHeader>
          <p className="text-sm text-[color:var(--c-6e6e73)]">Atama lug'atdan yo'qoladi, lekin arxivda qoladi va uni qaytarish mumkin.</p>
          <DialogFooter>
            <Button type="button" variant="ghost" onClick={() => setOchirish(null)}>
              Bekor qilish
            </Button>
            <Button type="button" variant="destructive" disabled={arxivla.isPending} onClick={() => ochirish && arxivla.mutate(ochirish.id)}>
              Arxivlash
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
