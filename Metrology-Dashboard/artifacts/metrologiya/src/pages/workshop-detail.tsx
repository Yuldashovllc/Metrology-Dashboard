import { useParams, useLocation } from "wouter";
import { useListInstruments, getListInstrumentsQueryKey, InstrumentStatus } from "@workspace/api-client-react";
import { useAuth } from "@/lib/auth";
import { ArrowLeft, Loader2, Plus, Download, Printer } from "lucide-react";
import { formatDateUz } from "@/lib/utils";

function getStatusBadge(status: InstrumentStatus, qolganKun: number) {
  switch (status) {
    case "active":
      return (
        <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-[#D1FADF] text-[#1A7F37]">
          Soz ({qolganKun} kun)
        </span>
      );
    case "due_soon":
      return (
        <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-[#FEF3C7] text-[#B45309]">
          Yaqinlashmoqda ({qolganKun} kun)
        </span>
      );
    case "overdue":
      return (
        <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-[#FEE2E2] text-[#C0392B]">
          Muddati o'tgan ({Math.abs(qolganKun)} kun)
        </span>
      );
    default:
      return (
        <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-[#F5F5F7] text-[#6E6E73]">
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
            className="w-9 h-9 flex items-center justify-center rounded-lg border border-[#E5E5EA] bg-white text-[#6E6E73] hover:bg-[#F5F5F7] transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <div>
            <h1 className="text-3xl font-semibold tracking-tight text-[#1D1D1F]">{workshopName}</h1>
            <p className="text-[#6E6E73] mt-1 text-sm">Sex asboblarining qiyoslov holati</p>
          </div>
        </div>
        <div className="flex gap-2">
          <button
            onClick={handlePrint}
            className="flex items-center gap-2 px-4 py-2 bg-white border border-[#E5E5EA] rounded-lg text-sm font-medium text-[#1D1D1F] hover:bg-[#F5F5F7] transition-colors"
          >
            <Printer className="w-4 h-4 text-[#6E6E73]" />
            Hisobot
          </button>
          <button
            onClick={handleExport}
            className="flex items-center gap-2 px-4 py-2 bg-white border border-[#E5E5EA] rounded-lg text-sm font-medium text-[#1D1D1F] hover:bg-[#F5F5F7] transition-colors"
          >
            <Download className="w-4 h-4 text-[#6E6E73]" />
            Excel
          </button>
          {isAdmin && (
          <button
            onClick={() => setLocation(`/instruments/new`)}
            className="flex items-center gap-2 px-4 py-2 bg-gradient-to-r from-[#0071E3] to-[#2563EB] text-white rounded-lg text-sm font-medium hover:opacity-90 transition-opacity"
          >
            <Plus className="w-4 h-4" />
            Yangi qo'shish
          </button>
          )}
        </div>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-gradient-to-br from-[#EFF6FF] to-[#DBEAFE] rounded-xl p-5 shadow-sm border border-[#BFDBFE] relative overflow-hidden">
          <div className="absolute top-0 left-0 w-full h-[3px] bg-[#2563EB]" />
          <p className="text-xs text-[#1E40AF]/80 font-medium mb-1">Jami</p>
          <p className="text-3xl font-semibold text-[#1E40AF]">{isLoading ? "—" : total}</p>
        </div>
        <div className="bg-gradient-to-br from-[#ECFDF5] to-[#D1FAE5] rounded-xl p-5 shadow-sm border border-[#A7F3D0] relative overflow-hidden">
          <div className="absolute top-0 left-0 w-full h-[3px] bg-[#16A34A]" />
          <p className="text-xs text-[#15803D]/80 font-medium mb-1">Soz</p>
          <p className="text-3xl font-semibold text-[#15803D]">{isLoading ? "—" : active}</p>
        </div>
        <div className="bg-gradient-to-br from-[#FFFBEB] to-[#FEF3C7] rounded-xl p-5 shadow-sm border border-[#FDE68A] relative overflow-hidden">
          <div className="absolute top-0 left-0 w-full h-[3px] bg-[#D97706]" />
          <p className="text-xs text-[#B45309]/80 font-medium mb-1">Yaqinlashmoqda</p>
          <p className="text-3xl font-semibold text-[#B45309]">{isLoading ? "—" : dueSoon}</p>
        </div>
        <div className="bg-gradient-to-br from-[#FFF1F2] to-[#FEE2E2] rounded-xl p-5 shadow-sm border border-[#FECACA] relative overflow-hidden">
          <div className="absolute top-0 left-0 w-full h-[3px] bg-[#DC2626]" />
          <p className="text-xs text-[#B91C1C]/80 font-medium mb-1">Muddati o'tgan</p>
          <p className="text-3xl font-semibold text-[#B91C1C]">{isLoading ? "—" : overdue}</p>
        </div>
      </div>

      <div className="bg-white rounded-xl shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="text-xs font-semibold text-[#3730A3] uppercase tracking-wider bg-[#EEF2FF]">
              <tr>
                <th className="px-6 py-4 font-semibold">Asbob nomi</th>
                <th className="px-6 py-4 font-semibold">Zavod raqami</th>
                <th className="px-6 py-4 font-semibold">Keyingi qiyoslov</th>
                <th className="px-6 py-4 font-semibold text-right">Holat</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E5E5EA]">
              {isLoading ? (
                <tr>
                  <td colSpan={4} className="h-32 text-center">
                    <Loader2 className="w-6 h-6 animate-spin mx-auto text-[#6E6E73]" />
                  </td>
                </tr>
              ) : instruments?.length === 0 ? (
                <tr>
                  <td colSpan={4} className="h-32 text-center text-[#6E6E73] text-sm">
                    Bu sexda asboblar topilmadi.
                  </td>
                </tr>
              ) : (
                instruments?.map((inst) => (
                  <tr
                    key={inst.id}
                    className="hover:bg-[#F5F5F7] transition-colors cursor-pointer"
                    onClick={() => setLocation(`/instruments/${inst.id}`)}
                  >
                    <td className="px-6 py-4 font-medium text-[#1D1D1F]">{inst.nomi}</td>
                    <td className="px-6 py-4 text-[#6E6E73] font-mono text-xs">{inst.zavodRaqami}</td>
                    <td className="px-6 py-4 text-[#1D1D1F]">{formatDateUz(inst.keyingiQiyoslov)}</td>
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
