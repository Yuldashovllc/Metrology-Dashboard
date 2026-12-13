import { useEffect, useState, type FormEvent } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Archive, Download, ExternalLink, Loader2, Pencil, Plus, RotateCcw, Search, Trash2, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/lib/auth";
import { cn, formatDateUz } from "@/lib/utils";

// Hujjatlar kutubxonasi: normativ va texnik hujjatlar ro'yxati (turi, holati, nashri, manbasi).

interface Hujjat {
  id: number;
  nomi: string;
  raqami: string | null;
  turi: string;
  holati: string;
  nashr: string | null;
  qollanilishi: string | null;
  havola: string | null;
  izoh: string | null;
  tekshirilganSana: string | null;
  tayyor: boolean;
  arxivlanganAt: string | null;
  updatedAt: string;
}

interface Tanlov {
  kalit: string;
  nomi: string;
  soni: number;
}

const KALIT = "/api/hujjatlar";

/** Rasmiy manbada tekshirilganidan beri shuncha kundan oshsa, qayta tekshirish tavsiya qilinadi. */
const QAYTA_TEKSHIRISH_KUN = 365;

async function so<T>(path: string, init?: { method?: string; json?: unknown }): Promise<T> {
  const res = await fetch(path, {
    method: init?.method ?? (init?.json !== undefined ? "POST" : "GET"),
    headers: init?.json !== undefined ? { "Content-Type": "application/json" } : undefined,
    body: init?.json !== undefined ? JSON.stringify(init.json) : undefined,
  });
  if (!res.ok) {
    let text = `Xato: ${res.status}`;
    try {
      const b = await res.json();
      if (b && typeof b.error === "string") text = b.error;
    } catch {
      /* JSON emas */
    }
    throw new Error(text);
  }
  return (await res.json()) as T;
}

function kunlarOtdi(ymd: string): number {
  return Math.floor((Date.now() - new Date(`${ymd}T00:00:00`).getTime()) / 86_400_000);
}

const HOLAT_RANGI: Record<string, string> = {
  amalda: "bg-[color:var(--c-dcfce7)] text-[color:var(--c-15803d)]",
  tekshirilmagan: "bg-[color:var(--c-fef3c7)] text-[color:var(--c-b45309)]",
  loyiha: "bg-[color:var(--c-dbeafe)] text-[color:var(--c-1d4ed8)]",
  bekor: "bg-[color:var(--c-fee2e2)] text-[color:var(--c-c0392b)]",
};

