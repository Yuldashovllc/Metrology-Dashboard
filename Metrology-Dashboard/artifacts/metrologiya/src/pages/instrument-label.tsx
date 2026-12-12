import { useEffect } from "react";
import { useParams } from "wouter";
import { QRCodeSVG } from "qrcode.react";
import { useGetInstrument, getGetInstrumentQueryKey } from "@workspace/api-client-react";
import { Loader2 } from "lucide-react";
import { formatDateUz } from "@/lib/utils";

export default function InstrumentLabel() {
  const { id } = useParams();
  const instrumentId = parseInt(id || "0", 10);

  const { data: instrument, isLoading } = useGetInstrument(instrumentId, {
    query: { enabled: !!instrumentId, queryKey: getGetInstrumentQueryKey(instrumentId) }
  });

  const instrumentUrl = `${window.location.origin}/instruments/${instrumentId}`;

  useEffect(() => {
    if (instrument) {
      document.title = `QR - ${instrument.nomi}`;
    }
  }, [instrument]);

  if (isLoading) {
    return (
      <div className="flex h-screen items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-gray-400" />
      </div>
    );
  }

  if (!instrument) {
    return (
      <div className="flex h-screen items-center justify-center text-gray-400">
        Asbob topilmadi
      </div>
    );
  }

  const statusColor =
    instrument.status === "active"
      ? "#15803D"
      : instrument.status === "due_soon"
      ? "#B45309"
      : "#B91C1C";

  const statusLabel =
    instrument.status === "active"
      ? "SOZ"
      : instrument.status === "due_soon"
      ? "MUDDAT YAQIN"
      : "MUDDATI O'TGAN";

  return (
    <>
      <style>{`
        @media print {
          @page { size: 80mm 100mm; margin: 0; }
          body { margin: 0; }
          .no-print { display: none !important; }
          .label-card { box-shadow: none !important; border: 1px solid #e5e5ea !important; }
        }
        body { background: #f0f4ff; font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif; }
      `}</style>

      <div className="min-h-screen flex flex-col items-center justify-center gap-6 p-6">
        <div
          className="label-card bg-white rounded-2xl shadow-xl overflow-hidden"
          style={{ width: 320, fontFamily: "-apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif" }}
        >
          <div className="bg-gradient-to-r from-[#0F172A] to-[#1E3A5F] px-5 py-3">
            <div className="flex items-center gap-2">
              <div className="w-2 h-2 rounded-full bg-[#60A5FA]" />
              <span className="text-white text-xs font-semibold tracking-wider uppercase">
                Metrologiya Nazorati
              </span>
            </div>
          </div>

          <div className="px-5 pt-5 pb-4 flex flex-col items-center gap-4">
            <div className="p-3 border-2 border-[#E5E5EA] rounded-xl">
              <QRCodeSVG
                value={instrumentUrl}
                size={170}
                level="M"
                fgColor="#0F172A"
                bgColor="#ffffff"
                includeMargin={false}
              />
            </div>

            <div className="w-full text-center">
              <h2 className="text-lg font-bold text-[#1D1D1F] leading-tight">{instrument.nomi}</h2>
              <p className="text-xs font-mono text-[#6E6E73] mt-0.5">SN: {instrument.zavodRaqami}</p>
            </div>

            <div className="w-full divide-y divide-[#F5F5F7]">
              <div className="flex justify-between py-2">
                <span className="text-xs text-[#6E6E73]">Sex / Bo'lim</span>
                <span className="text-xs font-semibold text-[#1D1D1F]">{instrument.sex}</span>
              </div>
              <div className="flex justify-between py-2">
                <span className="text-xs text-[#6E6E73]">Keyingi qiyoslov</span>
                <span className="text-xs font-semibold text-[#1D1D1F]">{formatDateUz(instrument.keyingiQiyoslov)}</span>
              </div>
              <div className="flex justify-between items-center py-2">
                <span className="text-xs text-[#6E6E73]">Holat</span>
                <span
                  className="text-xs font-bold px-2 py-0.5 rounded-full"
                  style={{ color: statusColor, backgroundColor: statusColor + "18" }}
                >
                  {statusLabel}
                </span>
              </div>
            </div>

            <p className="text-[10px] text-[#94A3B8] text-center">
              QR kodni skanerlang — asbob sahifasi ochiladi
            </p>
          </div>
        </div>

        <div className="no-print flex gap-3">
          <button
            onClick={() => window.print()}
            className="px-5 py-2.5 bg-[#0F172A] text-white text-sm font-medium rounded-lg hover:bg-[#1E293B] transition-colors"
          >
            Chop etish
          </button>
          <button
            onClick={() => window.history.back()}
            className="px-5 py-2.5 bg-white border border-[#E5E5EA] text-[#1D1D1F] text-sm font-medium rounded-lg hover:bg-[#F5F5F7] transition-colors"
          >
            Ortga
          </button>
        </div>

        <p className="no-print text-xs text-[#94A3B8] text-center max-w-xs">
          "Chop etish" bosing yoki brauzer menyusidan chop eting.<br />
          Optimal o'lcham: 80 × 100 mm
        </p>
      </div>
    </>
  );
}
