import { useState, useEffect } from "react";
import { useLocation } from "wouter";
import { 
  useListInstruments, 
  useGetInstrumentSummary 
} from "@workspace/api-client-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { formatDateUz } from "@/lib/utils";
import { Search, Plus, Loader2, Download, Printer } from "lucide-react";
import { InstrumentStatus, ListInstrumentsStatus } from "@workspace/api-client-react";
import { useAuth } from "@/lib/auth";

export default function Dashboard() {
  const [, setLocation] = useLocation();
  const { isAdmin } = useAuth();
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<ListInstrumentsStatus | "all">("all");
  const [sexFilter, setSexFilter] = useState("");
  const [debouncedSex, setDebouncedSex] = useState("");
  
  // Debounce search
  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedSearch(search);
      setDebouncedSex(sexFilter);
    }, 500);
    return () => clearTimeout(handler);
  }, [search, sexFilter]);

  const { data: summary, isLoading: isSummaryLoading } = useGetInstrumentSummary();
  const { data: instruments, isLoading: isInstrumentsLoading } = useListInstruments({
    search: debouncedSearch || undefined,
    status: statusFilter === "all" ? undefined : statusFilter,
    sex: debouncedSex || undefined,
  });

  const getStatusBadge = (status: InstrumentStatus, qolganKun: number) => {
    switch (status) {
      case 'active':
        return <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-[#D1FADF] text-[#1A7F37]">Soz ({qolganKun} kun)</span>;
      case 'due_soon':
        return <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-[#FEF3C7] text-[#B45309]">Yaqinlashmoqda ({qolganKun} kun)</span>;
      case 'overdue':
        return <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-[#FEE2E2] text-[#C0392B]">Muddati o'tgan ({Math.abs(qolganKun)} kun)</span>;
      default:
        return <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-[#F5F5F7] text-[#6E6E73]">{status}</span>;
    }
  };

  return (
    <div className="space-y-8 max-w-7xl mx-auto font-sans">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-semibold tracking-tight text-[#1D1D1F]">Boshqaruv paneli</h1>
          <p className="text-[#6E6E73] mt-1 text-sm">
            Zavoddagi barcha asboblarning qiyoslov holati.
          </p>
        </div>
        <div className="flex gap-3">
          <button
            className="flex items-center gap-2 px-4 py-2 bg-white border border-[#E5E5EA] rounded-lg text-sm font-medium text-[#1D1D1F] hover:bg-[#F5F5F7] transition-colors"
            data-testid="button-print-report"
            onClick={() => setLocation("/print")}
          >
            <Printer className="w-4 h-4 text-[#6E6E73]" />
            Hisobot
          </button>
          <button
            className="flex items-center gap-2 px-4 py-2 bg-white border border-[#E5E5EA] rounded-lg text-sm font-medium text-[#1D1D1F] hover:bg-[#F5F5F7] transition-colors"
            data-testid="button-export-excel"
            onClick={() => {
              const params = new URLSearchParams();
              if (debouncedSearch) params.set("search", debouncedSearch);
              if (statusFilter !== "all") params.set("status", statusFilter);
              if (debouncedSex) params.set("sex", debouncedSex);
              const query = params.toString();
              window.open(`/api/instruments/export${query ? "?" + query : ""}`, "_blank");
            }}
          >
            <Download className="w-4 h-4 text-[#6E6E73]" />
            Excel
          </button>
          {isAdmin && (
          <button 
            onClick={() => setLocation("/instruments/new")} 
            className="flex items-center gap-2 px-4 py-2 bg-gradient-to-r from-[#0071E3] to-[#2563EB] text-white rounded-lg text-sm font-medium hover:opacity-90 transition-opacity shadow-sm" 
            data-testid="button-add-instrument"
          >
            <Plus className="w-4 h-4" />
            Yangi qo'shish
          </button>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <div className="bg-gradient-to-br from-[#EFF6FF] to-[#DBEAFE] rounded-xl p-5 shadow-sm relative overflow-hidden border border-[#BFDBFE]">
          <div className="absolute top-0 left-0 w-full h-[3px] bg-[#2563EB]" />
          <h3 className="text-sm text-[#1E40AF]/80 font-medium mb-2">Jami asboblar</h3>
          {isSummaryLoading ? <Loader2 className="w-5 h-5 animate-spin text-[#1E40AF]" /> : (
            <div className="text-3xl font-semibold text-[#1E40AF]">{summary?.total || 0}</div>
          )}
        </div>
        <div className="bg-gradient-to-br from-[#ECFDF5] to-[#D1FAE5] rounded-xl p-5 shadow-sm relative overflow-hidden border border-[#A7F3D0]">
          <div className="absolute top-0 left-0 w-full h-[3px] bg-[#16A34A]" />
          <h3 className="text-sm text-[#15803D]/80 font-medium mb-2">Soz</h3>
          {isSummaryLoading ? <Loader2 className="w-5 h-5 animate-spin text-[#15803D]" /> : (
            <div className="text-3xl font-semibold text-[#15803D]">{summary?.active || 0}</div>
          )}
        </div>
        <div className="bg-gradient-to-br from-[#FFFBEB] to-[#FEF3C7] rounded-xl p-5 shadow-sm relative overflow-hidden border border-[#FDE68A]">
          <div className="absolute top-0 left-0 w-full h-[3px] bg-[#D97706]" />
          <h3 className="text-sm text-[#B45309]/80 font-medium mb-2">Yaqinlashmoqda</h3>
          {isSummaryLoading ? <Loader2 className="w-5 h-5 animate-spin text-[#B45309]" /> : (
            <div className="text-3xl font-semibold text-[#B45309]">{summary?.dueSoon || 0}</div>
          )}
        </div>
        <div className="bg-gradient-to-br from-[#FFF1F2] to-[#FEE2E2] rounded-xl p-5 shadow-sm relative overflow-hidden border border-[#FECACA]">
          <div className="absolute top-0 left-0 w-full h-[3px] bg-[#DC2626]" />
          <h3 className="text-sm text-[#B91C1C]/80 font-medium mb-2">Muddati o'tgan</h3>
          {isSummaryLoading ? <Loader2 className="w-5 h-5 animate-spin text-[#B91C1C]" /> : (
            <div className="text-3xl font-semibold text-[#B91C1C]">{summary?.overdue || 0}</div>
          )}
        </div>
      </div>

      <div className="flex flex-col lg:flex-row gap-4 items-center justify-between bg-[#F0F7FF] p-5 rounded-xl shadow-sm border border-[#E0E7FF]">
        <div className="relative w-full lg:w-96 flex-shrink-0">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[#6E6E73]" />
          <input 
            type="text"
            placeholder="Nomi yoki zavod raqami bo'yicha izlash..." 
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-9 pr-4 py-2 bg-[#F5F5F7] text-[#1D1D1F] text-sm rounded-lg border-none focus:ring-2 focus:ring-[#0071E3] focus:bg-white outline-none transition-all"
          />
        </div>
        <div className="flex flex-col sm:flex-row gap-4 w-full lg:w-auto">
          <div className="w-full sm:w-48">
            <input 
              type="text"
              placeholder="Sex / Bo'lim (Masalan: 1-Sex)" 
              value={sexFilter}
              onChange={(e) => setSexFilter(e.target.value)}
              className="w-full px-4 py-2 bg-[#F5F5F7] text-[#1D1D1F] text-sm rounded-lg border-none focus:ring-2 focus:ring-[#0071E3] focus:bg-white outline-none transition-all"
            />
          </div>
          <div className="w-full sm:w-48">
            <Select 
              value={statusFilter} 
              onValueChange={(val: any) => setStatusFilter(val)}
            >
              <SelectTrigger className="bg-[#F5F5F7] border-none text-[#1D1D1F] rounded-lg h-9 focus:ring-2 focus:ring-[#0071E3]">
                <SelectValue placeholder="Holati bo'yicha filter" />
              </SelectTrigger>
              <SelectContent className="bg-white border-[#E5E5EA] rounded-xl shadow-lg">
                <SelectItem value="all">Barchasi</SelectItem>
                <SelectItem value="active">Soz (Active)</SelectItem>
                <SelectItem value="due_soon">Yaqinlashmoqda</SelectItem>
                <SelectItem value="overdue">Muddati o'tgan</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>
      </div>

      <div className="bg-white rounded-xl shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="text-xs font-semibold text-[#3730A3] uppercase tracking-wider bg-[#EEF2FF]">
              <tr>
                <th className="px-6 py-4 font-semibold">Nomi</th>
                <th className="px-6 py-4 font-semibold">Zavod Raqami</th>
                <th className="px-6 py-4 font-semibold">Sex</th>
                <th className="px-6 py-4 font-semibold">Keyingi Qiyoslov</th>
                <th className="px-6 py-4 font-semibold text-right">Holat</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E5E5EA]">
              {isInstrumentsLoading ? (
                <tr>
                  <td colSpan={5} className="h-32 text-center">
                    <Loader2 className="w-6 h-6 animate-spin mx-auto text-[#6E6E73]" />
                  </td>
                </tr>
              ) : instruments?.length === 0 ? (
                <tr>
                  <td colSpan={5} className="h-32 text-center text-[#6E6E73]">
                    Ma'lumot topilmadi
                  </td>
                </tr>
              ) : (
                instruments?.map((inst) => (
                  <tr 
                    key={inst.id}
                    className="hover:bg-[#F5F5F7] transition-colors cursor-pointer group"
                    onClick={() => setLocation(`/instruments/${inst.id}`)}
                  >
                    <td className="px-6 py-4 font-medium text-[#1D1D1F]">{inst.nomi}</td>
                    <td className="px-6 py-4 text-[#6E6E73] font-mono text-xs">{inst.zavodRaqami}</td>
                    <td className="px-6 py-4 text-[#1D1D1F]">{inst.sex}</td>
                    <td className="px-6 py-4 text-[#1D1D1F]">{formatDateUz(inst.keyingiQiyoslov)}</td>
                    <td className="px-6 py-4 text-right">
                      {getStatusBadge(inst.status, inst.qolganKun)}
                    </td>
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
