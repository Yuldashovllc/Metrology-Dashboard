import { useState, useRef } from "react";
import { useLocation } from "wouter";
import { useQueryClient } from "@tanstack/react-query";
import { getListInstrumentsQueryKey, getGetInstrumentSummaryQueryKey } from "@workspace/api-client-react";
import { ArrowLeft, Upload, FileSpreadsheet, CheckCircle2, AlertCircle, Download, X, Loader2 } from "lucide-react";

interface ImportResult {
  imported: number;
  skipped: number;
  errors: string[];
}

export default function ImportPage() {
  const [, setLocation] = useLocation();
  const queryClient = useQueryClient();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<File | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [result, setResult] = useState<ImportResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleFile = (f: File) => {
    if (!f.name.match(/\.(xlsx|xls)$/i)) {
      setError("Faqat .xlsx yoki .xls fayllari qabul qilinadi.");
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
        queryClient.invalidateQueries({ queryKey: getListInstrumentsQueryKey() });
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
          className="w-9 h-9 flex items-center justify-center rounded-lg border border-[#E5E5EA] bg-white text-[#6E6E73] hover:bg-[#F5F5F7] transition-colors"
          data-testid="button-back"
        >
          <ArrowLeft className="w-4 h-4" />
        </button>
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-[#1D1D1F]">Excel import</h1>
          <p className="text-sm text-[#6E6E73] mt-0.5">Excel fayldan ko'plab asboblarni birdan qo'shish</p>
        </div>
      </div>

      <div className="bg-white rounded-xl shadow-sm overflow-hidden">
        <div className="px-6 py-5 border-b border-[#F5F5F7]">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-sm font-semibold text-[#1D1D1F]">Shablon fayl</h2>
              <p className="text-xs text-[#6E6E73] mt-1">
                Kerakli ustunlar bilan tayyor shablon yuklab oling
              </p>
            </div>
            <a
              href="/api/instruments/import/template"
              className="flex items-center gap-2 px-4 py-2 border border-[#E5E5EA] bg-white text-sm font-medium text-[#1D1D1F] rounded-lg hover:bg-[#F5F5F7] transition-colors"
              data-testid="link-download-template"
            >
              <Download className="w-4 h-4 text-[#6E6E73]" />
              Shablon (.xlsx)
            </a>
          </div>
        </div>
        <div className="px-6 py-4 bg-[#F8FAFF]">
          <p className="text-xs text-[#6E6E73] font-medium mb-2">Majburiy ustunlar:</p>
          <div className="flex flex-wrap gap-2">
            {["Asbob Nomi", "Zavod Raqami", "Sex / Bo'lim", "Keyingi Qiyoslov"].map((col) => (
              <code key={col} className="text-xs bg-white border border-[#E5E5EA] text-[#0071E3] px-2 py-1 rounded-md">
                {col}
              </code>
            ))}
            <code className="text-xs bg-white border border-[#E5E5EA] text-[#6E6E73] px-2 py-1 rounded-md">
              Izoh (ixtiyoriy)
            </code>
          </div>
        </div>
      </div>

      <div className="bg-white rounded-xl shadow-sm p-6">
        <div
          className={`border-2 border-dashed rounded-xl p-10 text-center transition-colors cursor-pointer ${
            isDragging
              ? "border-[#0071E3] bg-[#EFF6FF]"
              : file
              ? "border-[#16A34A] bg-[#F0FDF4]"
              : "border-[#E5E5EA] hover:border-[#0071E3] hover:bg-[#F8FAFF]"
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
            accept=".xlsx,.xls"
            className="hidden"
            onChange={(e) => { const f = e.target.files?.[0]; if (f) handleFile(f); }}
          />
          {file ? (
            <div className="flex flex-col items-center gap-3">
              <FileSpreadsheet className="w-10 h-10 text-[#16A34A]" />
              <div>
                <p className="text-sm font-semibold text-[#1D1D1F]">{file.name}</p>
                <p className="text-xs text-[#6E6E73] mt-1">{(file.size / 1024).toFixed(1)} KB</p>
              </div>
              <button
                className="flex items-center gap-1 text-xs text-[#C0392B] hover:text-[#991B1B] transition-colors"
                onClick={(e) => { e.stopPropagation(); setFile(null); setResult(null); setError(null); }}
                data-testid="button-remove-file"
              >
                <X className="w-3 h-3" /> Faylni olib tashlash
              </button>
            </div>
          ) : (
            <div className="flex flex-col items-center gap-3">
              <Upload className="w-10 h-10 text-[#6E6E73]" />
              <div>
                <p className="text-sm font-semibold text-[#1D1D1F]">Faylni bu yerga tashlang</p>
                <p className="text-xs text-[#6E6E73] mt-1">yoki bosing va tanlang — .xlsx, .xls</p>
              </div>
            </div>
          )}
        </div>
      </div>

      {error && (
        <div className="bg-white rounded-xl shadow-sm px-6 py-5 flex items-start gap-4 border-l-4 border-l-[#C0392B]">
          <AlertCircle className="w-5 h-5 text-[#C0392B] shrink-0 mt-0.5" />
          <div>
            <p className="text-sm font-semibold text-[#1D1D1F]">Xatolik</p>
            <p className="text-xs text-[#6E6E73] mt-1">{error}</p>
          </div>
        </div>
      )}

      {result && (
        <div className="bg-white rounded-xl shadow-sm overflow-hidden">
          <div className={`px-6 py-5 flex items-start gap-4 border-l-4 ${result.imported > 0 ? "border-l-[#16A34A]" : "border-l-[#C0392B]"}`}>
            <CheckCircle2 className={`w-5 h-5 shrink-0 mt-0.5 ${result.imported > 0 ? "text-[#16A34A]" : "text-[#C0392B]"}`} />
            <div className="flex-1">
              <p className="text-sm font-semibold text-[#1D1D1F]">Import yakunlandi</p>
              <div className="flex gap-4 mt-2">
                <span className="text-xs font-semibold text-[#16A34A]">{result.imported} ta qo'shildi</span>
                {result.skipped > 0 && <span className="text-xs font-semibold text-[#B45309]">{result.skipped} ta o'tkazib yuborildi</span>}
              </div>
            </div>
            {result.imported > 0 && (
              <button
                onClick={() => setLocation("/")}
                className="px-4 py-2 bg-[#0071E3] text-white text-xs font-medium rounded-lg hover:bg-[#0077ED] transition-colors"
              >
                Ro'yxatga o'tish
              </button>
            )}
          </div>
          {result.errors.length > 0 && (
            <div className="px-6 py-4 border-t border-[#F5F5F7]">
              <p className="text-xs font-semibold text-[#1D1D1F] mb-2">Xatoliklar ({result.errors.length}):</p>
              <ul className="space-y-1 max-h-40 overflow-y-auto">
                {result.errors.map((e, i) => (
                  <li key={i} className="text-xs text-[#C0392B] flex items-start gap-2">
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
            className="flex items-center gap-2 px-6 py-2.5 bg-[#0071E3] text-white text-sm font-medium rounded-lg hover:bg-[#0077ED] transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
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
