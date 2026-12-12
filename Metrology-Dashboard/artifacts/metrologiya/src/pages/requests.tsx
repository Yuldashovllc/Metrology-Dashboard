import { useCallback, useEffect, useState, type FormEvent } from "react";
import { useSearch } from "wouter";
import { Loader2, Send, Search, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import { readError, useAuth } from "@/lib/auth";
import { formatDateUz } from "@/lib/utils";
import { SexSelect } from "@/lib/sexlar";

type Turi = "qiyoslov" | "kalibrlash" | "tamir" | "boshqa";
type Holati = "yangi" | "qabul" | "bajarildi" | "rad";

interface RequestRow {
  id: number;
  turi: Turi;
  asbobNomi: string;
  zavodRaqami: string | null;
  instrumentId: number | null;
  sex: string;
  aloqa: string | null;
  izoh: string | null;
  holati: Holati;
  javob: string | null;
  createdAt: string;
  muallif: string | null;
}

interface InstrumentHit {
  id: number;
  nomi: string;
  zavodRaqami: string;
  sex: string;
}

const TURI_LABEL: Record<Turi, string> = {
  qiyoslov: "Qiyoslov (poverka)",
  kalibrlash: "Kalibrlash",
  tamir: "Ta'mir / nosozlik",
  boshqa: "Boshqa",
};

const HOLAT_LABEL: Record<Holati, string> = {
  yangi: "Yangi",
  qabul: "Qabul qilindi",
  bajarildi: "Bajarildi",
  rad: "Rad etildi",
};

const HOLAT_STYLE: Record<Holati, string> = {
  yangi: "bg-[color:var(--c-dbeafe)] text-[color:var(--c-1d4ed8)]",
  qabul: "bg-[color:var(--c-fef3c7)] text-[color:var(--c-b45309)]",
  bajarildi: "bg-[color:var(--c-dcfce7)] text-[color:var(--c-15803d)]",
  rad: "bg-[color:var(--c-f3f4f6)] text-[color:var(--c-6b7280)]",
};

const EMPTY_FORM = { turi: "qiyoslov" as Turi, asbobNomi: "", zavodRaqami: "", sex: "", aloqa: "", izoh: "" };

export default function RequestsPage() {
  const { isAdmin } = useAuth();
  const { toast } = useToast();
  const searchString = useSearch();

  const [rows, setRows] = useState<RequestRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<Holati | "">(isAdmin ? "yangi" : "");
  const [form, setForm] = useState(EMPTY_FORM);
  const [picked, setPicked] = useState<InstrumentHit | null>(null);
  const [query, setQuery] = useState("");
  const [hits, setHits] = useState<InstrumentHit[]>([]);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    const res = await fetch(`/api/requests${filter ? `?holati=${filter}` : ""}`);
    setLoading(false);
    if (res.ok) setRows((await res.json()) as RequestRow[]);
    else toast({ title: "So'rovlarni yuklab bo'lmadi", description: await readError(res), variant: "destructive" });
  }, [filter, toast]);

  useEffect(() => {
    void load();
  }, [load]);

  // Asbob sahifasidan "So'rov yuborish" bosilganda: /requests?instrumentId=12
  useEffect(() => {
    const id = Number(new URLSearchParams(searchString).get("instrumentId"));
    if (!Number.isInteger(id) || id <= 0) return;
    fetch(`/api/instruments/${id}`)
      .then(async (r) => (r.ok ? ((await r.json()) as InstrumentHit) : null))
      .then((inst) => {
        if (inst) pick(inst);
      })
      .catch(() => undefined);
  }, [searchString]);

  // Ro'yxatdan qidirish (kamida 2 belgi)
  useEffect(() => {
    const q = query.trim();
    if (q.length < 2 || picked) {
      setHits([]);
      return;
    }
    const t = setTimeout(() => {
      fetch(`/api/instruments?search=${encodeURIComponent(q)}`)
        .then(async (r) => (r.ok ? ((await r.json()) as InstrumentHit[]) : []))
        .then((list) => setHits(list.slice(0, 8)))
        .catch(() => setHits([]));
    }, 300);
    return () => clearTimeout(t);
  }, [query, picked]);

  function pick(inst: InstrumentHit) {
    setPicked(inst);
    setHits([]);
    setQuery("");
    setForm((f) => ({ ...f, asbobNomi: inst.nomi, zavodRaqami: inst.zavodRaqami, sex: inst.sex }));
  }

  function unpick() {
    setPicked(null);
    setForm((f) => ({ ...f, asbobNomi: "", zavodRaqami: "", sex: "" }));
  }

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    const res = await fetch("/api/requests", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...form, instrumentId: picked?.id }),
    });
    setBusy(false);
    if (!res.ok) {
      toast({ title: "So'rov yuborilmadi", description: await readError(res), variant: "destructive" });
      return;
    }
    toast({ title: "So'rov yuborildi", description: "Bo'lim xodimlari ko'rib chiqadi." });
    setForm(EMPTY_FORM);
    setPicked(null);
    void load();
  }

  async function setStatus(r: RequestRow, holati: Holati) {
    let javob: string | undefined;
    if (holati === "rad") {
      const reason = window.prompt("Rad etish sababi (so'rov muallifi ko'radi):", r.javob ?? "");
      if (reason === null) return;
      javob = reason;
    }
    const res = await fetch(`/api/requests/${r.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(javob === undefined ? { holati } : { holati, javob }),
    });
    if (res.ok) void load();
    else toast({ title: "Holatni o'zgartirib bo'lmadi", description: await readError(res), variant: "destructive" });
  }

  return (
    <div className="space-y-6 max-w-5xl">
      <div>
        <h1 className="text-2xl font-semibold text-[color:var(--c-1d1d1f)]">So'rovlar</h1>
        <p className="text-sm text-[color:var(--c-6e6e73)] mt-1">
          Qiyoslov, kalibrlash yoki ta'mir uchun metrologiya bo'limiga so'rov yuboring.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Yangi so'rov</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={onSubmit} className="grid gap-4 md:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="r-turi">So'rov turi</Label>
              <select
                id="r-turi"
                className="w-full h-9 rounded-md border border-input bg-transparent px-3 text-sm"
                value={form.turi}
                onChange={(e) => setForm({ ...form, turi: e.target.value as Turi })}
              >
                {(Object.keys(TURI_LABEL) as Turi[]).map((t) => (
                  <option key={t} value={t}>{TURI_LABEL[t]}</option>
                ))}
              </select>
            </div>

            <div className="space-y-2 relative">
              <Label htmlFor="r-search">Asbobni ro'yxatdan tanlash (ixtiyoriy)</Label>
              {picked ? (
                <div className="flex items-center justify-between h-9 rounded-md border border-input px-3 text-sm bg-[color:var(--c-f5f5f7)]">
                  <span className="truncate">{picked.nomi} · {picked.zavodRaqami}</span>
                  <button type="button" onClick={unpick} aria-label="Tanlovni bekor qilish">
                    <X className="w-4 h-4 text-[color:var(--c-6e6e73)]" />
                  </button>
                </div>
              ) : (
                <div className="relative">
                  <Search className="w-4 h-4 absolute left-3 top-2.5 text-[color:var(--c-6e6e73)]" />
                  <Input
                    id="r-search"
                    className="pl-9"
                    placeholder="Nomi yoki zavod raqami"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                  />
                </div>
              )}
              {hits.length > 0 && (
                <ul className="absolute z-10 mt-1 w-full bg-[color:var(--surface)] border border-[color:var(--c-e5e5ea)] rounded-md shadow-lg max-h-64 overflow-y-auto">
                  {hits.map((h) => (
                    <li key={h.id}>
                      <button
                        type="button"
                        className="w-full text-left px-3 py-2 text-sm hover:bg-[color:var(--c-f5f5f7)]"
                        onClick={() => pick(h)}
                      >
                        <span className="font-medium">{h.nomi}</span>
                        <span className="text-[color:var(--c-6e6e73)]"> · {h.zavodRaqami} · {h.sex}</span>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="r-nomi">Asbob nomi</Label>
              <Input
                id="r-nomi"
                value={form.asbobNomi}
                onChange={(e) => setForm({ ...form, asbobNomi: e.target.value })}
                disabled={!!picked}
                required
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="r-raqam">Zavod raqami</Label>
              <Input
                id="r-raqam"
                value={form.zavodRaqami}
                onChange={(e) => setForm({ ...form, zavodRaqami: e.target.value })}
                disabled={!!picked}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="r-sex">Sex / bo'lim</Label>
              <SexSelect
                id="r-sex"
                value={form.sex}
                onChange={(v) => setForm({ ...form, sex: v })}
                required
                className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-sm focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="r-aloqa">Aloqa (ichki telefon yoki ism)</Label>
              <Input id="r-aloqa" value={form.aloqa} onChange={(e) => setForm({ ...form, aloqa: e.target.value })} />
            </div>
            <div className="space-y-2 md:col-span-2">
              <Label htmlFor="r-izoh">Izoh (nima bo'ldi, qachongacha kerak)</Label>
              <Textarea id="r-izoh" rows={3} value={form.izoh} onChange={(e) => setForm({ ...form, izoh: e.target.value })} />
            </div>
            <div className="md:col-span-2">
              <Button type="submit" disabled={busy}>
                {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
                Yuborish
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      <div className="flex items-center gap-2 flex-wrap">
        <span className="text-sm font-medium text-[color:var(--c-1d1d1f)] mr-2">{isAdmin ? "Barcha so'rovlar" : "Mening so'rovlarim"}</span>
        {(["", "yangi", "qabul", "bajarildi", "rad"] as const).map((h) => (
          <button
            key={h || "all"}
            type="button"
            onClick={() => setFilter(h)}
            className={`px-3 py-1 rounded-full text-xs font-medium border ${
              filter === h ? "bg-[color:var(--c-0f172a)] text-white border-[color:var(--c-0f172a)]" : "bg-[color:var(--surface)] text-[color:var(--c-6e6e73)] border-[color:var(--c-e5e5ea)]"
            }`}
          >
            {h ? HOLAT_LABEL[h] : "Hammasi"}
          </button>
        ))}
      </div>

      <Card>
        <CardContent className="p-0 overflow-x-auto">
          {loading ? (
            <div className="p-6 flex justify-center"><Loader2 className="w-5 h-5 animate-spin text-[color:var(--c-6e6e73)]" /></div>
          ) : rows.length === 0 ? (
            <p className="p-6 text-sm text-[color:var(--c-6e6e73)]">So'rovlar yo'q.</p>
          ) : (
            <table className="w-full text-sm">
              <thead className="text-left text-[color:var(--c-6e6e73)] border-b">
                <tr>
                  <th className="p-3">Sana</th>
                  <th className="p-3">Turi</th>
                  <th className="p-3">Asbob</th>
                  <th className="p-3">Sex</th>
                  {isAdmin && <th className="p-3">Muallif</th>}
                  <th className="p-3">Holati</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={r.id} className="border-b last:border-0 align-top">
                    <td className="p-3 whitespace-nowrap">{formatDateUz(r.createdAt.slice(0, 10))}</td>
                    <td className="p-3">{TURI_LABEL[r.turi] ?? r.turi}</td>
                    <td className="p-3">
                      <div className="font-medium">{r.asbobNomi}</div>
                      {r.zavodRaqami && <div className="text-xs text-[color:var(--c-6e6e73)] font-mono">SN: {r.zavodRaqami}</div>}
                      {r.izoh && <div className="text-xs text-[color:var(--c-6e6e73)] mt-1">{r.izoh}</div>}
                      {r.aloqa && <div className="text-xs text-[color:var(--c-6e6e73)]">Aloqa: {r.aloqa}</div>}
                      {r.javob && <div className="text-xs text-[color:var(--c-c0392b)] mt-1">Javob: {r.javob}</div>}
                    </td>
                    <td className="p-3">{r.sex}</td>
                    {isAdmin && <td className="p-3">{r.muallif ?? "—"}</td>}
                    <td className="p-3">
                      {isAdmin ? (
                        <select
                          aria-label="Holati"
                          className={`rounded-full px-2 py-1 text-xs font-medium border-0 ${HOLAT_STYLE[r.holati]}`}
                          value={r.holati}
                          onChange={(e) => void setStatus(r, e.target.value as Holati)}
                        >
                          {(Object.keys(HOLAT_LABEL) as Holati[]).map((h) => (
                            <option key={h} value={h}>{HOLAT_LABEL[h]}</option>
                          ))}
                        </select>
                      ) : (
                        <span className={`rounded-full px-2 py-1 text-xs font-medium ${HOLAT_STYLE[r.holati]}`}>
                          {HOLAT_LABEL[r.holati]}
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
