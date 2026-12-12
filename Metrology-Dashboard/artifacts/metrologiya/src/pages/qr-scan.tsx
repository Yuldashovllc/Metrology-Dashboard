import { useEffect, useRef, useState } from "react";
import { useLocation } from "wouter";
import { Html5Qrcode } from "html5-qrcode";
import { Camera, ArrowLeft, CheckCircle, XCircle, Loader2, ScanLine } from "lucide-react";

type ScanState = "idle" | "scanning" | "success" | "error";

export default function QrScan() {
  const [, setLocation] = useLocation();
  const [scanState, setScanState] = useState<ScanState>("idle");
  const [statusMsg, setStatusMsg] = useState("");
  const scannerRef = useRef<Html5Qrcode | null>(null);
  const containerId = "qr-reader-container";

  const startScanner = async () => {
    setScanState("scanning");
    setStatusMsg("");

    try {
      const scanner = new Html5Qrcode(containerId);
      scannerRef.current = scanner;

      await scanner.start(
        { facingMode: "environment" },
        { fps: 12, qrbox: { width: 240, height: 240 } },
        (decodedText) => {
          stopScanner();
          handleResult(decodedText);
        },
        () => {}
      );
    } catch (err: any) {
      setScanState("error");
      if (err?.name === "NotAllowedError" || (typeof err === "string" && err.includes("permission"))) {
        setStatusMsg("Kamera ruxsati berilmadi. Brauzer sozlamalarida kameraga ruxsat bering.");
      } else {
        setStatusMsg("Kamera ochilmadi. Qurilmangiz kamerani qo'llab-quvvatlaymи yoki boshqa brauzer ishlatib ko'ring.");
      }
    }
  };

  const stopScanner = () => {
    if (scannerRef.current) {
      scannerRef.current.stop().catch(() => {});
      scannerRef.current = null;
    }
  };

  const handleResult = (text: string) => {
    try {
      let path = "";

      if (text.startsWith("http://") || text.startsWith("https://")) {
        const url = new URL(text);
        path = url.pathname;
      } else if (text.startsWith("/instruments/")) {
        path = text;
      }

      const match = path.match(/\/instruments\/(\d+)/);
      if (match) {
        const id = parseInt(match[1], 10);
        setScanState("success");
        setStatusMsg(`Asbob #${id} topildi. Sahifa ochilmoqda...`);
        setTimeout(() => setLocation(`/instruments/${id}`), 900);
      } else {
        setScanState("error");
        setStatusMsg("Noto'g'ri QR kod. Bu tizimdan bo'lgan asbob QR kodi emas.");
      }
    } catch {
      setScanState("error");
      setStatusMsg("QR kodni o'qib bo'lmadi. Yana urinib ko'ring.");
    }
  };

  const retry = () => {
    setScanState("idle");
    setStatusMsg("");
    startScanner();
  };

  useEffect(() => {
    return () => stopScanner();
  }, []);

  return (
    <div className="space-y-6 max-w-lg mx-auto">
      <div className="flex items-center gap-4">
        <button
          onClick={() => { stopScanner(); setLocation("/"); }}
          className="w-9 h-9 flex items-center justify-center rounded-lg border border-[color:var(--c-e5e5ea)] bg-[color:var(--surface)] text-[color:var(--c-6e6e73)] hover:bg-[color:var(--c-f5f5f7)] transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
        </button>
        <div>
          <h1 className="text-3xl font-semibold tracking-tight text-[color:var(--c-1d1d1f)]">QR Skaner</h1>
          <p className="text-[color:var(--c-6e6e73)] mt-1 text-sm">Asbob yorlig'idagi QR kodni skanerlang</p>
        </div>
      </div>

      <div className="bg-[color:var(--surface)] rounded-2xl shadow-sm overflow-hidden border border-[color:var(--c-e5e5ea)]">
        <div
          className="relative bg-[color:var(--c-0f172a)] flex items-center justify-center"
          style={{ minHeight: 320 }}
        >
          {scanState === "idle" && (
            <div className="flex flex-col items-center gap-4 p-10 text-center">
              <div className="w-20 h-20 rounded-full bg-white/10 flex items-center justify-center">
                <Camera className="w-9 h-9 text-white/60" />
              </div>
              <div>
                <p className="text-white/80 text-sm font-medium">Kamera hali ishlamayapti</p>
                <p className="text-white/40 text-xs mt-1">
                  Boshlash tugmasini bosing va kameraga ruxsat bering
                </p>
              </div>
            </div>
          )}

          {scanState === "scanning" && (
            <>
              <div id={containerId} className="w-full" />
              <div className="absolute inset-0 pointer-events-none flex items-center justify-center">
                <div className="relative w-60 h-60">
                  <div className="absolute top-0 left-0 w-8 h-8 border-t-2 border-l-2 border-[color:var(--c-60a5fa)] rounded-tl" />
                  <div className="absolute top-0 right-0 w-8 h-8 border-t-2 border-r-2 border-[color:var(--c-60a5fa)] rounded-tr" />
                  <div className="absolute bottom-0 left-0 w-8 h-8 border-b-2 border-l-2 border-[color:var(--c-60a5fa)] rounded-bl" />
                  <div className="absolute bottom-0 right-0 w-8 h-8 border-b-2 border-r-2 border-[color:var(--c-60a5fa)] rounded-br" />
                  <div className="absolute top-1/2 -translate-y-1/2 left-0 right-0 h-0.5 bg-[color:var(--c-60a5fa)]/60 animate-pulse" />
                </div>
              </div>
              <div className="absolute bottom-4 left-0 right-0 flex justify-center">
                <div className="flex items-center gap-2 bg-black/40 backdrop-blur px-4 py-2 rounded-full">
                  <ScanLine className="w-3.5 h-3.5 text-[color:var(--c-60a5fa)] animate-pulse" />
                  <span className="text-white/80 text-xs">QR kod kutilmoqda...</span>
                </div>
              </div>
            </>
          )}

          {scanState === "success" && (
            <div className="flex flex-col items-center gap-4 p-10 text-center">
              <div className="w-20 h-20 rounded-full bg-[color:var(--c-16a34a)]/20 flex items-center justify-center">
                <CheckCircle className="w-10 h-10 text-[color:var(--c-4ade80)]" />
              </div>
              <p className="text-white/80 text-sm font-medium">{statusMsg}</p>
              <Loader2 className="w-5 h-5 text-white/40 animate-spin" />
            </div>
          )}

          {scanState === "error" && (
            <div className="flex flex-col items-center gap-4 p-10 text-center">
              <div className="w-20 h-20 rounded-full bg-[color:var(--c-dc2626)]/20 flex items-center justify-center">
                <XCircle className="w-10 h-10 text-[color:var(--c-f87171)]" />
              </div>
              <div>
                <p className="text-white/80 text-sm font-medium">Xatolik yuz berdi</p>
                <p className="text-white/50 text-xs mt-1 max-w-xs">{statusMsg}</p>
              </div>
            </div>
          )}
        </div>

        <div className="p-5 space-y-3">
          {scanState === "idle" && (
            <button
              onClick={startScanner}
              className="w-full flex items-center justify-center gap-2 py-3 bg-gradient-to-r from-[color:var(--c-0071e3)] to-[color:var(--c-2563eb)] text-white rounded-xl text-sm font-semibold hover:opacity-90 transition-opacity"
            >
              <Camera className="w-4 h-4" />
              Kamerani yoqish
            </button>
          )}

          {scanState === "scanning" && (
            <button
              onClick={() => { stopScanner(); setScanState("idle"); }}
              className="w-full flex items-center justify-center gap-2 py-3 bg-[color:var(--c-f5f5f7)] text-[color:var(--c-1d1d1f)] rounded-xl text-sm font-semibold hover:bg-[color:var(--c-e5e5ea)] transition-colors"
            >
              To'xtatish
            </button>
          )}

          {scanState === "error" && (
            <div className="flex gap-3">
              <button
                onClick={retry}
                className="flex-1 flex items-center justify-center gap-2 py-3 bg-gradient-to-r from-[color:var(--c-0071e3)] to-[color:var(--c-2563eb)] text-white rounded-xl text-sm font-semibold hover:opacity-90 transition-opacity"
              >
                <Camera className="w-4 h-4" />
                Qayta urinish
              </button>
              <button
                onClick={() => { setScanState("idle"); setStatusMsg(""); }}
                className="flex-1 py-3 bg-[color:var(--c-f5f5f7)] text-[color:var(--c-1d1d1f)] rounded-xl text-sm font-semibold hover:bg-[color:var(--c-e5e5ea)] transition-colors"
              >
                Bekor qilish
              </button>
            </div>
          )}

          <div className="flex items-start gap-3 bg-[color:var(--c-f0f7ff)] rounded-xl p-4">
            <ScanLine className="w-4 h-4 text-[color:var(--c-0071e3)] mt-0.5 flex-shrink-0" />
            <p className="text-xs text-[color:var(--c-1e40af)] leading-relaxed">
              Asbob yorlig'idagi QR kodni kamera ko'rish doirasiga joylashtiring.
              Avtomatik aniqlanadi va asbob sahifasi ochiladi.
            </p>
          </div>
        </div>
      </div>

      <div className="bg-[color:var(--surface)] rounded-xl p-4 border border-[color:var(--c-e5e5ea)] shadow-sm">
        <p className="text-xs font-semibold text-[color:var(--c-6e6e73)] uppercase tracking-wide mb-3">Qanday ishlaydi?</p>
        <div className="space-y-2">
          {[
            "Kamerani yoqish tugmasini bosing",
            "Brauzer kamerani ishlatishga ruxsat so'raydi — ruxsat bering",
            "Asbob yorlig'idagi QR kodni kameraga ko'rsating",
            "Asbob sahifasi avtomatik ochiladi",
          ].map((step, i) => (
            <div key={i} className="flex items-start gap-3">
              <span className="flex-shrink-0 w-5 h-5 rounded-full bg-[color:var(--c-eef2ff)] text-[color:var(--c-3730a3)] text-xs font-bold flex items-center justify-center">
                {i + 1}
              </span>
              <p className="text-sm text-[color:var(--c-1d1d1f)]">{step}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
