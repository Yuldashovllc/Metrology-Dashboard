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
  useRestoreInstrument,
  getListInstrumentsQueryKey,
  getListArchivedInstrumentsQueryKey,
  getGetInstrumentSummaryQueryKey,
  getGetInstrumentQueryKey,
  getGetInstrumentHistoryQueryKey,
} from "@workspace/api-client-react";
import { instrumentSchema, type InstrumentFormValues, formatDateUz, apiErrorText, BOSH_FORMA, formaToApi, apiToForma, HOLAT_NOMI, refreshInstruments } from "@/lib/utils";
import { KartaMaydonlari } from "@/components/karta-maydonlari";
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
import { ArrowLeft, Save, Archive, Loader2, Info, History, ArrowRight, QrCode, ClipboardList, RotateCcw, User } from "lucide-react";
import { QRCodeSVG } from "qrcode.react";
import { InstrumentStatus } from "@workspace/api-client-react";
import { useAuth } from "@/lib/auth";
import { SexSelect } from "@/lib/sexlar";
import { AsbobQiyoslash, TarixEtalonlari, useAsbobEtalonlari } from "@/components/asbob-qiyoslash";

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
  const restoreInstrument = useRestoreInstrument();
  const { data: history = [] } = useGetInstrumentHistory(instrumentId, {
    query: { enabled: !!instrumentId, queryKey: getGetInstrumentHistoryQueryKey(instrumentId) }
  });

  const { data: tarixEtalonlari = [] } = useAsbobEtalonlari(instrumentId);

  const form = useForm<InstrumentFormValues>({
    resolver: zodResolver(instrumentSchema),
    defaultValues: BOSH_FORMA,
  });

  useEffect(() => {
    if (instrument) {
      form.reset(apiToForma(instrument));
    }
  }, [instrument, form]);

  if (isLoading) {
    return (
      <div className="flex h-64 items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-[color:var(--c-6e6e73)]" />
      </div>
    );
  }

  if (error || !instrument) {
    return (
      <div className="flex h-64 flex-col items-center justify-center gap-4 text-center font-sans">
        <Info className="h-12 w-12 text-[color:var(--c-c0392b)]" />
        <div>
          <h2 className="text-xl font-semibold text-[color:var(--c-1d1d1f)]">Topilmadi</h2>
          <p className="text-[color:var(--c-6e6e73)] mt-1">Asbob ma'lumotlari topilmadi yoki xatolik yuz berdi.</p>
        </div>
        <button 
          onClick={() => setLocation("/")}
          className="px-4 py-2 bg-[color:var(--surface)] border border-[color:var(--c-e5e5ea)] text-[color:var(--c-1d1d1f)] rounded-lg text-sm font-medium hover:bg-[color:var(--c-f5f5f7)] transition-colors"
        >
          Ortga qaytish
        </button>
      </div>
    );
  }

  const onSubmit = (data: InstrumentFormValues) => {
    updateInstrument.mutate({ id: instrumentId, data: formaToApi(data) }, {
      onSuccess: () => {
        toast({ title: "Muvaffaqiyatli", description: "Ma'lumotlar yangilandi." });
        void refreshInstruments(queryClient);
        queryClient.invalidateQueries({ queryKey: getGetInstrumentSummaryQueryKey() });
        queryClient.invalidateQueries({ queryKey: getGetInstrumentQueryKey(instrumentId) });
        queryClient.invalidateQueries({ queryKey: getGetInstrumentHistoryQueryKey(instrumentId) });
      },
      onError: (err) => {
        toast({ title: "Xatolik", description: apiErrorText(err, "Saqlashda xatolik yuz berdi."), variant: "destructive" });
      }
    });
  };

  const refreshAll = () => {
    void refreshInstruments(queryClient);
    queryClient.invalidateQueries({ queryKey: getGetInstrumentSummaryQueryKey() });
    queryClient.invalidateQueries({ queryKey: getListArchivedInstrumentsQueryKey() });
    queryClient.invalidateQueries({ queryKey: getGetInstrumentQueryKey(instrumentId) });
    queryClient.invalidateQueries({ queryKey: getGetInstrumentHistoryQueryKey(instrumentId) });
  };

  // Hisobdan chiqarish: asbob o'chirilmaydi, arxivga o'tadi va tarixi saqlanadi.
  const onDelete = () => {
    deleteInstrument.mutate({ id: instrumentId }, {
      onSuccess: () => {
        toast({ title: "Hisobdan chiqarildi", description: "Asbob arxivga o'tkazildi. Uni \"Arxiv\" sahifasidan qayta tiklash mumkin." });
        refreshAll();
        setLocation("/");
      },
      onError: (err) => {
        toast({ title: "Xatolik", description: apiErrorText(err, "Hisobdan chiqarishda xatolik yuz berdi."), variant: "destructive" });
      }
    });
  };

  const onRestore = () => {
    restoreInstrument.mutate({ id: instrumentId }, {
      onSuccess: () => {
        toast({ title: "Qayta tiklandi", description: "Asbob yana ishlatilayotganlar ro'yxatida." });
        refreshAll();
      },
      onError: (err) => {
        toast({ title: "Xatolik", description: apiErrorText(err, "Qayta tiklashda xatolik yuz berdi."), variant: "destructive" });
      }
    });
  };

  const arxivda = instrument.holat === "hisobdan_chiqarilgan";
  const canEdit = isAdmin && !arxivda;

  const getStatusBadge = (status: InstrumentStatus, qolganKun: number) => {
    switch (status) {
      case 'active':
        return <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-[color:var(--c-d1fadf)] text-[color:var(--c-1a7f37)]">Soz ({qolganKun} kun qoldi)</span>;
      case 'due_soon':
        return <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-[color:var(--c-fef3c7)] text-[color:var(--c-b45309)]">Yaqinlashmoqda ({qolganKun} kun qoldi)</span>;
      case 'overdue':
        return <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-[color:var(--c-fee2e2)] text-[color:var(--c-c0392b)]">Muddati o'tgan ({Math.abs(qolganKun)} kun)</span>;
      case 'konservatsiya':
        return <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-[color:var(--c-f5f5f7)] text-[color:var(--c-6e6e73)]">Konservatsiyada</span>;
      default:
        return <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-[color:var(--c-f5f5f7)] text-[color:var(--c-6e6e73)]">{status}</span>;
    }
  };

  return (
    <div className="max-w-2xl mx-auto space-y-8 font-sans">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <button 
            onClick={() => setLocation("/")}
            className="p-2 text-[color:var(--c-6e6e73)] hover:text-[color:var(--c-1d1d1f)] bg-[color:var(--surface)] rounded-full border border-[color:var(--c-e5e5ea)] transition-colors"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div>
            <h1 className="text-2xl font-semibold tracking-tight text-[color:var(--c-1d1d1f)]">{instrument.nomi}</h1>
            <p className="text-sm text-[color:var(--c-6e6e73)] font-mono mt-1">SN: {instrument.zavodRaqami}</p>
          </div>
        </div>
        <div className="flex items-center gap-3">
          {getStatusBadge(instrument.status, instrument.qolganKun)}
          {instrument.holat === "tamirda" && (
            <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-[color:var(--c-fef3c7)] text-[color:var(--c-b45309)]">{HOLAT_NOMI.tamirda}</span>
          )}
          <button
            type="button"
            onClick={() => setLocation(`/requests?instrumentId=${instrumentId}`)}
            className="flex items-center gap-2 px-3 py-1.5 bg-[color:var(--surface)] border border-[color:var(--c-e5e5ea)] text-[color:var(--c-1d1d1f)] rounded-lg text-xs font-medium hover:bg-[color:var(--c-f5f5f7)] transition-colors"
          >
            <ClipboardList className="w-4 h-4" />
            So'rov yuborish
          </button>
        </div>
      </div>

      {arxivda && (
        <div className="rounded-xl border border-[color:var(--c-e5e5ea)] bg-[color:var(--c-fef3c7)] px-5 py-4 flex flex-col sm:flex-row sm:items-center gap-3">
          <Archive className="w-5 h-5 text-[color:var(--c-b45309)] shrink-0" />
          <div className="flex-1">
            <p className="text-sm font-semibold text-[color:var(--c-b45309)]">Bu asbob hisobdan chiqarilgan</p>
            <p className="text-xs text-[color:var(--c-b45309)] mt-0.5">
              {instrument.hisobdanChiqarilganAt ? `${new Date(instrument.hisobdanChiqarilganAt).toLocaleDateString("uz-UZ")} kuni. ` : ""}
              Ro'yxatlarda, statistikada va eslatmalarda ko'rinmaydi.
            </p>
          </div>
          {isAdmin && (
            <button
              type="button"
              onClick={onRestore}
              disabled={restoreInstrument.isPending}
              className="flex items-center justify-center gap-2 px-4 py-2 bg-[color:var(--c-0071e3)] text-white rounded-lg text-sm font-medium hover:bg-[color:var(--c-0071e3)]/90 transition-colors disabled:opacity-50"
            >
              <RotateCcw className="w-4 h-4" />
              {restoreInstrument.isPending ? "Tiklanmoqda..." : "Qayta tiklash"}
            </button>
          )}
        </div>
      )}

      <div className="bg-[color:var(--surface)] rounded-xl shadow-sm p-6 lg:p-8">
        <div className="mb-6">
          <h2 className="text-lg font-semibold text-[color:var(--c-1d1d1f)]">{canEdit ? "Tahrirlash" : "Asbob ma'lumotlari"}</h2>
          <p className="text-[color:var(--c-6e6e73)] text-sm mt-1">
            {canEdit
              ? "Asbob ma'lumotlarini o'zgartirish"
              : arxivda
                ? "Hisobdan chiqarilgan asbobni tahrirlab bo'lmaydi. Avval qayta tiklang."
                : "Faqat ko'rish uchun. O'zgartirish bo'lim xodimida."}
          </p>
        </div>

        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
            {/* Sex vakili (viewer) uchun maydonlar faqat o'qish rejimida */}
            <fieldset disabled={!canEdit} className="space-y-6 disabled:opacity-90">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <FormField
                control={form.control}
                name="nomi"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-xs font-medium text-[color:var(--c-6e6e73)] uppercase tracking-wide">Asbob nomi</FormLabel>
                    <FormControl>
                      <input 
                        type="text" 
                        {...field} 
                        className="w-full px-4 py-2 bg-[color:var(--c-f5f5f7)] text-[color:var(--c-1d1d1f)] text-sm rounded-lg border-none focus:ring-2 focus:ring-[color:var(--c-0071e3)] focus:bg-[color:var(--surface)] outline-none transition-all"
                      />
                    </FormControl>
                    <FormMessage className="text-[color:var(--c-c0392b)] text-xs" />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="zavodRaqami"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-xs font-medium text-[color:var(--c-6e6e73)] uppercase tracking-wide">Zavod raqami</FormLabel>
                    <FormControl>
                      <input 
                        type="text" 
                        {...field} 
                        className="w-full px-4 py-2 bg-[color:var(--c-f5f5f7)] text-[color:var(--c-1d1d1f)] text-sm rounded-lg border-none font-mono focus:ring-2 focus:ring-[color:var(--c-0071e3)] focus:bg-[color:var(--surface)] outline-none transition-all"
                      />
                    </FormControl>
                    <FormMessage className="text-[color:var(--c-c0392b)] text-xs" />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="sex"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-xs font-medium text-[color:var(--c-6e6e73)] uppercase tracking-wide">Sex / Bo'lim</FormLabel>
                    <FormControl>
                      <SexSelect
                        value={field.value}
                        onChange={field.onChange}
                        onBlur={field.onBlur}
                        name={field.name}
                        className="w-full px-4 py-2 bg-[color:var(--c-f5f5f7)] text-[color:var(--c-1d1d1f)] text-sm rounded-lg border-none focus:ring-2 focus:ring-[color:var(--c-0071e3)] focus:bg-[color:var(--surface)] outline-none transition-all"
                      />
                    </FormControl>
                    <FormMessage className="text-[color:var(--c-c0392b)] text-xs" />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="keyingiQiyoslov"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-xs font-medium text-[color:var(--c-6e6e73)] uppercase tracking-wide">Keyingi qiyoslov sanasi</FormLabel>
                    <FormControl>
                      <input 
                        type="date" 
                        {...field} 
                        className="w-full px-4 py-2 bg-[color:var(--c-f5f5f7)] text-[color:var(--c-1d1d1f)] text-sm rounded-lg border-none focus:ring-2 focus:ring-[color:var(--c-0071e3)] focus:bg-[color:var(--surface)] outline-none transition-all"
                      />
                    </FormControl>
                    <FormMessage className="text-[color:var(--c-c0392b)] text-xs" />
                  </FormItem>
                )}
              />
            </div>

            <FormField
              control={form.control}
              name="izoh"
              render={({ field }) => (
                <FormItem>
                  <FormLabel className="text-xs font-medium text-[color:var(--c-6e6e73)] uppercase tracking-wide">Izoh (ixtiyoriy)</FormLabel>
                  <FormControl>
                    <textarea 
                      className="w-full px-4 py-3 bg-[color:var(--c-f5f5f7)] text-[color:var(--c-1d1d1f)] text-sm rounded-lg border-none resize-none h-24 focus:ring-2 focus:ring-[color:var(--c-0071e3)] focus:bg-[color:var(--surface)] outline-none transition-all" 
                      {...field} 
                    />
                  </FormControl>
                  <FormMessage className="text-[color:var(--c-c0392b)] text-xs" />
                </FormItem>
              )}
            />

            <KartaMaydonlari control={form.control} setValue={form.setValue} />

            </fieldset>

            {canEdit && (
            <div className="flex flex-col-reverse sm:flex-row justify-between items-center gap-4 pt-6 border-t border-[color:var(--c-e5e5ea)]">
              <AlertDialog>
                <AlertDialogTrigger asChild>
                  <button 
                    type="button" 
                    className="flex items-center gap-2 px-4 py-2 bg-[color:var(--c-fee2e2)] text-[color:var(--c-c0392b)] rounded-lg text-sm font-medium hover:bg-[color:var(--c-fee2e2)]/80 transition-colors w-full sm:w-auto justify-center"
                  >
                    <Archive className="w-4 h-4" />
                    Hisobdan chiqarish
                  </button>
                </AlertDialogTrigger>
                <AlertDialogContent className="rounded-xl border-none shadow-lg">
                  <AlertDialogHeader>
                    <AlertDialogTitle className="text-[color:var(--c-1d1d1f)]">Asbobni hisobdan chiqarasizmi?</AlertDialogTitle>
                    <AlertDialogDescription className="text-[color:var(--c-6e6e73)]">
                      Asbob ro'yxatlar, statistika va eslatmalardan olinadi, lekin ma'lumoti va qiyoslov tarixi arxivda saqlanadi. Keyin "Arxiv" sahifasidan qayta tiklash mumkin.
                    </AlertDialogDescription>
                  </AlertDialogHeader>
                  <AlertDialogFooter>
                    <AlertDialogCancel className="rounded-lg text-[color:var(--c-1d1d1f)] hover:bg-[color:var(--c-f5f5f7)] border-[color:var(--c-e5e5ea)]">Bekor qilish</AlertDialogCancel>
                    <AlertDialogAction 
                      onClick={onDelete} 
                      className="bg-[color:var(--c-c0392b)] hover:bg-[color:var(--c-c0392b)]/90 text-white rounded-lg border-none"
                    >
                      {deleteInstrument.isPending ? "Chiqarilmoqda..." : "Ha, hisobdan chiqarish"}
                    </AlertDialogAction>
                  </AlertDialogFooter>
                </AlertDialogContent>
              </AlertDialog>

              <div className="flex gap-3 w-full sm:w-auto justify-end">
                <button 
                  type="button" 
                  onClick={() => setLocation("/")}
                  className="px-4 py-2 bg-[color:var(--surface)] border border-[color:var(--c-e5e5ea)] text-[color:var(--c-1d1d1f)] rounded-lg text-sm font-medium hover:bg-[color:var(--c-f5f5f7)] transition-colors"
                >
                  Bekor qilish
                </button>
                <button 
                  type="submit" 
                  disabled={updateInstrument.isPending || !form.formState.isDirty}
                  className="flex items-center gap-2 px-4 py-2 bg-[color:var(--c-0071e3)] text-white rounded-lg text-sm font-medium hover:bg-[color:var(--c-0071e3)]/90 transition-colors disabled:opacity-50"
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
      <div className="bg-[color:var(--surface)] rounded-xl shadow-sm overflow-hidden">
        <div className="px-6 py-5 border-b border-[color:var(--c-f5f5f7)] flex items-center gap-2">
          <QrCode className="w-4 h-4 text-[color:var(--c-6e6e73)]" />
          <h2 className="text-sm font-semibold text-[color:var(--c-1d1d1f)]">QR Kod</h2>
        </div>
        <div className="px-6 py-6 flex flex-col sm:flex-row items-center gap-6">
          <div className="p-3 border-2 border-[color:var(--c-e5e5ea)] rounded-xl shrink-0">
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
            <p className="text-sm font-semibold text-[color:var(--c-1d1d1f)]">Asbob QR kodi</p>
            <p className="text-xs text-[color:var(--c-6e6e73)] mt-1">
              Ushbu kodni skanerlang — asbob sahifasi to'g'ridan-to'g'ri ochiladi.
              Chop etish uchun yorliq sahifasini oching.
            </p>
            <a
              href={`/instruments/${instrumentId}/label`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 mt-3 px-4 py-2 bg-[color:var(--c-0f172a)] text-white text-xs font-medium rounded-lg hover:bg-[color:var(--c-1e293b)] transition-colors"
            >
              <QrCode className="w-3.5 h-3.5" />
              Yorliq chop etish
            </a>
          </div>
        </div>
      </div>

      {canEdit && (
        <div className="bg-[color:var(--surface)] rounded-xl shadow-sm p-6">
          <AsbobQiyoslash
            instrumentId={instrumentId}
            mpiOy={instrument.mpiOy}
            oxirgiQiyoslov={instrument.oxirgiQiyoslov}
            tashkilot={instrument.tashkilot}
          />
        </div>
      )}

      <div className="bg-[color:var(--surface)] rounded-xl shadow-sm overflow-hidden">
        <div className="px-6 py-5 border-b border-[color:var(--c-f5f5f7)] flex items-center gap-2">
          <History className="w-4 h-4 text-[color:var(--c-6e6e73)]" />
          <h2 className="text-sm font-semibold text-[color:var(--c-1d1d1f)]">Qiyoslov tarixi</h2>
          {history.length > 0 && (
            <span className="ml-auto text-xs font-semibold text-[color:var(--c-6e6e73)] bg-[color:var(--c-f0f4ff)] px-2 py-0.5 rounded-full">
              {history.length} ta o'zgarish
            </span>
          )}
        </div>

        {history.length === 0 ? (
          <div className="px-6 py-10 text-center">
            <History className="w-8 h-8 text-[color:var(--c-e5e5ea)] mx-auto mb-3" />
            <p className="text-sm text-[color:var(--c-6e6e73)]">Hozircha o'zgarishlar yo'q.</p>
            <p className="text-xs text-[color:var(--c-94a3b8)] mt-1">Qiyoslov sanasi o'zgartirilganda, asbob hisobdan chiqarilganda yoki tiklanganda bu yerda ko'rinadi.</p>
          </div>
        ) : (
          <div className="divide-y divide-[color:var(--c-f5f5f7)]">
            {[...history].reverse().map((entry, idx) => (
              <div key={entry.id} className="px-6 py-4 flex items-center gap-4">
                <div className={`w-2 h-2 rounded-full shrink-0 ${idx === 0 ? "bg-[color:var(--c-0071e3)]" : "bg-[color:var(--c-e5e5ea)]"}`} />
                <div className="flex-1 min-w-0">
                  {entry.eskiSana === entry.yangiSana ? (
                    <p className="text-sm font-semibold text-[color:var(--c-1d1d1f)]">{entry.izoh || "O'zgarish"}</p>
                  ) : (
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-sm font-mono text-[color:var(--c-c0392b)] line-through">{formatDateUz(entry.eskiSana)}</span>
                      <ArrowRight className="w-3.5 h-3.5 text-[color:var(--c-6e6e73)] shrink-0" />
                      <span className="text-sm font-mono font-semibold text-[color:var(--c-1a7f37)]">{formatDateUz(entry.yangiSana)}</span>
                    </div>
                  )}
                  {entry.izoh && entry.eskiSana !== entry.yangiSana && (
                    <p className="text-xs text-[color:var(--c-6e6e73)] mt-0.5">{entry.izoh}</p>
                  )}
                  <TarixEtalonlari etalonlar={tarixEtalonlari.filter((t) => t.historyId === entry.id)} />
                  <p className="text-xs text-[color:var(--c-94a3b8)] mt-0.5 flex items-center gap-1">
                    <User className="w-3 h-3" />
                    {entry.changedBy ?? "noma'lum (eski yozuv)"}
                  </p>
                </div>
                <div className="text-right shrink-0">
                  <p className="text-xs text-[color:var(--c-6e6e73)]">
                    {new Date(entry.changedAt).toLocaleDateString("uz-UZ", {
                      day: "2-digit",
                      month: "2-digit",
                      year: "numeric",
                    })}
                  </p>
                  <p className="text-xs text-[color:var(--c-94a3b8)]">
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
