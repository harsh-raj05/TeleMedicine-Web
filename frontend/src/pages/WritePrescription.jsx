import { useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import api from "../services/api";
import { Loader2, ArrowLeft, AlertCircle, CheckCircle2, FileText } from "lucide-react";
import WaitNotice from "../components/WaitNotice";
import { useToast } from "../context/ToastContext";

function WritePrescription() {
  const { id } = useParams();
  const navigate = useNavigate();
  const token = localStorage.getItem("token");

  const [form, setForm] = useState({
    symptoms: "",
    diagnosis: "",
    medicines: "",
    instructions: "",
  });
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [successMsg, setSuccessMsg] = useState("");
  const { showToast } = useToast();

  const handleSubmit = async () => {
    if (!form.medicines.trim() && !form.diagnosis.trim()) {
      const msg = "Please provide at least a diagnosis or medicines for the prescription.";
      setErrorMsg(msg);
      showToast(msg, "error", "Missing Details");
      return;
    }

    try {
      setLoading(true);
      setErrorMsg("");
      await api.put(
        `/appointments/prescription/${id}`,
        form,
        { headers: { Authorization: "Bearer " + token } }
      );

      setSuccessMsg("Prescription saved successfully! Redirecting to dashboard...");
      showToast(
        "Digital prescription saved and added to patient record.",
        "success",
        "Prescription Saved"
      );
      setTimeout(() => {
        navigate("/doctor-dashboard");
      }, 1200);
    } catch (err) {
      const msg = err.response?.data?.message || "Failed to save prescription";
      setErrorMsg(msg);
      showToast(msg, "error", "Save Failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F6F3EC] text-[#171A18] py-8 px-4 sm:px-8">
      <div className="max-w-3xl mx-auto">
        <button
          onClick={() => navigate("/doctor-dashboard")}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#5A625C] hover:text-[#12372A] transition mb-5 cursor-pointer"
        >
          <ArrowLeft size={16} /> Back to Doctor Dashboard
        </button>

        {/* Authentic Clinical Rx Sheet */}
        <div className="bg-[#FCFBF8] border border-[#DDD6C8] rounded-3xl shadow-md overflow-hidden animate-fade-up">
          {/* Dark Evergreen Rx Masthead */}
          <div className="relative bg-[#12372A] text-[#FAF8F4] px-6 sm:px-9 py-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 overflow-hidden">
            <div
              className="absolute inset-0 bg-cover bg-center opacity-15 pointer-events-none"
              style={{ backgroundImage: "url('/images/prescription1.jpg')" }}
            />
            <div className="relative z-10 flex items-center gap-4">
              <div className="w-12 h-12 rounded-2xl bg-[#FAF8F4] text-[#12372A] flex items-center justify-center font-serif font-bold text-2xl shadow-sm">
                Rx
              </div>
              <div>
                <span className="font-mono text-[10px] uppercase tracking-[0.2em] text-[#E9B8A6]">
                  Digital Medical Record
                </span>
                <h1 className="font-serif text-2xl sm:text-3xl font-medium tracking-tight">
                  Clinical Prescription
                </h1>
              </div>
            </div>

            <div className="relative z-10 font-mono text-[11px] text-[#CFE0D4] bg-[#FAF8F4]/10 border border-[#FAF8F4]/15 px-3 py-1.5 rounded-lg self-start sm:self-auto flex items-center gap-1.5">
              <FileText size={13} className="text-[#E9B8A6]" />
              <span>REF #{id?.slice(-6)?.toUpperCase()}</span>
            </div>
          </div>

          <div className="p-6 sm:p-9 space-y-5">
            {errorMsg && (
              <div className="p-3.5 rounded-xl bg-[#FDF2F0] border border-[#EBC6BE] text-[#9E3320] text-xs font-medium flex items-center gap-2">
                <AlertCircle size={16} className="text-[#C44536] flex-shrink-0" />
                <span>{errorMsg}</span>
              </div>
            )}

            {successMsg && (
              <div className="p-3.5 rounded-xl bg-[#EEF3EF] border border-[#C6D8CB] text-[#12372A] text-xs font-semibold flex items-center gap-2">
                <CheckCircle2 size={16} className="text-[#1E563F] flex-shrink-0" />
                <span>{successMsg}</span>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              <div>
                <label className="font-mono text-[11px] uppercase tracking-wider font-semibold text-[#5A625C] block mb-2">
                  01 · Clinical Symptoms
                </label>
                <textarea
                  name="symptoms"
                  disabled={loading}
                  value={form.symptoms}
                  placeholder="e.g. Mild fever, dry cough for 3 days..."
                  className="w-full border border-[#DDD6C8] bg-[#F6F3EC]/50 hover:bg-white focus:bg-white p-3.5 rounded-xl h-24 focus:border-[#12372A] focus:ring-2 focus:ring-[#12372A]/10 outline-none disabled:opacity-60 text-sm transition resize-none"
                  onChange={(e) => setForm({ ...form, symptoms: e.target.value })}
                />
              </div>

              <div>
                <label className="font-mono text-[11px] uppercase tracking-wider font-semibold text-[#5A625C] block mb-2">
                  02 · Primary Diagnosis
                </label>
                <textarea
                  name="diagnosis"
                  disabled={loading}
                  value={form.diagnosis}
                  placeholder="e.g. Acute viral upper respiratory tract infection..."
                  className="w-full border border-[#DDD6C8] bg-[#F6F3EC]/50 hover:bg-white focus:bg-white p-3.5 rounded-xl h-24 focus:border-[#12372A] focus:ring-2 focus:ring-[#12372A]/10 outline-none disabled:opacity-60 text-sm transition resize-none"
                  onChange={(e) => setForm({ ...form, diagnosis: e.target.value })}
                />
              </div>
            </div>

            <div>
              <label className="font-mono text-[11px] uppercase tracking-wider font-semibold text-[#C46345] block mb-2">
                03 · Prescribed Medicines & Dosage
              </label>
              <textarea
                name="medicines"
                disabled={loading}
                value={form.medicines}
                placeholder="e.g. Paracetamol 500mg — 1 tablet after meals, twice daily for 3 days..."
                className="w-full border border-[#DDD6C8] bg-[#F6F3EC]/50 hover:bg-white focus:bg-white p-3.5 rounded-xl h-28 focus:border-[#12372A] focus:ring-2 focus:ring-[#12372A]/10 outline-none disabled:opacity-60 text-sm transition resize-none"
                onChange={(e) => setForm({ ...form, medicines: e.target.value })}
              />
            </div>

            <div>
              <label className="font-mono text-[11px] uppercase tracking-wider font-semibold text-[#5A625C] block mb-2">
                04 · Patient Instructions & Follow-up
              </label>
              <textarea
                name="instructions"
                disabled={loading}
                value={form.instructions}
                placeholder="e.g. Stay hydrated, rest well, follow up if symptoms persist after 5 days..."
                className="w-full border border-[#DDD6C8] bg-[#F6F3EC]/50 hover:bg-white focus:bg-white p-3.5 rounded-xl h-24 focus:border-[#12372A] focus:ring-2 focus:ring-[#12372A]/10 outline-none disabled:opacity-60 text-sm transition resize-none"
                onChange={(e) => setForm({ ...form, instructions: e.target.value })}
              />
            </div>

            <WaitNotice
              loading={loading}
              title="Saving prescription..."
              initialMessage="Updating patient medical record and generating digital prescription..."
              slowMessage="Connecting to cloud server... The server is updating records. Please wait a moment."
            />

            <div className="flex justify-between items-center gap-4 pt-4 border-t border-[#EFEAE0]">
              <button
                onClick={() => navigate("/doctor-dashboard")}
                disabled={loading}
                className="cursor-pointer bg-[#EFEAE0] text-[#171A18] border border-[#DDD6C8] px-5 py-3 rounded-xl hover:bg-[#E4DDD0] font-semibold text-xs transition disabled:opacity-50"
              >
                Cancel
              </button>

              <button
                onClick={handleSubmit}
                disabled={loading || Boolean(successMsg)}
                className="cursor-pointer bg-[#12372A] hover:bg-[#0B241B] disabled:bg-[#5E7A6F] text-[#FAF8F4] px-6 py-3 rounded-xl font-semibold text-xs shadow-sm transition flex items-center gap-2"
              >
                {loading ? (
                  <>
                    <Loader2 size={16} className="animate-spin" />
                    <span>Saving Prescription...</span>
                  </>
                ) : (
                  <span>Sign & Save Prescription</span>
                )}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default WritePrescription;
