import { useEffect, useState, type FormEvent } from "react";
import { Link, useLocation, useParams } from "wouter";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, Eye, Loader2, Pencil } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/lib/auth";
import { MatnKorinish } from "@/lib/matn";
import { BILIM_KALIT, bilimApi, useKategoriyalar, type Maqola } from "@/lib/bilim";

interface Forma {
  sarlavha: string;
  kategoriya: string;
  qisqacha: string;
  matn: string;
  manbalar: string;
  teglar: string;
}

const BOSH: Forma = { sarlavha: "", kategoriya: "umumiy", qisqacha: "", matn: "", manbalar: "", teglar: "" };

const YORDAM = [
  "## Sarlavha, ### kichik sarlavha",
  "- ro'yxat bandi, 1. raqamli band",
  "**qalin**, `kod yoki formula`",
  "[matn](https://manzil) yoki to'g'ridan-to'g'ri https://manzil",
  "Jadval: | A | B | qatori, ikkinchi qator |---|---|",
];

/** Yangi maqola (/bilim/yangi) va tahrirlash (/bilim/:id/tahrir) uchun bitta forma. */
export default function BilimFormaPage() {
  const params = useParams<{ id?: string }>();
  const id = params.id;
  const tahrir = Boolean(id);
  const { isAdmin } = useAuth();
  const { toast } = useToast();
  const [, setLocation] = useLocation();
  const queryClient = useQueryClient();
  const { data: kat } = useKategoriyalar();
  const [f, setF] = useState<Forma>(BOSH);
  const [korish, setKorish] = useState(false);
  const [xato, setXato] = useState<string | null>(null);

  const { data: mavjud, isLoading } = useQuery({
    queryKey: [BILIM_KALIT, "maqola", id],
    queryFn: () => bilimApi<Maqola>(`/api/bilim/maqolalar/${id}`),
    enabled: tahrir,
  });

  useEffect(() => {
    if (mavjud) {
      setF({
        sarlavha: mavjud.sarlavha,
        kategoriya: mavjud.kategoriya,
        qisqacha: mavjud.qisqacha ?? "",
        matn: mavjud.matn,
        manbalar: mavjud.manbalar ?? "",
        teglar: mavjud.teglar ?? "",
      });
    }
  }, [mavjud]);

  const saqlash = useMutation({
    mutationFn: (v: Forma) =>
      tahrir
        ? bilimApi<Maqola>(`/api/bilim/maqolalar/${id}`, { method: "PATCH", json: v })
        : bilimApi<Maqola>("/api/bilim/maqolalar", { method: "POST", json: v }),
    onSuccess: (m) => {
      toast({ title: tahrir ? "Maqola saqlandi" : "Maqola qo'shildi" });
      void queryClient.invalidateQueries({ queryKey: [BILIM_KALIT] });
      setLocation(`/bilim/${m.id}`);
    },
    onError: (e: Error) => setXato(e.message),
  });

  function yuborish(e: FormEvent) {
    e.preventDefault();
    setXato(null);
    if (f.sarlavha.trim().length < 3) return setXato("Sarlavha kamida 3 ta belgidan iborat bo'lsin.");
    if (!f.matn.trim()) return setXato("Maqola matnini kiriting.");
    saqlash.mutate({
      sarlavha: f.sarlavha.trim(),
      kategoriya: f.kategoriya,
      qisqacha: f.qisqacha.trim(),
      matn: f.matn,
      manbalar: f.manbalar.trim(),
      teglar: f.teglar.trim(),
    });
  }

  if (!isAdmin) {
    return <p className="text-sm text-[color:var(--c-6e6e73)]">Maqolani faqat administrator qo'sha oladi yoki tahrirlay oladi.</p>;
  }
  if (tahrir && isLoading) {
    return (
      <div className="flex items-center gap-2 text-sm text-[color:var(--c-6e6e73)]">
        <Loader2 className="w-4 h-4 animate-spin" /> Yuklanmoqda...
      </div>
    );
  }

  const ortga = tahrir ? `/bilim/${id}` : "/bilim";

  return (
    <div className="max-w-4xl space-y-4">
      <Link href={ortga} className="inline-flex items-center gap-1 text-sm text-[color:var(--c-0071e3)] hover:underline">
        <ArrowLeft className="w-4 h-4" /> Ortga
      </Link>
      <h1 className="text-2xl font-semibold text-[color:var(--c-1d1d1f)]">{tahrir ? "Maqolani tahrirlash" : "Yangi maqola"}</h1>

      <form onSubmit={yuborish} className="bg-[color:var(--surface)] rounded-xl shadow-sm p-6 space-y-4">
        <div className="grid sm:grid-cols-3 gap-4">
          <div className="sm:col-span-2 space-y-1.5">
            <Label htmlFor="b-sarlavha">Sarlavha</Label>
            <Input id="b-sarlavha" maxLength={200} value={f.sarlavha} onChange={(e) => setF({ ...f, sarlavha: e.target.value })} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="b-kategoriya">Bo'lim</Label>
            <select
              id="b-kategoriya"
              className="w-full h-9 rounded-md border border-[color:var(--c-e5e5ea)] bg-transparent px-2 text-sm"
              value={f.kategoriya}
              onChange={(e) => setF({ ...f, kategoriya: e.target.value })}
            >
              {(kat?.kategoriyalar ?? [{ kalit: "umumiy", nomi: "Umumiy", soni: 0 }]).map((k) => (
                <option key={k.kalit} value={k.kalit}>
                  {k.nomi}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="b-qisqacha">Qisqacha mazmuni (ro'yxatda ko'rinadi)</Label>
          <Textarea id="b-qisqacha" rows={2} maxLength={500} value={f.qisqacha} onChange={(e) => setF({ ...f, qisqacha: e.target.value })} />
        </div>

        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <Label htmlFor="b-matn">Matn</Label>
            <Button type="button" size="sm" variant="ghost" onClick={() => setKorish(!korish)}>
              {korish ? <Pencil className="w-3.5 h-3.5 mr-1" /> : <Eye className="w-3.5 h-3.5 mr-1" />}
              {korish ? "Tahrirlash" : "Ko'rinishi"}
            </Button>
          </div>
          {korish ? (
            <div className="min-h-[320px] rounded-md border border-[color:var(--c-e5e5ea)] p-4">
              {f.matn.trim() ? <MatnKorinish matn={f.matn} /> : <p className="text-sm text-[color:var(--c-6e6e73)]">Matn bo'sh.</p>}
            </div>
          ) : (
            <Textarea
              id="b-matn"
              rows={16}
              maxLength={50000}
              className="font-mono text-sm"
              value={f.matn}
              onChange={(e) => setF({ ...f, matn: e.target.value })}
            />
          )}
          <ul className="text-xs text-[color:var(--c-6e6e73)] space-y-0.5">
            {YORDAM.map((s) => (
              <li key={s}>{s}</li>
            ))}
          </ul>
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="b-manbalar">Manbalar (har biri alohida qatorda: hujjat nomi, band, havola)</Label>
          <Textarea id="b-manbalar" rows={4} maxLength={5000} value={f.manbalar} onChange={(e) => setF({ ...f, manbalar: e.target.value })} />
          <p className="text-xs text-[color:var(--c-6e6e73)]">Maqoladagi har bir raqam, formula yoki standart uchun manba ko'rsating.</p>
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="b-teglar">Teglar (vergul bilan, qidiruv uchun)</Label>
          <Input id="b-teglar" maxLength={300} value={f.teglar} onChange={(e) => setF({ ...f, teglar: e.target.value })} />
        </div>

        {xato && <p className="text-sm text-[color:var(--c-c0392b)]">{xato}</p>}

        <div className="flex justify-end gap-2">
          <Link
            href={ortga}
            className="inline-flex items-center px-4 h-9 rounded-md text-sm text-[color:var(--c-1d1d1f)] hover:bg-[color:var(--c-f5f5f7)]"
          >
            Bekor qilish
          </Link>
          <Button type="submit" disabled={saqlash.isPending}>
            {saqlash.isPending && <Loader2 className="w-4 h-4 mr-1 animate-spin" />}
            Saqlash
          </Button>
        </div>
      </form>
    </div>
  );
}
