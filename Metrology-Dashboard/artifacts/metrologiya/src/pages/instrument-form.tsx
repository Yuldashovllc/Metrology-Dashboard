import { useLocation } from "wouter";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useQueryClient } from "@tanstack/react-query";
import { useCreateInstrument, getListInstrumentsQueryKey, getGetInstrumentSummaryQueryKey } from "@workspace/api-client-react";
import { instrumentSchema, type InstrumentFormValues, apiErrorText, BOSH_FORMA, formaToApi } from "@/lib/utils";
import { KartaMaydonlari } from "@/components/karta-maydonlari";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { useToast } from "@/hooks/use-toast";
import { ArrowLeft, Save } from "lucide-react";
import { SexSelect } from "@/lib/sexlar";

export default function InstrumentForm() {
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const createInstrument = useCreateInstrument();

  const form = useForm<InstrumentFormValues>({
    resolver: zodResolver(instrumentSchema),
    defaultValues: BOSH_FORMA,
  });

  const onSubmit = (data: InstrumentFormValues) => {
    createInstrument.mutate({ data: formaToApi(data) }, {
      onSuccess: () => {
        toast({ title: "Muvaffaqiyatli", description: "Yangi asbob qo'shildi." });
        queryClient.invalidateQueries({ queryKey: getListInstrumentsQueryKey() });
        queryClient.invalidateQueries({ queryKey: getGetInstrumentSummaryQueryKey() });
        setLocation("/");
      },
      onError: (error) => {
        toast({ 
          title: "Xatolik", 
          description: apiErrorText(error, "Saqlashda xatolik yuz berdi."), 
          variant: "destructive" 
        });
      }
    });
  };

  return (
    <div className="max-w-2xl mx-auto space-y-8 font-sans">
      <div className="flex items-center gap-4">
        <button 
          onClick={() => setLocation("/")}
          className="p-2 text-[color:var(--c-6e6e73)] hover:text-[color:var(--c-1d1d1f)] bg-[color:var(--surface)] rounded-full border border-[color:var(--c-e5e5ea)] transition-colors"
        >
          <ArrowLeft className="w-5 h-5" />
        </button>
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-[color:var(--c-1d1d1f)]">Yangi asbob qo'shish</h1>
        </div>
      </div>

      <div className="bg-[color:var(--surface)] rounded-xl shadow-sm p-6 lg:p-8">
        <div className="mb-6">
          <h2 className="text-lg font-semibold text-[color:var(--c-1d1d1f)]">Asbob ma'lumotlari</h2>
          <p className="text-[color:var(--c-6e6e73)] text-sm mt-1">Barcha majburiy maydonlarni to'ldiring.</p>
        </div>
        
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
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
                        placeholder="Masalan: Manometr" 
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
                        placeholder="SN-123456" 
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
                      placeholder="Qo'shimcha ma'lumotlar..." 
                      className="w-full px-4 py-3 bg-[color:var(--c-f5f5f7)] text-[color:var(--c-1d1d1f)] text-sm rounded-lg border-none resize-none h-24 focus:ring-2 focus:ring-[color:var(--c-0071e3)] focus:bg-[color:var(--surface)] outline-none transition-all" 
                      {...field} 
                    />
                  </FormControl>
                  <FormMessage className="text-[color:var(--c-c0392b)] text-xs" />
                </FormItem>
              )}
            />

            <KartaMaydonlari control={form.control} setValue={form.setValue} />

            <div className="flex justify-end gap-3 pt-4 border-t border-[color:var(--c-e5e5ea)]">
              <button 
                type="button" 
                onClick={() => setLocation("/")}
                className="px-4 py-2 bg-[color:var(--surface)] border border-[color:var(--c-e5e5ea)] text-[color:var(--c-1d1d1f)] rounded-lg text-sm font-medium hover:bg-[color:var(--c-f5f5f7)] transition-colors"
              >
                Bekor qilish
              </button>
              <button 
                type="submit" 
                disabled={createInstrument.isPending}
                className="flex items-center gap-2 px-4 py-2 bg-[color:var(--c-0071e3)] text-white rounded-lg text-sm font-medium hover:bg-[color:var(--c-0071e3)]/90 transition-colors disabled:opacity-50"
              >
                {createInstrument.isPending ? "Saqlanmoqda..." : (
                  <>
                    <Save className="w-4 h-4" />
                    Saqlash
                  </>
                )}
              </button>
            </div>
          </form>
        </Form>
      </div>
    </div>
  );
}
