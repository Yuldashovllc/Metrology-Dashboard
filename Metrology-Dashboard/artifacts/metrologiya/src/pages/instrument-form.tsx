import { useLocation } from "wouter";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useQueryClient } from "@tanstack/react-query";
import { useCreateInstrument, getListInstrumentsQueryKey, getGetInstrumentSummaryQueryKey } from "@workspace/api-client-react";
import { instrumentSchema, type InstrumentFormValues } from "@/lib/utils";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { useToast } from "@/hooks/use-toast";
import { ArrowLeft, Save } from "lucide-react";

export default function InstrumentForm() {
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const createInstrument = useCreateInstrument();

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

  const onSubmit = (data: InstrumentFormValues) => {
    createInstrument.mutate({ data }, {
      onSuccess: () => {
        toast({ title: "Muvaffaqiyatli", description: "Yangi asbob qo'shildi." });
        queryClient.invalidateQueries({ queryKey: getListInstrumentsQueryKey() });
        queryClient.invalidateQueries({ queryKey: getGetInstrumentSummaryQueryKey() });
        setLocation("/");
      },
      onError: (error) => {
        toast({ 
          title: "Xatolik", 
          description: "Saqlashda xatolik yuz berdi.", 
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
          className="p-2 text-[#6E6E73] hover:text-[#1D1D1F] bg-white rounded-full border border-[#E5E5EA] transition-colors"
        >
          <ArrowLeft className="w-5 h-5" />
        </button>
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-[#1D1D1F]">Yangi asbob qo'shish</h1>
        </div>
      </div>

      <div className="bg-white rounded-xl shadow-sm p-6 lg:p-8">
        <div className="mb-6">
          <h2 className="text-lg font-semibold text-[#1D1D1F]">Asbob ma'lumotlari</h2>
          <p className="text-[#6E6E73] text-sm mt-1">Barcha majburiy maydonlarni to'ldiring.</p>
        </div>
        
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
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
                        placeholder="Masalan: Manometr" 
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
                        placeholder="SN-123456" 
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
                        placeholder="Masalan: 1-Sex" 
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
                      placeholder="Qo'shimcha ma'lumotlar..." 
                      className="w-full px-4 py-3 bg-[#F5F5F7] text-[#1D1D1F] text-sm rounded-lg border-none resize-none h-24 focus:ring-2 focus:ring-[#0071E3] focus:bg-white outline-none transition-all" 
                      {...field} 
                    />
                  </FormControl>
                  <FormMessage className="text-[#C0392B] text-xs" />
                </FormItem>
              )}
            />

            <div className="flex justify-end gap-3 pt-4 border-t border-[#E5E5EA]">
              <button 
                type="button" 
                onClick={() => setLocation("/")}
                className="px-4 py-2 bg-white border border-[#E5E5EA] text-[#1D1D1F] rounded-lg text-sm font-medium hover:bg-[#F5F5F7] transition-colors"
              >
                Bekor qilish
              </button>
              <button 
                type="submit" 
                disabled={createInstrument.isPending}
                className="flex items-center gap-2 px-4 py-2 bg-[#0071E3] text-white rounded-lg text-sm font-medium hover:bg-[#0071E3]/90 transition-colors disabled:opacity-50"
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
