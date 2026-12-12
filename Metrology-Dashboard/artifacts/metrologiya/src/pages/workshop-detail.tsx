import { useParams, useLocation } from "wouter";
import { useListInstruments, getListInstrumentsQueryKey, InstrumentStatus } from "@workspace/api-client-react";
import { useAuth } from "@/lib/auth";
import { ArrowLeft, Loader2, Plus, Download, Printer } from "lucide-react";
import { formatDateUz } from "@/lib/utils";

function getStatusBadge(status: InstrumentStatus, qolganKun: number) {
  switch (status) {
    case "active":
      return (
        <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-[color:var(--c-d1fadf)] text-[color:var(--c-1a7f37)]">
          Soz ({qolganKun} kun)
        </span>
      );
    case "due_soon":
      return (
        <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-[color:var(--c-fef3c7)] text-[color:var(--c-b45309)]">
          Yaqinlashmoqda ({qolganKun} kun)
        </span>
      );
    case "overdue":
      return (
        <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-[color:var(--c-fee2e2)] text-[color:var(--c-c0392b)]">
          Muddati o'tgan ({Math.abs(qolganKun)} kun)
        </span>
      );
    case "konservatsiya":
      return <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-[color:var(--c-f5f5f7)] text-[color:var(--c-6e6e73)]">Konservatsiyada</span>;
    default:
      return (
        <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-[color:var(--c-f5f5f7)] text-[color:var(--c-6e6e73)]">
          {status}
        </span>
      );
  }
}

