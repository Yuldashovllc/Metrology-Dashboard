import { useEffect } from "react";
import { useLocation, useParams } from "wouter";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useQueryClient } from "@tanstack/react-query";
import { 
  useGetInstrument,
  useGetInstrumentHistory,
  useUpdateInstrument, 
  useDeleteInstrument,
  getListInstrumentsQueryKey,
  getGetInstrumentSummaryQueryKey,
  getGetInstrumentQueryKey,
  getGetInstrumentHistoryQueryKey,
} from "@workspace/api-client-react";
import { instrumentSchema, type InstrumentFormValues, formatDateUz } from "@/lib/utils";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { useToast } from "@/hooks/use-toast";
import { ArrowLeft, Save, Trash2, Loader2, Info, History, ArrowRight, QrCode, ClipboardList } from "lucide-react";
import { QRCodeSVG } from "qrcode.react";
import { InstrumentStatus } from "@workspace/api-client-react";
import { useAuth } from "@/lib/auth";

export default function InstrumentDetail() {
  const { id } = useParams();
  const instrumentId = parseInt(id || "0", 10);
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const { isAdmin } = useAuth();

  const { data: instrument, isLoading, error } = useGetInstrument(instrumentId, {
    query: {
      enabled: !!instrumentId,
      queryKey: getGetInstrumentQueryKey(instrumentId),
    }
  });

  const updateInstrument = useUpdateInstrument();
  const deleteInstrument = useDeleteInstrument();
  const { data: history = [] } = useGetInstrumentHistory(instrumentId, {
    query: { enabled: !!instrumentId, queryKey: getGetInstrumentHistoryQueryKey(instrumentId) }
  });

  const form = useForm<InstrumentFormValues>({
    resolver: zodResolver(instrumentSchema),
    defaultValues: {
      nomi: "",
      zavodRaqami: "",
      sex: "",
      keyingiQiyoslov: "",
      izoh: "",
    }
  });

  useEffect(() => {
    if (instrument) {
      form.reset({
        nomi: instrument.nomi,
        zavodRaqami: instrument.zavodRaqami,
        sex: instrument.sex,
        keyingiQiyoslov: instrument.keyingiQiyoslov,
        izoh: instrument.izoh || "",
      });
    }
  }, [instrument, form]);

  if (isLoading) {
    return (
      <div className="flex h-64 items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-[#6E6E73]" />
      </div>
    );
  }

  if (error || !instrument) {
    return (
      <div className="flex h-64 flex-col items-center justify-center gap-4 text-center font-sans">
        <Info className="h-12 w-12 text-[#C0392B]" />
        <div>
          <h2 className="text-xl font-semibold text-[#1D1D1F]">Topilmadi</h2>
          <p className="text-[#6E6E73] mt-1">Asbob ma'lumotlari topilmadi yoki xatolik yuz berdi.</p>
        </div>
        <button 
          onClick={() => setLocation("/")}
          className="px-4 py-2 bg-white border border-[#E5E5EA] text-[#1D1D1F] rounded-lg text-sm font-medium hover:bg-[#F5F5F7] transition-colors"
        >
          Ortga qaytish
        </button>
      </div>
    );
  }

  const onSubmit = (data: InstrumentFormValues) => {
    updateInstrument.mutate({ id: instrumentId, data }, {
      onSuccess: () => {
        toast({ title: "Muvaffaqiyatli", description: "Ma'lumotlar yangilandi." });
        queryClient.invalidateQueries({ queryKey: getListInstrumentsQueryKey() });
        queryClient.invalidateQueries({ queryKey: getGetInstrumentSummaryQueryKey() });
        queryClient.invalidateQueries({ queryKey: getGetInstrumentQueryKey(instrumentId) });
        queryClient.invalidateQueries({ queryKey: getGetInstrumentHistoryQueryKey(instrumentId) });
      },
      onError: () => {
        toast({ title: "Xatolik", description: "Saqlashda xatolik yuz berdi.", variant: "destructive" });
      }
    });
  };

  const onDelete = () => {
    deleteInstrument.mutate({ id: instrumentId }, {
      onSuccess: () => {
        toast({ title: "O'chirildi", description: "Asbob tizimdan o'chirildi." });
        queryClient.invalidateQueries({ queryKey: getListInstrumentsQueryKey() });
        queryClient.invalidateQueries({ queryKey: getGetInstrumentSummaryQueryKey() });
        setLocation("/");
      },
      onError: () => {
        toast({ title: "Xatolik", description: "O'chirishda xatolik yuz berdi.", variant: "destructive" });
      }
    });
  };

  const getStatusBadge = (status: InstrumentStatus, qolganKun: number) => {
    switch (status) {
      case 'active':
        return <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-[#D1FADF] text-[#1A7F37]">Soz ({qolganKun} kun qoldi)</span>;
      case 'due_soon':
        return <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-[#FEF3C7] text-[#B45309]">Yaqinlashmoqda ({qolganKun} kun qoldi)</span>;
      case 'overdue':
        return <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-[#FEE2E2] text-[#C0392B]">Muddati o'tgan ({Math.abs(qolganKun)} kun)</span>;
      default:
        return <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-[#F5F5F7] text-[#6E6E73]">{status}</span>;
    }
  };

  return (
    <div className="max-w-2xl mx-auto space-y-8 font-sans">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <button 
            onClick={() => setLocation("/")}
            className="p-2 text-[#6E6E73] hover:text-[#1D1D1F] bg-white rounded-full border border-[#E5E5EA] transition-colors"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div>
            <h1 className="text-2xl font-semibold tracking-tight text-[#1D1D1F]">{instrument.nomi}</h1>
            <p className="text-sm text-[#6E6E73] font-mono mt-1">SN: {instrument.zavodRaqami}</p>
          </div>
        </div>
        <div className="flex items-center gap-3">
          {getStatusBadge(instrument.status, instrument.qolganKun)}
          <button
            type="button"
            onClick={() => setLocation(`/requests?instrumentId=${instrumentId}`)}
            className="flex items-center gap-2 px-3 py-1.5 bg-white border border-[#E5E5EA] text-[#1D1D1F] rounded-lg text-xs font-medium hover:bg-[#F5F5F7] transition-colors"
          >
            <ClipboardList className="w-4 h-4" />
            So'rov yuborish
          </button>
        </div>
      </div>

      <div className="bg-white rounded-xl shadow-sm p-6 lg:p-8">
        <div className="mb-6">
          <h2 className="text-lg font-semibold text-[#1D1D1F]">{isAdmin ? "Tahrirlash" : "Asbob ma'lumotlari"}</h2>
          <p className="text-[#6E6E73] text-sm mt-1">
            {isAdmin ? "Asbob ma'lumotlarini o'zgartirish" : "Faqat ko'rish uchun. O'zgartirish bo'lim xodimida."}
          </p>
        </div>

        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
            {/* Sex vakili (viewer) uchun maydonlar faqat o'qish rejimida */}
            <fieldset disabled={!isAdmin} className="space-y-6 disabled:opacity-90">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <FormField
                control={form.control}
                name="nomi"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-xs font-medium text-[#6E6E73] uppercase tracking-wide">Asbob nomi</FormLabel>
                    <FormControl>
                      <input 
                        type="text" 
                        {...field} 
                        className="w-full px-4 py-2 bg-[#F5F5F7] text-[#1D1D1F] text-sm rounded-lg border-none focus:ring-2 focus:ring-[#0071E3] focus:bg-white outline-none transition-all"
                      />
                    </FormControl>
                    <FormMessage className="text-[#C0392B] text-xs" />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="zavodRaqami"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-xs font-medium text-[#6E6E73] uppercase tracking-wide">Zavod raqami</FormLabel>
                    <FormControl>
                      <input 
                        type="text" 
                        {...field} 
                        className="w-full px-4 py-2 bg-[#F5F5F7] text-[#1D1D1F] text-sm rounded-lg border-none font-mono focus:ring-2 focus:ring-[#0071E3] focus:bg-white outline-none transition-all"
                      />
                    </FormControl>
                    <FormMessage className="text-[#C0392B] text-xs" />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="sex"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-xs font-medium text-[#6E6E73] uppercase tracking-wide">Sex / Bo'lim</FormLabel>
                    <FormControl>
                      <input 
                        type="text" 
                        {...field} 
                        className="w-full px-4 py-2 bg-[#F5F5F7] text-[#1D1D1F] text-sm rounded-lg border-none focus:ring-2 focus:ring-[#0071E3] focus:bg-white outline-none transition-all"
                      />
                    </FormControl>
                    <FormMessage className="text-[#C0392B] text-xs" />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="keyingiQiyoslov"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-xs font-medium text-[#6E6E73] uppercase tracking-wide">Keyingi qiyoslov sanasi</FormLabel>
                    <FormControl>
                      <input 
                        type="date" 
                        {...field} 
                        className="w-full px-4 py-2 bg-[#F5F5F7] text-[#1D1D1F] text-sm rounded-lg border-none focus:ring-2 focus:ring-[#0071E3] focus:bg-white outline-none transition-all"
                      />
                    </FormControl>
                    <FormMessage className="text-[#C0392B] text-xs" />
                  </FormItem>
                )}
              />
            </div>

            <FormField
              control={form.control}
              name="izoh"
              render={({ field }) => (
                <FormItem>
                  <FormLabel className="text-xs font-medium text-[#6E6E73] uppercase tracking-wide">Izoh (ixtiyoriy)</FormLabel>
                  <FormControl>
                    <textarea 
                      className="w-full px-4 py-3 bg-[#F5F5F7] text-[#1D1D1F] text-sm rounded-lg border-none resize-none h-24 focus:ring-2 focus:ring-[#0071E3] focus:bg-white outline-none transition-all" 
                      {...field} 
                    />
                  </FormControl>
                  <FormMessage className="text-[#C0392B] text-xs" />
                </FormItem>
              )}
            />

            </fieldset>

            {isAdmin && (
            <div className="flex flex-col-reverse sm:flex-row justify-between items-center gap-4 pt-6 border-t border-[#E5E5EA]">
              <AlertDialog>
                <AlertDialogTrigger asChild>
                  <button 
                    type="button" 
                    className="flex items-center gap-2 px-4 py-2 bg-[#FEE2E2] text-[#C0392B] rounded-lg text-sm font-medium hover:bg-[#FEE2E2]/80 transition-colors w-full sm:w-auto justify-center"
                  >
                    <Trash2 className="w-4 h-4" />
                    O'chirish
                  </button>
                </AlertDialogTrigger>
                <AlertDialogContent className="rounded-xl border-none shadow-lg">
                  <AlertDialogHeader>
                    <AlertDialogTitle className="text-[#1D1D1F]">Asbobni o'chirishni tasdiqlaysizmi?</AlertDialogTitle>
                    <AlertDialogDescription className="text-[#6E6E73]">
                      Ushbu amalni ortga qaytarib bo'lmaydi. Bu asbob haqidagi barcha ma'lumotlar tizimdan o'chib ketadi.
                    </AlertDialogDescription>
                  </AlertDialogHeader>
                  <AlertDialogFooter>
                    <AlertDialogCancel className="rounded-lg text-[#1D1D1F] hover:bg-[#F5F5F7] border-[#E5E5EA]">Bekor qilish</AlertDialogCancel>
                    <AlertDialogAction 
                      onClick={onDelete} 
                      className="bg-[#C0392B] hover:bg-[#C0392B]/90 text-white rounded-lg border-none"
                    >
                      {deleteInstrument.isPending ? "O'chirilmoqda..." : "Ha, o'chirish"}
                    </AlertDialogAction>
                  </AlertDialogFooter>
                </AlertDialogContent>
              </AlertDialog>

              <div className="flex gap-3 w-full sm:w-auto justify-end">
                <button 
                  type="button" 
                  onClick={() => setLocation("/")}
                  className="px-4 py-2 bg-white border border-[#E5E5EA] text-[#1D1D1F] rounded-lg text-sm font-medium hover:bg-[#F5F5F7] transition-colors"
                >
                  Bekor qilish
                </button>
                <button 
                  type="submit" 
                  disabled={updateInstrument.isPending || !form.formState.isDirty}
                  className="flex items-center gap-2 px-4 py-2 bg-[#0071E3] text-white rounded-lg text-sm font-medium hover:bg-[#0071E3]/90 transition-colors disabled:opacity-50"
                >
                  {updateInstrument.isPending ? "Saqlanmoqda..." : (
                    <>
                      <Save className="w-4 h-4" />
                      Saqlash
                    </>
                  )}
                </button>
              </div>
            </div>
            )}
          </form>
        </Form>
      </div>
      <div className="bg-white rounded-xl shadow-sm overflow-hidden">
        <div className="px-6 py-5 border-b border-[#F5F5F7] flex items-center gap-2">
          <QrCode className="w-4 h-4 text-[#6E6E73]" />
          <h2 className="text-sm font-semibold text-[#1D1D1F]">QR Kod</h2>
        </div>
        <div className="px-6 py-6 flex flex-col sm:flex-row items-center gap-6">
          <div className="p-3 border-2 border-[#E5E5EA] rounded-xl shrink-0">
            <QRCodeSVG
              value={`${window.location.origin}/instruments/${instrumentId}`}
              size={120}
              level="M"
              fgColor="#0F172A"
              bgColor="#ffffff"
              includeMargin={false}
            />
          </div>
          <div className="flex-1 min-w-0 text-center sm:text-left">
            <p className="text-sm font-semibold text-[#1D1D1F]">Asbob QR kodi</p>
            <p className="text-xs text-[#6E6E73] mt-1">
              Ushbu kodni skanerlang — asbob sahifasi to'g'ridan-to'g'ri ochiladi.
              Chop etish uchun yorliq sahifasini oching.
            </p>
            <a
              href={`/instruments/${instrumentId}/label`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 mt-3 px-4 py-2 bg-[#0F172A] text-white text-xs font-medium rounded-lg hover:bg-[#1E293B] transition-colors"
            >
              <QrCode className="w-3.5 h-3.5" />
              Yorliq chop etish
            </a>
          </div>
        </div>
      </div>

      <div className="bg-white rounded-xl shadow-sm overflow-hidden">
        <div className="px-6 py-5 border-b border-[#F5F5F7] flex items-center gap-2">
          <History className="w-4 h-4 text-[#6E6E73]" />
          <h2 className="text-sm font-semibold text-[#1D1D1F]">Qiyoslov tarixi</h2>
          {history.length > 0 && (
            <span className="ml-auto text-xs font-semibold text-[#6E6E73] bg-[#F0F4FF] px-2 py-0.5 rounded-full">
              {history.length} ta o'zgarish
            </span>
          )}
        </div>

        {history.length === 0 ? (
          <div className="px-6 py-10 text-center">
            <History className="w-8 h-8 text-[#E5E5EA] mx-auto mb-3" />
            <p className="text-sm text-[#6E6E73]">Hozircha o'zgarishlar yo'q.</p>
            <p className="text-xs text-[#94A3B8] mt-1">Qiyoslov sanasi o'zgartirilganda bu yerda ko'rinadi.</p>
          </div>
        ) : (
          <div className="divide-y divide-[#F5F5F7]">
            {[...history].reverse().map((entry, idx) => (
              <div key={entry.id} className="px-6 py-4 flex items-center gap-4">
                <div className={`w-2 h-2 rounded-full shrink-0 ${idx === 0 ? "bg-[#0071E3]" : "bg-[#E5E5EA]"}`} />
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-sm font-mono text-[#C0392B] line-through">{formatDateUz(entry.eskiSana)}</span>
                    <ArrowRight className="w-3.5 h-3.5 text-[#6E6E73] shrink-0" />
                    <span className="text-sm font-mono font-semibold text-[#1A7F37]">{formatDateUz(entry.yangiSana)}</span>
                  </div>
                  {entry.izoh && (
                    <p className="text-xs text-[#6E6E73] mt-0.5">{entry.izoh}</p>
                  )}
                </div>
                <div className="text-right shrink-0">
                  <p className="text-xs text-[#6E6E73]">
                    {new Date(entry.changedAt).toLocaleDateString("uz-UZ", {
                      day: "2-digit",
                      month: "2-digit",
                      year: "numeric",
                    })}
                  </p>
                  <p className="text-xs text-[#94A3B8]">
                    {new Date(entry.changedAt).toLocaleTimeString("uz-UZ", {
                      hour: "2-digit",
                      minute: "2-digit",
                    })}
                  </p>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
