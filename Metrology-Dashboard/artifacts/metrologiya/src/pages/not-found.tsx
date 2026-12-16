import { Link } from "wouter";
import { AlertCircle } from "lucide-react";

export default function NotFound() {
  return (
    <div className="flex min-h-[60vh] w-full items-center justify-center">
      <div className="w-full max-w-md mx-4 rounded-xl border border-[color:var(--c-e5e5ea)] bg-[color:var(--surface)] p-6 shadow-sm">
        <div className="flex items-center gap-2">
          <AlertCircle className="h-7 w-7 text-[color:var(--c-c0392b)]" />
          <h1 className="text-xl font-semibold text-[color:var(--c-1d1d1f)]">Sahifa topilmadi</h1>
        </div>
        <p className="mt-3 text-sm text-[color:var(--c-6e6e73)]">
          Bu manzilda sahifa yo'q. Havola eskirgan yoki manzil xato yozilgan bo'lishi mumkin.
        </p>
        <Link
          href="/"
          className="mt-5 inline-flex items-center rounded-lg bg-[color:var(--c-0071e3)] px-4 py-2 text-sm font-medium text-white hover:opacity-90"
        >
          Bosh sahifaga qaytish
        </Link>
      </div>
    </div>
  );
}