function csvKatak(s: string | null): string {
  const t = (s ?? "").replace(/\r?\n/g, " ");
  // Excel formula sifatida o'qimasligi uchun.
  if (/^[=+\-@]/.test(t)) return `"'${t.replace(/"/g, '""')}"`;
  return /[";,]/.test(t) ? `"${t.replace(/"/g, '""')}"` : t;
}

function csvYuklash(rows: Hujjat[], turNomi: (k: string) => string, holatNomi: (k: string) => string) {
  const sarlavha = ["Nomi", "Raqami", "Turi", "Holati", "Nashr", "Qo'llanilishi", "Havola", "Izoh", "Tekshirilgan sana"];
  const qatorlar = rows.map((h) =>
    [h.nomi, h.raqami, turNomi(h.turi), holatNomi(h.holati), h.nashr, h.qollanilishi, h.havola, h.izoh, h.tekshirilganSana]
      .map(csvKatak)
      .join(";"),
  );
  // Excel kirill va o'zbek harflarini to'g'ri ochishi uchun BOM.
  const blob = new Blob(["﻿" + [sarlavha.join(";"), ...qatorlar].join("\r\n")], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `hujjatlar-${new Date().toISOString().slice(0, 10)}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}

interface Forma {
  nomi: string;
  raqami: string;
  turi: string;
  holati: string;
  nashr: string;
  qollanilishi: string;
  havola: string;
  izoh: string;
  tekshirilganSana: string;
}

const BOSH: Forma = { nomi: "", raqami: "", turi: "ichki", holati: "amalda", nashr: "", qollanilishi: "", havola: "", izoh: "", tekshirilganSana: "" };

function useKechiktirilgan(qiymat: string, ms = 300): string {
  const [k, setK] = useState(qiymat);
  useEffect(() => {
    const t = setTimeout(() => setK(qiymat), ms);
    return () => clearTimeout(t);
  }, [qiymat, ms]);
  return k;
}

export default function HujjatlarPage() {
  const { isAdmin } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [turi, setTuri] = useState("");
  const [holati, setHolati] = useState("");
  const [arxiv, setArxiv] = useState(false);
  const [qidiruv, setQidiruv] = useState("");
  const q = useKechiktirilgan(qidiruv.trim());
  const [forma, setForma] = useState<{ id: number | null; f: Forma } | null>(null);
  const [formaXato, setFormaXato] = useState<string | null>(null);
  const [arxivlash, setArxivlash] = useState<Hujjat | null>(null);

  const { data: meta } = useQuery({
    queryKey: [KALIT, "meta"],
    queryFn: () => so<{ turlar: Tanlov[]; holatlar: Tanlov[] }>("/api/hujjatlar/meta"),
    staleTime: 60_000,
  });
  const turNomi = (k: string) => meta?.turlar.find((t) => t.kalit === k)?.nomi ?? k;
  const holatNomi = (k: string) => meta?.holatlar.find((t) => t.kalit === k)?.nomi ?? k;

  const params = new URLSearchParams();
  if (turi) params.set("turi", turi);
  if (holati) params.set("holati", holati);
  if (q) params.set("q", q);
  if (arxiv && isAdmin) params.set("arxiv", "1");
  const sorov = params.toString();

  const { data: rows, isLoading, error } = useQuery({
    queryKey: [KALIT, "royxat", sorov],
    queryFn: () => so<Hujjat[]>(`/api/hujjatlar${sorov ? `?${sorov}` : ""}`),
  });

  const yangila = () => void queryClient.invalidateQueries({ queryKey: [KALIT] });

  const saqlash = useMutation({
    mutationFn: ({ id, f }: { id: number | null; f: Forma }) =>
      id ? so<Hujjat>(`/api/hujjatlar/${id}`, { method: "PATCH", json: f }) : so<Hujjat>("/api/hujjatlar", { json: f }),
    onSuccess: (_d, v) => {
      toast({ title: v.id ? "Hujjat saqlandi" : "Hujjat qo'shildi" });
      setForma(null);
      yangila();
    },
    onError: (e: Error) => setFormaXato(e.message),
  });

  const arxivla = useMutation({
    mutationFn: (id: number) => so(`/api/hujjatlar/${id}`, { method: "DELETE" }),
    onSuccess: () => {
      toast({ title: "Hujjat arxivga o'tkazildi" });
      setArxivlash(null);
      yangila();
    },
    onError: (e: Error) => toast({ title: "Arxivlab bo'lmadi", description: e.message, variant: "destructive" }),
  });

  const tiklash = useMutation({
    mutationFn: (id: number) => so(`/api/hujjatlar/${id}/tiklash`, { method: "POST" }),
    onSuccess: () => {
      toast({ title: "Hujjat arxivdan qaytarildi" });
      yangila();
    },
    onError: (e: Error) => toast({ title: "Qaytarib bo'lmadi", description: e.message, variant: "destructive" }),
  });

  function ochish(h: Hujjat | null) {
    setFormaXato(null);
    setForma(
      h
        ? {
            id: h.id,
            f: {
              nomi: h.nomi,
              raqami: h.raqami ?? "",
              turi: h.turi,
              holati: h.holati,
              nashr: h.nashr ?? "",
              qollanilishi: h.qollanilishi ?? "",
              havola: h.havola ?? "",
              izoh: h.izoh ?? "",
              tekshirilganSana: h.tekshirilganSana ?? "",
            },
          }
        : { id: null, f: BOSH },
    );
  }

  function yuborish(e: FormEvent) {
    e.preventDefault();
    if (!forma) return;
    if (forma.f.nomi.trim().length < 3) return setFormaXato("Hujjat nomi kamida 3 belgidan iborat bo'lsin.");
    saqlash.mutate(forma);
  }

  const jami = meta?.holatlar.reduce((s, h) => s + h.soni, 0) ?? 0;
  const tekshirilmagan = meta?.holatlar.find((h) => h.kalit === "tekshirilmagan")?.soni ?? 0;
  const selectKlass = "h-9 rounded-md border border-[color:var(--c-e5e5ea)] bg-transparent px-2 text-sm";

  return (
    <div className="max-w-5xl space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold text-[color:var(--c-1d1d1f)]">Hujjatlar kutubxonasi</h1>
          <p className="text-sm text-[color:var(--c-6e6e73)] mt-1">
            Bo'lim ishlatadigan qonunlar, qarorlar, standartlar va qo'llanmalar: turi, holati, nashri va rasmiy manbada qachon
            tekshirilgani. {jami > 0 && `Jami ${jami} ta, ${tekshirilmagan} tasi tekshirilmagan.`}
          </p>
        </div>
        <div className="flex gap-2">
          <Button type="button" variant="outline" size="sm" disabled={!rows?.length} onClick={() => rows && csvYuklash(rows, turNomi, holatNomi)}>
            <Download className="w-4 h-4 mr-1" /> CSV
          </Button>
          {isAdmin && !arxiv && (
            <Button type="button" size="sm" onClick={() => ochish(null)}>
              <Plus className="w-4 h-4 mr-1" /> Yangi hujjat
            </Button>
          )}
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <div className="relative flex-1 min-w-[220px]">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-[color:var(--c-6e6e73)]" />
          <Input className="pl-9 pr-8" placeholder="Nomi, raqami yoki qo'llanilishi bo'yicha qidirish" value={qidiruv} onChange={(e) => setQidiruv(e.target.value)} />
          {qidiruv && (
            <button type="button" aria-label="Tozalash" className="absolute right-2 top-1/2 -translate-y-1/2 text-[color:var(--c-6e6e73)]" onClick={() => setQidiruv("")}>
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
        <select aria-label="Hujjat turi" className={selectKlass} value={turi} onChange={(e) => setTuri(e.target.value)}>
          <option value="">Barcha turlar</option>
          {meta?.turlar.map((t) => (
            <option key={t.kalit} value={t.kalit}>
              {t.nomi} ({t.soni})
            </option>
          ))}
        </select>
        <select aria-label="Holati" className={selectKlass} value={holati} onChange={(e) => setHolati(e.target.value)}>
          <option value="">Barcha holatlar</option>
          {meta?.holatlar.map((t) => (
            <option key={t.kalit} value={t.kalit}>
              {t.nomi} ({t.soni})
            </option>
          ))}
        </select>
        {isAdmin && (
          <Button type="button" size="sm" variant={arxiv ? "default" : "ghost"} onClick={() => setArxiv(!arxiv)}>
            <Archive className="w-4 h-4 mr-1" /> Arxiv
          </Button>
        )}
      </div>

      {isLoading && (
        <div className="flex items-center gap-2 text-sm text-[color:var(--c-6e6e73)]">
          <Loader2 className="w-4 h-4 animate-spin" /> Yuklanmoqda...
        </div>
      )}
      {error && <p className="text-sm text-[color:var(--c-c0392b)]">{(error as Error).message}</p>}
      {rows && rows.length === 0 && <p className="text-sm text-[color:var(--c-6e6e73)]">{arxiv ? "Arxiv bo'sh." : "Hujjat topilmadi."}</p>}

      <div className="space-y-3">
        {rows?.map((h) => {
          const kun = h.tekshirilganSana ? kunlarOtdi(h.tekshirilganSana) : null;
          return (
            <div key={h.id} className="bg-[color:var(--surface)] rounded-xl shadow-sm p-5 space-y-2">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div className="space-y-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="px-2 py-0.5 rounded-full text-xs bg-[color:var(--c-f5f5f7)] text-[color:var(--c-6e6e73)]">{turNomi(h.turi)}</span>
                    <span className={cn("px-2 py-0.5 rounded-full text-xs", HOLAT_RANGI[h.holati] ?? HOLAT_RANGI.tekshirilmagan)}>{holatNomi(h.holati)}</span>
                  </div>
                  <h2 className="font-medium text-[color:var(--c-1d1d1f)]">{h.nomi}</h2>
                  {(h.raqami || h.nashr) && (
                    <p className="text-sm text-[color:var(--c-6e6e73)]">
                      {h.raqami}
                      {h.raqami && h.nashr && " · "}
                      {h.nashr}
                    </p>
                  )}
                </div>
                {isAdmin && (
                  <div className="flex gap-1">
                    {h.arxivlanganAt ? (
                      <Button type="button" size="sm" variant="ghost" disabled={tiklash.isPending} onClick={() => tiklash.mutate(h.id)}>
                        <RotateCcw className="w-3.5 h-3.5 mr-1" /> Qaytarish
                      </Button>
                    ) : (
                      <>
                        <Button type="button" size="icon" variant="ghost" aria-label="Tahrirlash" onClick={() => ochish(h)}>
                          <Pencil className="w-4 h-4" />
                        </Button>
                        <Button type="button" size="icon" variant="ghost" aria-label="Arxivlash" onClick={() => setArxivlash(h)}>
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      </>
                    )}
                  </div>
                )}
              </div>
              {h.qollanilishi && <p className="text-sm text-[color:var(--c-1d1d1f)]">{h.qollanilishi}</p>}
              {h.izoh && <p className="text-sm text-[color:var(--c-6e6e73)]">{h.izoh}</p>}
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[color:var(--c-6e6e73)]">
                {h.havola && (
                  <a href={h.havola} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-[color:var(--c-0071e3)] hover:underline">
                    <ExternalLink className="w-3.5 h-3.5" /> Rasmiy manba
                  </a>
                )}
                {h.tekshirilganSana ? (
                  <span className={kun !== null && kun > QAYTA_TEKSHIRISH_KUN ? "text-[color:var(--c-b45309)]" : undefined}>
                    Manbada tekshirilgan: {formatDateUz(h.tekshirilganSana)}
                    {kun !== null && kun > QAYTA_TEKSHIRISH_KUN && " (bir yildan oshdi, qayta tekshiring)"}
                  </span>
                ) : (
                  <span>Rasmiy manbada hali tekshirilmagan</span>
                )}
              </div>
            </div>
          );
        })}
      </div>

      <Dialog open={forma !== null} onOpenChange={(o) => !o && setForma(null)}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{forma?.id ? "Hujjatni tahrirlash" : "Yangi hujjat"}</DialogTitle>
          </DialogHeader>
          {forma && (
            <form onSubmit={yuborish} className="space-y-3">
              <div className="space-y-1.5">
                <Label htmlFor="h-nomi">Nomi</Label>
                <Input id="h-nomi" maxLength={300} value={forma.f.nomi} onChange={(e) => setForma({ ...forma, f: { ...forma.f, nomi: e.target.value } })} />
              </div>
              <div className="grid sm:grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label htmlFor="h-raqami">Raqami va sanasi</Label>
                  <Input id="h-raqami" maxLength={200} value={forma.f.raqami} onChange={(e) => setForma({ ...forma, f: { ...forma.f, raqami: e.target.value } })} />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="h-nashr">Nashr yoki tahrir</Label>
                  <Input id="h-nashr" maxLength={200} value={forma.f.nashr} onChange={(e) => setForma({ ...forma, f: { ...forma.f, nashr: e.target.value } })} />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="h-turi">Turi</Label>
                  <select id="h-turi" className={cn(selectKlass, "w-full")} value={forma.f.turi} onChange={(e) => setForma({ ...forma, f: { ...forma.f, turi: e.target.value } })}>
                    {meta?.turlar.map((t) => (
                      <option key={t.kalit} value={t.kalit}>
                        {t.nomi}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="h-holati">Holati</Label>
                  <select id="h-holati" className={cn(selectKlass, "w-full")} value={forma.f.holati} onChange={(e) => setForma({ ...forma, f: { ...forma.f, holati: e.target.value } })}>
                    {meta?.holatlar.map((t) => (
                      <option key={t.kalit} value={t.kalit}>
                        {t.nomi}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="h-qollanilishi">Bo'limda nima uchun ishlatiladi</Label>
                <Textarea id="h-qollanilishi" rows={2} maxLength={1000} value={forma.f.qollanilishi} onChange={(e) => setForma({ ...forma, f: { ...forma.f, qollanilishi: e.target.value } })} />
              </div>
              <div className="grid sm:grid-cols-[2fr_1fr] gap-3">
                <div className="space-y-1.5">
                  <Label htmlFor="h-havola">Rasmiy manba havolasi</Label>
                  <Input id="h-havola" placeholder="https://lex.uz/..." maxLength={500} value={forma.f.havola} onChange={(e) => setForma({ ...forma, f: { ...forma.f, havola: e.target.value } })} />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="h-sana">Manbada tekshirilgan sana</Label>
                  <Input id="h-sana" type="date" value={forma.f.tekshirilganSana} onChange={(e) => setForma({ ...forma, f: { ...forma.f, tekshirilganSana: e.target.value } })} />
                </div>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="h-izoh">Izoh</Label>
                <Textarea id="h-izoh" rows={2} maxLength={1000} value={forma.f.izoh} onChange={(e) => setForma({ ...forma, f: { ...forma.f, izoh: e.target.value } })} />
              </div>
              {formaXato && <p className="text-sm text-[color:var(--c-c0392b)]">{formaXato}</p>}
              <DialogFooter>
                <Button type="button" variant="ghost" onClick={() => setForma(null)}>
                  Bekor qilish
                </Button>
                <Button type="submit" disabled={saqlash.isPending}>
                  {saqlash.isPending && <Loader2 className="w-4 h-4 mr-1 animate-spin" />}
                  Saqlash
                </Button>
              </DialogFooter>
            </form>
          )}
        </DialogContent>
      </Dialog>

      <Dialog open={arxivlash !== null} onOpenChange={(o) => !o && setArxivlash(null)}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Hujjat arxivga o'tkazilsinmi?</DialogTitle>
          </DialogHeader>
          <p className="text-sm text-[color:var(--c-6e6e73)]">
            "{arxivlash?.nomi}" ro'yxatdan yo'qoladi, lekin arxivda qoladi va uni qaytarish mumkin. Hujjat kuchini yo'qotgan bo'lsa,
            arxivlash o'rniga holatini "Kuchini yo'qotgan" qilib qo'yish ham mumkin.
          </p>
          <DialogFooter>
            <Button type="button" variant="ghost" onClick={() => setArxivlash(null)}>
              Bekor qilish
            </Button>
            <Button type="button" variant="destructive" disabled={arxivla.isPending} onClick={() => arxivlash && arxivla.mutate(arxivlash.id)}>
              Arxivlash
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
