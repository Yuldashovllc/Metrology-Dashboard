import { useWatch, type Control, type UseFormSetValue } from "react-hook-form";
import { FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { addMonthsYmd, formatDateUz, type InstrumentFormValues } from "@/lib/utils";

const LABEL = "text-xs font-medium text-[color:var(--c-6e6e73)] uppercase tracking-wide";
const INPUT =
  "w-full px-4 py-2 bg-[color:var(--c-f5f5f7)] text-[color:var(--c-1d1d1f)] text-sm rounded-lg border-none focus:ring-2 focus:ring-[color:var(--c-0071e3)] focus:bg-[color:var(--surface)] outline-none transition-all";

type MatnMaydon = "turi" | "diapazon" | "aniqlikSinfi" | "guvohnomaRaqami" | "tashkilot";

const MATN: { name: MatnMaydon; label: string; placeholder: string }[] = [
  { name: "turi", label: "Turi", placeholder: "Masalan: Manometr" },
  { name: "diapazon", label: "O'lchash diapazoni", placeholder: "Masalan: 0–1,6 MPa" },
  { name: "aniqlikSinfi", label: "Aniqlik sinfi", placeholder: "Masalan: 1,5 yoki ±0,5 °C" },
  { name: "guvohnomaRaqami", label: "Guvohnoma raqami", placeholder: "Oxirgi qiyoslash guvohnomasi" },
  { name: "tashkilot", label: "Qiyoslagan tashkilot", placeholder: "Masalan: zavod laboratoriyasi" },
];

/**
 * Asbob kartasining qo'shimcha maydonlari (yangi asbob va tahrirlash formasida bir xil).
 * Oxirgi qiyoslash va MPI kiritilsa, keyingi sanani hisoblab taklif qiladi.
 */
export function KartaMaydonlari({
  control,
  setValue,
}: {
  control: Control<InstrumentFormValues>;
  setValue: UseFormSetValue<InstrumentFormValues>;
}) {
  const [oxirgi, mpi, keyingi] = useWatch({ control, name: ["oxirgiQiyoslov", "mpiOy", "keyingiQiyoslov"] });
  const mpiSon = mpi && /^\d+$/.test(mpi) ? Number(mpi) : 0;
  const taklif =
    oxirgi && /^\d{4}-\d{2}-\d{2}$/.test(oxirgi) && mpiSon >= 1 && mpiSon <= 240 ? addMonthsYmd(oxirgi, mpiSon) : null;

  return (
    <div className="space-y-6 pt-6 border-t border-[color:var(--c-e5e5ea)]">
      <div>
        <h3 className="text-sm font-semibold text-[color:var(--c-1d1d1f)]">Asbob kartasi</h3>
        <p className="text-xs text-[color:var(--c-6e6e73)] mt-0.5">Ixtiyoriy maydonlar.</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {MATN.slice(0, 3).map((m) => (
          <FormField
            key={m.name}
            control={control}
            name={m.name}
            render={({ field }) => (
              <FormItem>
                <FormLabel className={LABEL}>{m.label}</FormLabel>
                <FormControl>
                  <input type="text" placeholder={m.placeholder} {...field} value={field.value ?? ""} className={INPUT} />
                </FormControl>
                <FormMessage className="text-[color:var(--c-c0392b)] text-xs" />
              </FormItem>
            )}
          />
        ))}

        <FormField
          control={control}
          name="holat"
          render={({ field }) => (
            <FormItem>
              <FormLabel className={LABEL}>Asbob holati</FormLabel>
              <FormControl>
                <select {...field} value={field.value ?? "ishlatilmoqda"} className={INPUT}>
                  <option value="ishlatilmoqda">Ishlatilmoqda</option>
                  <option value="tamirda">Ta'mirda</option>
                  <option value="konservatsiyada">Konservatsiyada</option>
                </select>
              </FormControl>
              {field.value === "konservatsiyada" && (
                <p className="text-xs text-[color:var(--c-6e6e73)]">
                  Konservatsiyadagi asbob muddati o'tgan deb hisoblanmaydi va eslatmaga tushmaydi. Ishga qaytarishdan oldin qiyoslang.
                </p>
              )}
              <FormMessage className="text-[color:var(--c-c0392b)] text-xs" />
            </FormItem>
          )}
        />

        <FormField
          control={control}
          name="oxirgiQiyoslov"
          render={({ field }) => (
            <FormItem>
              <FormLabel className={LABEL}>Oxirgi qiyoslash sanasi</FormLabel>
              <FormControl>
                <input type="date" {...field} value={field.value ?? ""} className={INPUT} />
              </FormControl>
              <FormMessage className="text-[color:var(--c-c0392b)] text-xs" />
            </FormItem>
          )}
        />

        <FormField
          control={control}
          name="mpiOy"
          render={({ field }) => (
            <FormItem>
              <FormLabel className={LABEL}>Qiyoslashlararo interval (MPI), oy</FormLabel>
              <FormControl>
                <input type="number" min={1} max={240} step={1} placeholder="Masalan: 12" {...field} value={field.value ?? ""} className={INPUT} />
              </FormControl>
              <FormMessage className="text-[color:var(--c-c0392b)] text-xs" />
            </FormItem>
          )}
        />

        {MATN.slice(3).map((m) => (
          <FormField
            key={m.name}
            control={control}
            name={m.name}
            render={({ field }) => (
              <FormItem>
                <FormLabel className={LABEL}>{m.label}</FormLabel>
                <FormControl>
                  <input type="text" placeholder={m.placeholder} {...field} value={field.value ?? ""} className={INPUT} />
                </FormControl>
                <FormMessage className="text-[color:var(--c-c0392b)] text-xs" />
              </FormItem>
            )}
          />
        ))}
      </div>

      {taklif && taklif !== keyingi && (
        <div className="flex flex-col sm:flex-row sm:items-center gap-2 rounded-lg bg-[color:var(--c-f0f4ff)] px-4 py-3 text-sm text-[color:var(--c-1d1d1f)]">
          <span className="flex-1">
            Oxirgi qiyoslash + {mpiSon} oy bo'yicha keyingi sana: <b>{formatDateUz(taklif)}</b>
          </span>
          <button
            type="button"
            onClick={() => setValue("keyingiQiyoslov", taklif, { shouldDirty: true, shouldValidate: true })}
            className="px-3 py-1.5 bg-[color:var(--c-0071e3)] text-white rounded-lg text-xs font-medium hover:bg-[color:var(--c-0071e3)]/90"
          >
            Keyingi sanaga qo'yish
          </button>
        </div>
      )}
    </div>
  );
}
