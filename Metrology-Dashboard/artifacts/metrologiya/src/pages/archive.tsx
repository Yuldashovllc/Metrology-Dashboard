import { Link } from "wouter";
import { useQueryClient } from "@tanstack/react-query";
import {
  useListArchivedInstruments,
  useRestoreInstrument,
  getListArchivedInstrumentsQueryKey,
  getListInstrumentsQueryKey,
  getGetInstrumentSummaryQueryKey,
} from "@workspace/api-client-react";
import { Archive, Loader2, RotateCcw } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/lib/auth";
import { apiErrorText } from "@/lib/utils";

// Hisobdan chiqarilgan asboblar. Ular o'chirilmaydi: tarixi saqlanadi va qayta tiklash mumkin.
export default function ArchivePage() {
  const { isAdmin } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const { data: rows = [], isLoading } = useListArchivedInstruments();
  const restore = useRestoreInstrument();

  const onRestore = (id: number, nomi: string) => {
    restore.mutate({ id }, {
      onSuccess: () => {
        toast({ title: "Qayta tiklandi", description: `${nomi} yana ishlatilayotganlar ro'yxatida.` });
        queryClient.invalidateQueries({ queryKey: getListArchivedInstrumentsQueryKey() });
        queryClient.invalidateQueries({ queryKey: getListInstrumentsQueryKey() });
        queryClient.invalidateQueries({ queryKey: getGetInstrumentSummaryQueryKey() });
      },
      onError: (err) => {
        toast({ title: "Xatolik", description: apiErrorText(err, "Qayta tiklashda xatolik yuz berdi."), variant: "destructive" });
      },
    });
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6 font-sans">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-[color:var(--c-1d1d1f)] flex items-center gap-2">
          <Archive className="w-6 h-6" /> Arxiv
        </h1>
        <p className="text-sm text-[color:var(--c-6e6e73)] mt-1">
          Hisobdan chiqarilgan asboblar. Ular ro'yxat, statistika va eslatmalarda ko'rinmaydi, lekin ma'lumoti va tarixi saqlanadi.
        </p>
      </div>

      <div className="bg-[color:var(--surface)] rounded-xl shadow-sm overflow-hidden">
        {isLoading ? (
          <div className="flex h-40 items-center justify-center">
            <Loader2 className="h-6 w-6 animate-spin text-[color:var(--c-6e6e73)]" />
          </div>
        ) : rows.length === 0 ? (
          <div className="px-6 py-12 text-center text-sm text-[color:var(--c-6e6e73)]">Arxiv bo'sh.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-xs uppercase tracking-wide text-[color:var(--c-6e6e73)] border-b border-[color:var(--c-f5f5f7)]">
                  <th className="px-6 py-3 font-medium">Asbob</th>
                  <th className="px-6 py-3 font-medium">Zavod raqami</th>
                  <th className="px-6 py-3 font-medium">Sex</th>
                  <th className="px-6 py-3 font-medium">Chiqarilgan sana</th>
                  {isAdmin && <th className="px-6 py-3" />}
                </tr>
              </thead>
              <tbody className="divide-y divide-[color:var(--c-f5f5f7)]">
                {rows.map((r) => (
                  <tr key={r.id}>
                    <td className="px-6 py-3">
                      <Link href={`/instruments/${r.id}`} className="font-medium text-[color:var(--c-0071e3)] hover:underline">
                        {r.nomi}
                      </Link>
                    </td>
                    <td className="px-6 py-3 font-mono text-[color:var(--c-1d1d1f)]">{r.zavodRaqami}</td>
                    <td className="px-6 py-3 text-[color:var(--c-1d1d1f)]">{r.sex}</td>
                    <td className="px-6 py-3 text-[color:var(--c-6e6e73)]">
                      {r.hisobdanChiqarilganAt ? new Date(r.hisobdanChiqarilganAt).toLocaleDateString("uz-UZ") : "—"}
                    </td>
                    {isAdmin && (
                      <td className="px-6 py-3 text-right">
                        <button
                          type="button"
                          onClick={() => onRestore(r.id, r.nomi)}
                          disabled={restore.isPending}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[color:var(--surface)] border border-[color:var(--c-e5e5ea)] text-[color:var(--c-1d1d1f)] rounded-lg text-xs font-medium hover:bg-[color:var(--c-f5f5f7)] transition-colors disabled:opacity-50"
                        >
                          <RotateCcw className="w-3.5 h-3.5" /> Qayta tiklash
                        </button>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
