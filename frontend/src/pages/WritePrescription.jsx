import { useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import api from "../services/api";
import { Loader2, ArrowLeft, AlertCircle, CheckCircle2 } from "lucide-react";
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
    <div className="min-h-screen bg-gray-100 flex justify-center items-center p-4 sm:p-8 bg-[url('/images/prescription1.jpg')] bg-cover bg-center relative">
      <div className="absolute inset-0 bg-slate-900/40 backdrop-blur-[2px]" />

      <div className="relative bg-white/95 backdrop-blur-md rounded-2xl shadow-xl p-6 sm:p-10 max-w-2xl w-full border border-white/60">
        <button
          onClick={() => navigate("/doctor-dashboard")}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-gray-500 hover:text-blue-600 transition mb-4 cursor-pointer"
        >
          <ArrowLeft size={16} /> Back to Doctor Dashboard
        </button>

        <h2 className="text-3xl font-bold text-center text-blue-700 mb-2">
          Write Prescription
        </h2>
        <p className="text-center text-gray-500 text-sm mb-6">
          Enter diagnosis, prescribed medicines, and patient instructions
        </p>

        {errorMsg && (
          <div className="mb-4 p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs font-medium flex items-center gap-2">
            <AlertCircle size={16} className="text-red-500 flex-shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        {successMsg && (
          <div className="mb-4 p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold flex items-center gap-2">
            <CheckCircle2 size={16} className="text-emerald-600 flex-shrink-0" />
            <span>{successMsg}</span>
          </div>
        )}

        <div className="space-y-4">
          <div>
            <label className="font-semibold text-sm text-gray-700 block mb-1">Symptoms</label>
            <textarea
              name="symptoms"
              disabled={loading}
              value={form.symptoms}
              placeholder="e.g. Mild fever, dry cough for 3 days..."
              className="w-full border border-gray-300 p-3 rounded-xl h-20 focus:ring-2 focus:ring-blue-500 outline-none disabled:opacity-60 text-sm"
              onChange={(e) => setForm({ ...form, symptoms: e.target.value })}
            />
          </div>

          <div>
            <label className="font-semibold text-sm text-gray-700 block mb-1">Diagnosis</label>
            <textarea
              name="diagnosis"
              disabled={loading}
              value={form.diagnosis}
              placeholder="e.g. Acute viral upper respiratory tract infection..."
              className="w-full border border-gray-300 p-3 rounded-xl h-20 focus:ring-2 focus:ring-blue-500 outline-none disabled:opacity-60 text-sm"
              onChange={(e) => setForm({ ...form, diagnosis: e.target.value })}
            />
          </div>

          <div>
            <label className="font-semibold text-sm text-gray-700 block mb-1">Medicines & Dosage</label>
            <textarea
              name="medicines"
              disabled={loading}
              value={form.medicines}
              placeholder="e.g. Paracetamol 500mg (1 tablet after meals, twice daily for 3 days)..."
              className="w-full border border-gray-300 p-3 rounded-xl h-24 focus:ring-2 focus:ring-blue-500 outline-none disabled:opacity-60 text-sm"
              onChange={(e) => setForm({ ...form, medicines: e.target.value })}
            />
          </div>

          <div>
            <label className="font-semibold text-sm text-gray-700 block mb-1">Instructions / Advice</label>
            <textarea
              name="instructions"
              disabled={loading}
              value={form.instructions}
              placeholder="e.g. Drink plenty of warm fluids, rest, follow up if symptoms persist after 5 days..."
              className="w-full border border-gray-300 p-3 rounded-xl h-20 focus:ring-2 focus:ring-blue-500 outline-none disabled:opacity-60 text-sm"
              onChange={(e) => setForm({ ...form, instructions: e.target.value })}
            />
          </div>

          {/* Wait notice while saving prescription */}
          <WaitNotice
            loading={loading}
            title="Saving prescription..."
            initialMessage="Updating patient medical record and generating digital prescription..."
            slowMessage="Connecting to cloud server... The server is updating records. Please wait a moment."
          />

          <div className="flex justify-between items-center gap-4 mt-6">
            <button
              onClick={() => navigate("/doctor-dashboard")}
              disabled={loading}
              className="cursor-pointer bg-gray-200 text-gray-700 px-5 py-3 rounded-xl hover:bg-gray-300 font-semibold text-sm transition disabled:opacity-50"
            >
              Cancel
            </button>

            <button
              onClick={handleSubmit}
              disabled={loading}
              className="cursor-pointer bg-blue-600 hover:bg-blue-700 disabled:bg-blue-400 text-white px-6 py-3 rounded-xl font-semibold text-sm shadow-md transition flex items-center gap-2"
            >
              {loading ? (
                <>
                  <Loader2 size={18} className="animate-spin" />
                  <span>Saving Prescription...</span>
                </>
              ) : (
                <span>Save Prescription</span>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export default WritePrescription;
