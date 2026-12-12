import { useState, useEffect } from "react";
import { useLocation } from "wouter";
import { 
  useListInstrumentsPage, 
  useGetInstrumentSummary,
  getListInstrumentsPageQueryKey,
  type ListInstrumentsPageParams,
} from "@workspace/api-client-react";
import { keepPreviousData } from "@tanstack/react-query";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { formatDateUz } from "@/lib/utils";
import { Search, Plus, Loader2, Download, Printer, ChevronLeft, ChevronRight } from "lucide-react";
import { InstrumentStatus, ListInstrumentsStatus } from "@workspace/api-client-react";
import { useAuth } from "@/lib/auth";
import { SexSelect } from "@/lib/sexlar";

// Bir sahifada ko'rsatiladigan asboblar soni.
const SAHIFA = 50;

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

  const [page, setPage] = useState(0);
  // Filtr o'zgarsa birinchi sahifaga qaytamiz.
  useEffect(() => {
    setPage(0);
  }, [debouncedSearch, debouncedSex, statusFilter]);

  const { data: summary, isLoading: isSummaryLoading } = useGetInstrumentSummary();
  const pageParams: ListInstrumentsPageParams = {
    search: debouncedSearch || undefined,
    status: statusFilter === "all" ? undefined : statusFilter,
    sex: debouncedSex || undefined,
    limit: SAHIFA,
    offset: page * SAHIFA,
  };
  const { data: pageData, isLoading: isInstrumentsLoading, isFetching } = useListInstrumentsPage(pageParams, {
    query: { queryKey: getListInstrumentsPageQueryKey(pageParams), placeholderData: keepPreviousData },
  });
  const instruments = pageData?.items;
  const total = pageData?.total ?? 0;
  const pageCount = Math.max(1, Math.ceil(total / SAHIFA));

  // Oxirgi sahifadagi asboblar o'chirilsa, mavjud sahifaga qaytamiz.
  useEffect(() => {
    if (pageData && page > 0 && page >= pageCount) setPage(pageCount - 1);
  }, [pageData, page, pageCount]);

  const getStatusBadge = (status: InstrumentStatus, qolganKun: number) => {
    switch (status) {
      case 'active':
        return <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-[color:var(--c-d1fadf)] text-[color:var(--c-1a7f37)]">Soz ({qolganKun} kun)</span>;
      case 'due_soon':
        return <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-[color:var(--c-fef3c7)] text-[color:var(--c-b45309)]">Yaqinlashmoqda ({qolganKun} kun)</span>;
      case 'overdue':
        return <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-[color:var(--c-fee2e2)] text-[color:var(--c-c0392b)]">Muddati o'tgan ({Math.abs(qolganKun)} kun)</span>;
      case 'konservatsiya':
        return <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-[color:var(--c-f5f5f7)] text-[color:var(--c-6e6e73)]">Konservatsiyada</span>;
      default:
        return <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-[color:var(--c-f5f5f7)] text-[color:var(--c-6e6e73)]">{status}</span>;
    }
  };

  return (
    <div className="space-y-8 max-w-7xl mx-auto font-sans">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-semibold tracking-tight text-[color:var(--c-1d1d1f)]">Boshqaruv paneli</h1>
          <p className="text-[color:var(--c-6e6e73)] mt-1 text-sm">
            Zavoddagi barcha asboblarning qiyoslov holati.
          </p>
        </div>
        <div className="flex gap-3">
          <button
            className="flex items-center gap-2 px-4 py-2 bg-[color:var(--surface)] border border-[color:var(--c-e5e5ea)] rounded-lg text-sm font-medium text-[color:var(--c-1d1d1f)] hover:bg-[color:var(--c-f5f5f7)] transition-colors"
            data-testid="button-print-report"
            onClick={() => setLocation("/print")}
          >
            <Printer className="w-4 h-4 text-[color:var(--c-6e6e73)]" />
            Hisobot
          </button>
          <button
            className="flex items-center gap-2 px-4 py-2 bg-[color:var(--surface)] border border-[color:var(--c-e5e5ea)] rounded-lg text-sm font-medium text-[color:var(--c-1d1d1f)] hover:bg-[color:var(--c-f5f5f7)] transition-colors"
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
            <Download className="w-4 h-4 text-[color:var(--c-6e6e73)]" />
            Excel
          </button>
          {isAdmin && (
          <button 
            onClick={() => setLocation("/instruments/new")} 
            className="flex items-center gap-2 px-4 py-2 bg-gradient-to-r from-[color:var(--c-0071e3)] to-[color:var(--c-2563eb)] text-white rounded-lg text-sm font-medium hover:opacity-90 transition-opacity shadow-sm" 
            data-testid="button-add-instrument"
          >
            <Plus className="w-4 h-4" />
            Yangi qo'shish
          </button>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <div className="bg-gradient-to-br from-[color:var(--c-eff6ff)] to-[color:var(--c-dbeafe)] rounded-xl p-5 shadow-sm relative overflow-hidden border border-[color:var(--c-bfdbfe)]">
          <div className="absolute top-0 left-0 w-full h-[3px] bg-[color:var(--c-2563eb)]" />
          <h3 className="text-sm text-[color:var(--c-1e40af)]/80 font-medium mb-2">Jami asboblar</h3>
          {isSummaryLoading ? <Loader2 className="w-5 h-5 animate-spin text-[color:var(--c-1e40af)]" /> : (
            <div className="text-3xl font-semibold text-[color:var(--c-1e40af)]">{summary?.total || 0}</div>
          )}
        </div>
        <div className="bg-gradient-to-br from-[color:var(--c-ecfdf5)] to-[color:var(--c-d1fae5)] rounded-xl p-5 shadow-sm relative overflow-hidden border border-[color:var(--c-a7f3d0)]">
          <div className="absolute top-0 left-0 w-full h-[3px] bg-[color:var(--c-16a34a)]" />
          <h3 className="text-sm text-[color:var(--c-15803d)]/80 font-medium mb-2">Soz</h3>
          {isSummaryLoading ? <Loader2 className="w-5 h-5 animate-spin text-[color:var(--c-15803d)]" /> : (
            <div className="text-3xl font-semibold text-[color:var(--c-15803d)]">{summary?.active || 0}</div>
          )}
        </div>
        <div className="bg-gradient-to-br from-[color:var(--c-fffbeb)] to-[color:var(--c-fef3c7)] rounded-xl p-5 shadow-sm relative overflow-hidden border border-[color:var(--c-fde68a)]">
          <div className="absolute top-0 left-0 w-full h-[3px] bg-[color:var(--c-d97706)]" />
          <h3 className="text-sm text-[color:var(--c-b45309)]/80 font-medium mb-2">Yaqinlashmoqda</h3>
          {isSummaryLoading ? <Loader2 className="w-5 h-5 animate-spin text-[color:var(--c-b45309)]" /> : (
            <div className="text-3xl font-semibold text-[color:var(--c-b45309)]">{summary?.dueSoon || 0}</div>
          )}
        </div>
        <div className="bg-gradient-to-br from-[color:var(--c-fff1f2)] to-[color:var(--c-fee2e2)] rounded-xl p-5 shadow-sm relative overflow-hidden border border-[color:var(--c-fecaca)]">
          <div className="absolute top-0 left-0 w-full h-[3px] bg-[color:var(--c-dc2626)]" />
          <h3 className="text-sm text-[color:var(--c-b91c1c)]/80 font-medium mb-2">Muddati o'tgan</h3>
          {isSummaryLoading ? <Loader2 className="w-5 h-5 animate-spin text-[color:var(--c-b91c1c)]" /> : (
            <div className="text-3xl font-semibold text-[color:var(--c-b91c1c)]">{summary?.overdue || 0}</div>
          )}
        </div>
      </div>

      <div className="flex flex-col lg:flex-row gap-4 items-center justify-between bg-[color:var(--c-f0f7ff)] p-5 rounded-xl shadow-sm border border-[color:var(--c-e0e7ff)]">
        <div className="relative w-full lg:w-96 flex-shrink-0">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[color:var(--c-6e6e73)]" />
          <input 
            type="text"
            placeholder="Nomi yoki zavod raqami bo'yicha izlash..." 
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-9 pr-4 py-2 bg-[color:var(--c-f5f5f7)] text-[color:var(--c-1d1d1f)] text-sm rounded-lg border-none focus:ring-2 focus:ring-[color:var(--c-0071e3)] focus:bg-[color:var(--surface)] outline-none transition-all"
          />
        </div>
        <div className="flex flex-col sm:flex-row gap-4 w-full lg:w-auto">
          <div className="w-full sm:w-48">
            <SexSelect
              value={sexFilter}
              onChange={setSexFilter}
              placeholder="Barcha sexlar"
              aria-label="Sex bo'yicha saralash"
              className="w-full px-4 py-2 bg-[color:var(--c-f5f5f7)] text-[color:var(--c-1d1d1f)] text-sm rounded-lg border-none focus:ring-2 focus:ring-[color:var(--c-0071e3)] focus:bg-[color:var(--surface)] outline-none transition-all"
            />
          </div>
          <div className="w-full sm:w-48">
            <Select 
              value={statusFilter} 
              onValueChange={(val: any) => setStatusFilter(val)}
            >
              <SelectTrigger className="bg-[color:var(--c-f5f5f7)] border-none text-[color:var(--c-1d1d1f)] rounded-lg h-9 focus:ring-2 focus:ring-[color:var(--c-0071e3)]">
                <SelectValue placeholder="Holati bo'yicha filter" />
              </SelectTrigger>
              <SelectContent className="bg-[color:var(--surface)] border-[color:var(--c-e5e5ea)] rounded-xl shadow-lg">
                <SelectItem value="all">Barchasi</SelectItem>
                <SelectItem value="active">Soz (Active)</SelectItem>
                <SelectItem value="due_soon">Yaqinlashmoqda</SelectItem>
                <SelectItem value="overdue">Muddati o'tgan</SelectItem>
                <SelectItem value="konservatsiya">Konservatsiyada</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>
      </div>

      <div className={`bg-[color:var(--surface)] rounded-xl shadow-sm overflow-hidden transition-opacity ${isFetching && !isInstrumentsLoading ? "opacity-60" : ""}`}>
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="text-xs font-semibold text-[color:var(--c-3730a3)] uppercase tracking-wider bg-[color:var(--c-eef2ff)]">
              <tr>
                <th className="px-6 py-4 font-semibold">Nomi</th>
                <th className="px-6 py-4 font-semibold">Zavod Raqami</th>
                <th className="px-6 py-4 font-semibold">Sex</th>
                <th className="px-6 py-4 font-semibold">Keyingi Qiyoslov</th>
                <th className="px-6 py-4 font-semibold text-right">Holat</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[color:var(--c-e5e5ea)]">
              {isInstrumentsLoading ? (
                <tr>
                  <td colSpan={5} className="h-32 text-center">
                    <Loader2 className="w-6 h-6 animate-spin mx-auto text-[color:var(--c-6e6e73)]" />
                  </td>
                </tr>
              ) : instruments?.length === 0 ? (
                <tr>
                  <td colSpan={5} className="h-32 text-center text-[color:var(--c-6e6e73)]">
                    Ma'lumot topilmadi
                  </td>
                </tr>
              ) : (
                instruments?.map((inst) => (
                  <tr 
                    key={inst.id}
                    className="hover:bg-[color:var(--c-f5f5f7)] transition-colors cursor-pointer group"
                    onClick={() => setLocation(`/instruments/${inst.id}`)}
                  >
                    <td className="px-6 py-4 font-medium text-[color:var(--c-1d1d1f)]">{inst.nomi}</td>
                    <td className="px-6 py-4 text-[color:var(--c-6e6e73)] font-mono text-xs">{inst.zavodRaqami}</td>
                    <td className="px-6 py-4 text-[color:var(--c-1d1d1f)]">{inst.sex}</td>
                    <td className="px-6 py-4 text-[color:var(--c-1d1d1f)]">{formatDateUz(inst.keyingiQiyoslov)}</td>
                    <td className="px-6 py-4 text-right">
                      {getStatusBadge(inst.status, inst.qolganKun)}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
        {total > 0 && (
          <div className="flex items-center justify-between gap-4 px-6 py-3 border-t border-[color:var(--c-e5e5ea)] text-sm text-[color:var(--c-6e6e73)]">
            <span data-testid="text-page-range">
              {page * SAHIFA + 1}–{Math.min((page + 1) * SAHIFA, total)} / {total} ta asbob
            </span>
            {pageCount > 1 && (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setPage((p) => Math.max(0, p - 1))}
                  disabled={page === 0}
                  className="flex items-center gap-1 px-3 py-1.5 rounded-lg border border-[color:var(--c-e5e5ea)] bg-[color:var(--surface)] text-[color:var(--c-1d1d1f)] hover:bg-[color:var(--c-f5f5f7)] disabled:opacity-40 disabled:cursor-not-allowed"
                  data-testid="button-page-prev"
                >
                  <ChevronLeft className="w-4 h-4" />
                  Oldingi
                </button>
                <span className="tabular-nums">{page + 1} / {pageCount}</span>
                <button
                  type="button"
                  onClick={() => setPage((p) => Math.min(pageCount - 1, p + 1))}
                  disabled={page >= pageCount - 1}
                  className="flex items-center gap-1 px-3 py-1.5 rounded-lg border border-[color:var(--c-e5e5ea)] bg-[color:var(--surface)] text-[color:var(--c-1d1d1f)] hover:bg-[color:var(--c-f5f5f7)] disabled:opacity-40 disabled:cursor-not-allowed"
                  data-testid="button-page-next"
                >
                  Keyingi
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
