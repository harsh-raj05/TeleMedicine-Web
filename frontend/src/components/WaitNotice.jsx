import { useEffect, useState } from "react";
import { Loader2, Server, Clock } from "lucide-react";

export default function WaitNotice({
  loading,
  title = "Processing request...",
  initialMessage = "Please wait a moment while we connect to the server.",
  slowMessage = "Connecting to cloud server... The server is waking up from idle, which may take 20–40 seconds. Please do not refresh.",
  slowThreshold = 3000,
}) {
  const [isSlow, setIsSlow] = useState(false);
  const [elapsed, setElapsed] = useState(0);

  useEffect(() => {
    if (!loading) return;

    const start = Date.now();
    const interval = setInterval(() => {
      const seconds = Math.floor((Date.now() - start) / 1000);
      setElapsed(seconds);
      if (Date.now() - start >= slowThreshold) {
        setIsSlow(true);
      }
    }, 1000);

    return () => {
      clearInterval(interval);
      setIsSlow(false);
      setElapsed(0);
    };
  }, [loading, slowThreshold]);

  if (!loading) return null;

  return (
    <div className="p-4 rounded-2xl bg-[#EEF3EF] border border-[#C6D8CB] text-[#12372A] shadow-sm transition-all duration-300 my-4 animate-fade-up">
      <div className="flex items-start gap-3">
        <div className="p-2.5 rounded-xl bg-[#12372A] text-[#FAF8F4] flex-shrink-0 mt-0.5 shadow-sm">
          <Loader2 size={18} className="animate-spin" />
        </div>

        <div className="flex-1 min-w-0">
          <div className="flex items-center justify-between gap-2">
            <h4 className="text-sm font-bold text-[#12372A] flex items-center gap-1.5 truncate">
              <span>{title}</span>
            </h4>
            {elapsed > 0 && (
              <span className="inline-flex items-center gap-1 text-[11px] font-mono font-semibold text-[#12372A] bg-[#DCE8DF] px-2 py-0.5 rounded-full flex-shrink-0">
                <Clock size={11} /> {elapsed}s
              </span>
            )}
          </div>

          <p className="text-xs text-[#345446] mt-1 leading-relaxed">
            {isSlow ? slowMessage : initialMessage}
          </p>

          {isSlow && (
            <div className="flex items-center gap-2 mt-2.5 text-[11px] font-semibold text-[#8A4228] bg-[#FBF2EE] border border-[#ECCFC3] px-3 py-1.5 rounded-xl">
              <Server size={14} className="flex-shrink-0 text-[#C46345] animate-pulse" />
              <span>Cloud server is waking up. Please keep this tab open.</span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
