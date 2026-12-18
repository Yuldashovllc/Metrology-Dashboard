import { useState, useRef } from "react";
import { useLocation } from "wouter";
import { useQueryClient } from "@tanstack/react-query";
import { getListInstrumentsQueryKey, getGetInstrumentSummaryQueryKey } from "@workspace/api-client-react";
import { refreshInstruments } from "@/lib/utils";
import { ArrowLeft, Upload, FileSpreadsheet, CheckCircle2, AlertCircle, Download, X, Loader2 } from "lucide-react";
import { useSexlar } from "@/lib/sexlar";

interface ImportResult {
  imported: number;
  skipped: number;
  duplicates?: number;
  errors: string[];
}

export default function ImportPage() {
  const sexlar = useSexlar();
  const [, setLocation] = useLocation();
  const queryClient = useQueryClient();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<File | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [result, setResult] = useState<ImportResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleFile = (f: File) => {
    if (!f.name.match(/\.xlsx$/i)) {
      setError("Faqat .xlsx fayllari qabul qilinadi. Eski .xls faylni Excel'da .xlsx qilib saqlang.");
      return;
    }
    setFile(f);
    setResult(null);
    setError(null);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const f = e.dataTransfer.files[0];
    if (f) handleFile(f);
  };

  const handleSubmit = async () => {
    if (!file) return;
    setUploading(true);
    setResult(null);
    setError(null);
    const formData = new FormData();
    formData.append("file", file);
    try {
      const res = await fetch("/api/instruments/import", { method: "POST", body: formData });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Yuklashda xatolik yuz berdi.");
      } else {
        setResult(data);
        void refreshInstruments(queryClient);
        queryClient.invalidateQueries({ queryKey: getGetInstrumentSummaryQueryKey() });
      }
    } catch {
      setError("Tarmoq xatosi. Iltimos qayta urinib ko'ring.");
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <div className="flex items-center gap-4">
        <button
          onClick={() => setLocation("/")}
          className="w-9 h-9 flex items-center justify-center rounded-lg border border-[color:var(--c-e5e5ea)] bg-[color:var(--surface)] text-[color:var(--c-6e6e73)] hover:bg-[color:var(--c-f5f5f7)] transition-colors"
          data-testid="button-back"
        >
          <ArrowLeft className="w-4 h-4" />
        </button>
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-[color:var(--c-1d1d1f)]">Excel import</h1>
          <p className="text-sm text-[color:var(--c-6e6e73)] mt-0.5">Excel fayldan ko'plab asboblarni birdan qo'shish</p>
        </div>
      </div>

      <div className="bg-[color:var(--surface)] rounded-xl shadow-sm overflow-hidden">
        <div className="px-6 py-5 border-b border-[color:var(--c-f5f5f7)]">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-sm font-semibold text-[color:var(--c-1d1d1f)]">Shablon fayl</h2>
              <p className="text-xs text-[color:var(--c-6e6e73)] mt-1">
                Ustunlar, ochiladigan ro'yxatlar va ko'rsatma bilan tayyor shablon. Sayt faqat birinchi varaqni ("Asboblar") o'qiydi
              </p>
            </div>
            <a
              href="/api/instruments/import/template"
              className="flex items-center gap-2 px-4 py-2 border border-[color:var(--c-e5e5ea)] bg-[color:var(--surface)] text-sm font-medium text-[color:var(--c-1d1d1f)] rounded-lg hover:bg-[color:var(--c-f5f5f7)] transition-colors"
              data-testid="link-download-template"
            >
              <Download className="w-4 h-4 text-[color:var(--c-6e6e73)]" />
              Shablon (.xlsx)
            </a>
          </div>
        </div>
        <div className="px-6 py-4 bg-[color:var(--c-f8faff)]">
          <p className="text-xs text-[color:var(--c-6e6e73)] font-medium mb-2">Majburiy ustunlar:</p>
          <div className="flex flex-wrap gap-2">
            {["Asbob Nomi", "Zavod Raqami", "Sex / Bo'lim", "Keyingi Qiyoslov"].map((col) => (
              <code key={col} className="text-xs bg-[color:var(--surface)] border border-[color:var(--c-e5e5ea)] text-[color:var(--c-0071e3)] px-2 py-1 rounded-md">
                {col}
              </code>
            ))}
            <code className="text-xs bg-[color:var(--surface)] border border-[color:var(--c-e5e5ea)] text-[color:var(--c-6e6e73)] px-2 py-1 rounded-md">
              Izoh (ixtiyoriy)
            </code>
          </div>
          <p className="text-xs text-[color:var(--c-6e6e73)] font-medium mt-4 mb-1">"Sex / Bo'lim" ustunida faqat shu nomlar qabul qilinadi:</p>
          <ul className="text-xs text-[color:var(--c-1d1d1f)] list-disc pl-5 space-y-0.5">
            {sexlar.map((n) => (
              <li key={n}>{n}</li>
            ))}
          </ul>
          <p className="text-xs text-[color:var(--c-6e6e73)] mt-1">
            Ruscha yoki qisqa yozilgan nom (masalan, "Полиэтилен") ham taniladi. Tanilmagan qatorlar saqlanmaydi va xatolar ro'yxatida ko'rsatiladi.
          </p>
        </div>
      </div>

      <div className="bg-[color:var(--surface)] rounded-xl shadow-sm p-6">
        <div
          className={`border-2 border-dashed rounded-xl p-10 text-center transition-colors cursor-pointer ${
            isDragging
              ? "border-[color:var(--c-0071e3)] bg-[color:var(--c-eff6ff)]"
              : file
              ? "border-[color:var(--c-16a34a)] bg-[color:var(--c-f0fdf4)]"
              : "border-[color:var(--c-e5e5ea)] hover:border-[color:var(--c-0071e3)] hover:bg-[color:var(--c-f8faff)]"
          }`}
          onDragOver={(e) => { e.preventDefault(); setIsDragging(true); }}
          onDragLeave={() => setIsDragging(false)}
          onDrop={handleDrop}
          onClick={() => !file && fileInputRef.current?.click()}
          data-testid="drop-zone"
        >
          <input
            ref={fileInputRef}
            type="file"
            accept=".xlsx"
            className="hidden"
            onChange={(e) => { const f = e.target.files?.[0]; if (f) handleFile(f); }}
          />
          {file ? (
            <div className="flex flex-col items-center gap-3">
              <FileSpreadsheet className="w-10 h-10 text-[color:var(--c-16a34a)]" />
              <div>
                <p className="text-sm font-semibold text-[color:var(--c-1d1d1f)]">{file.name}</p>
                <p className="text-xs text-[color:var(--c-6e6e73)] mt-1">{(file.size / 1024).toFixed(1)} KB</p>
              </div>
              <button
                className="flex items-center gap-1 text-xs text-[color:var(--c-c0392b)] hover:text-[color:var(--c-991b1b)] transition-colors"
                onClick={(e) => { e.stopPropagation(); setFile(null); setResult(null); setError(null); }}
                data-testid="button-remove-file"
              >
                <X className="w-3 h-3" /> Faylni olib tashlash
              </button>
            </div>
          ) : (
            <div className="flex flex-col items-center gap-3">
              <Upload className="w-10 h-10 text-[color:var(--c-6e6e73)]" />
              <div>
                <p className="text-sm font-semibold text-[color:var(--c-1d1d1f)]">Faylni bu yerga tashlang</p>
                <p className="text-xs text-[color:var(--c-6e6e73)] mt-1">yoki bosing va tanlang — .xlsx</p>
              </div>
            </div>
          )}
        </div>
      </div>

      {error && (
        <div className="bg-[color:var(--surface)] rounded-xl shadow-sm px-6 py-5 flex items-start gap-4 border-l-4 border-l-[color:var(--c-c0392b)]">
          <AlertCircle className="w-5 h-5 text-[color:var(--c-c0392b)] shrink-0 mt-0.5" />
          <div>
            <p className="text-sm font-semibold text-[color:var(--c-1d1d1f)]">Xatolik</p>
            <p className="text-xs text-[color:var(--c-6e6e73)] mt-1">{error}</p>
          </div>
        </div>
      )}

      {result && (
        <div className="bg-[color:var(--surface)] rounded-xl shadow-sm overflow-hidden">
          <div className={`px-6 py-5 flex items-start gap-4 border-l-4 ${result.imported > 0 ? "border-l-[color:var(--c-16a34a)]" : "border-l-[color:var(--c-c0392b)]"}`}>
            <CheckCircle2 className={`w-5 h-5 shrink-0 mt-0.5 ${result.imported > 0 ? "text-[color:var(--c-16a34a)]" : "text-[color:var(--c-c0392b)]"}`} />
            <div className="flex-1">
              <p className="text-sm font-semibold text-[color:var(--c-1d1d1f)]">Import yakunlandi</p>
              <div className="flex gap-4 mt-2">
                <span className="text-xs font-semibold text-[color:var(--c-16a34a)]">{result.imported} ta qo'shildi</span>
                {result.skipped > 0 && <span className="text-xs font-semibold text-[color:var(--c-b45309)]">{result.skipped} ta o'tkazib yuborildi</span>}
                {(result.duplicates ?? 0) > 0 && <span className="text-xs font-semibold text-[color:var(--c-6e6e73)]">shundan {result.duplicates} tasi tizimda allaqachon bor</span>}
              </div>
            </div>
            {result.imported > 0 && (
              <button
                onClick={() => setLocation("/")}
                className="px-4 py-2 bg-[color:var(--c-0071e3)] text-white text-xs font-medium rounded-lg hover:bg-[color:var(--c-0077ed)] transition-colors"
              >
                Ro'yxatga o'tish
              </button>
            )}
          </div>
          {result.errors.length > 0 && (
            <div className="px-6 py-4 border-t border-[color:var(--c-f5f5f7)]">
              <p className="text-xs font-semibold text-[color:var(--c-1d1d1f)] mb-2">Xatoliklar ({result.errors.length}):</p>
              <ul className="space-y-1 max-h-40 overflow-y-auto">
                {result.errors.map((e, i) => (
                  <li key={i} className="text-xs text-[color:var(--c-c0392b)] flex items-start gap-2">
                    <span className="shrink-0">•</span>{e}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}

      {file && !result && (
        <div className="flex justify-end">
          <button
            onClick={handleSubmit}
            disabled={uploading}
            className="flex items-center gap-2 px-6 py-2.5 bg-[color:var(--c-0071e3)] text-white text-sm font-medium rounded-lg hover:bg-[color:var(--c-0077ed)] transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            data-testid="button-import-submit"
          >
            {uploading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Upload className="w-4 h-4" />}
            {uploading ? "Yuklanmoqda..." : "Importni boshlash"}
          </button>
        </div>
      )}
    </div>
  );
}