export default function WorkshopDetail() {
  const { sex } = useParams<{ sex: string }>();
  const workshopName = decodeURIComponent(sex ?? "");
  const [, setLocation] = useLocation();
  const { isAdmin } = useAuth();

  const { data: instruments, isLoading } = useListInstruments(
    { sex: workshopName },
    { query: { enabled: !!workshopName, queryKey: getListInstrumentsQueryKey({ sex: workshopName }) } }
  );

  const active = instruments?.filter((i) => i.status === "active").length ?? 0;
  const dueSoon = instruments?.filter((i) => i.status === "due_soon").length ?? 0;
  const overdue = instruments?.filter((i) => i.status === "overdue").length ?? 0;
  const total = instruments?.length ?? 0;

  const handleExport = () => {
    const params = new URLSearchParams({ sex: workshopName });
    window.open(`/api/instruments/export?${params.toString()}`, "_blank");
  };

  const handlePrint = () => {
    const params = new URLSearchParams({ sex: workshopName });
    setLocation(`/print?${params.toString()}`);
  };

  return (
    <div className="space-y-8 max-w-5xl mx-auto">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <button
            onClick={() => setLocation("/workshops")}
            className="w-9 h-9 flex items-center justify-center rounded-lg border border-[color:var(--c-e5e5ea)] bg-[color:var(--surface)] text-[color:var(--c-6e6e73)] hover:bg-[color:var(--c-f5f5f7)] transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <div>
            <h1 className="text-3xl font-semibold tracking-tight text-[color:var(--c-1d1d1f)]">{workshopName}</h1>
            <p className="text-[color:var(--c-6e6e73)] mt-1 text-sm">Sex asboblarining qiyoslov holati</p>
          </div>
        </div>
        <div className="flex gap-2">
          <button
            onClick={handlePrint}
            className="flex items-center gap-2 px-4 py-2 bg-[color:var(--surface)] border border-[color:var(--c-e5e5ea)] rounded-lg text-sm font-medium text-[color:var(--c-1d1d1f)] hover:bg-[color:var(--c-f5f5f7)] transition-colors"
          >
            <Printer className="w-4 h-4 text-[color:var(--c-6e6e73)]" />
            Hisobot
          </button>
          <button
            onClick={handleExport}
            className="flex items-center gap-2 px-4 py-2 bg-[color:var(--surface)] border border-[color:var(--c-e5e5ea)] rounded-lg text-sm font-medium text-[color:var(--c-1d1d1f)] hover:bg-[color:var(--c-f5f5f7)] transition-colors"
          >
            <Download className="w-4 h-4 text-[color:var(--c-6e6e73)]" />
            Excel
          </button>
          {isAdmin && (
          <button
            onClick={() => setLocation(`/instruments/new`)}
            className="flex items-center gap-2 px-4 py-2 bg-gradient-to-r from-[color:var(--c-0071e3)] to-[color:var(--c-2563eb)] text-white rounded-lg text-sm font-medium hover:opacity-90 transition-opacity"
          >
            <Plus className="w-4 h-4" />
            Yangi qo'shish
          </button>
          )}
        </div>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-gradient-to-br from-[color:var(--c-eff6ff)] to-[color:var(--c-dbeafe)] rounded-xl p-5 shadow-sm border border-[color:var(--c-bfdbfe)] relative overflow-hidden">
          <div className="absolute top-0 left-0 w-full h-[3px] bg-[color:var(--c-2563eb)]" />
          <p className="text-xs text-[color:var(--c-1e40af)]/80 font-medium mb-1">Jami</p>
          <p className="text-3xl font-semibold text-[color:var(--c-1e40af)]">{isLoading ? "—" : total}</p>
        </div>
        <div className="bg-gradient-to-br from-[color:var(--c-ecfdf5)] to-[color:var(--c-d1fae5)] rounded-xl p-5 shadow-sm border border-[color:var(--c-a7f3d0)] relative overflow-hidden">
          <div className="absolute top-0 left-0 w-full h-[3px] bg-[color:var(--c-16a34a)]" />
          <p className="text-xs text-[color:var(--c-15803d)]/80 font-medium mb-1">Soz</p>
          <p className="text-3xl font-semibold text-[color:var(--c-15803d)]">{isLoading ? "—" : active}</p>
        </div>
        <div className="bg-gradient-to-br from-[color:var(--c-fffbeb)] to-[color:var(--c-fef3c7)] rounded-xl p-5 shadow-sm border border-[color:var(--c-fde68a)] relative overflow-hidden">
          <div className="absolute top-0 left-0 w-full h-[3px] bg-[color:var(--c-d97706)]" />
          <p className="text-xs text-[color:var(--c-b45309)]/80 font-medium mb-1">Yaqinlashmoqda</p>
          <p className="text-3xl font-semibold text-[color:var(--c-b45309)]">{isLoading ? "—" : dueSoon}</p>
        </div>
        <div className="bg-gradient-to-br from-[color:var(--c-fff1f2)] to-[color:var(--c-fee2e2)] rounded-xl p-5 shadow-sm border border-[color:var(--c-fecaca)] relative overflow-hidden">
          <div className="absolute top-0 left-0 w-full h-[3px] bg-[color:var(--c-dc2626)]" />
          <p className="text-xs text-[color:var(--c-b91c1c)]/80 font-medium mb-1">Muddati o'tgan</p>
          <p className="text-3xl font-semibold text-[color:var(--c-b91c1c)]">{isLoading ? "—" : overdue}</p>
        </div>
      </div>

      <div className="bg-[color:var(--surface)] rounded-xl shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="text-xs font-semibold text-[color:var(--c-3730a3)] uppercase tracking-wider bg-[color:var(--c-eef2ff)]">
              <tr>
                <th className="px-6 py-4 font-semibold">Asbob nomi</th>
                <th className="px-6 py-4 font-semibold">Zavod raqami</th>
                <th className="px-6 py-4 font-semibold">Keyingi qiyoslov</th>
                <th className="px-6 py-4 font-semibold text-right">Holat</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[color:var(--c-e5e5ea)]">
              {isLoading ? (
                <tr>
                  <td colSpan={4} className="h-32 text-center">
                    <Loader2 className="w-6 h-6 animate-spin mx-auto text-[color:var(--c-6e6e73)]" />
                  </td>
                </tr>
              ) : instruments?.length === 0 ? (
                <tr>
                  <td colSpan={4} className="h-32 text-center text-[color:var(--c-6e6e73)] text-sm">
                    Bu sexda asboblar topilmadi.
                  </td>
                </tr>
              ) : (
                instruments?.map((inst) => (
                  <tr
                    key={inst.id}
                    className="hover:bg-[color:var(--c-f5f5f7)] transition-colors cursor-pointer"
                    onClick={() => setLocation(`/instruments/${inst.id}`)}
                  >
                    <td className="px-6 py-4 font-medium text-[color:var(--c-1d1d1f)]">{inst.nomi}</td>
                    <td className="px-6 py-4 text-[color:var(--c-6e6e73)] font-mono text-xs">{inst.zavodRaqami}</td>
                    <td className="px-6 py-4 text-[color:var(--c-1d1d1f)]">{formatDateUz(inst.keyingiQiyoslov)}</td>
                    <td className="px-6 py-4 text-right">{getStatusBadge(inst.status, inst.qolganKun)}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
