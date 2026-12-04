import { X, Calendar, User, FileText, Pill } from "lucide-react";

function PatientHistoryModal({ isOpen, onClose, history, patient }) {
    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 bg-[#12372A]/45 backdrop-blur-xs flex items-center justify-center z-50 p-4">
            <div className="bg-[#FCFBF8] border border-[#DDD6C8] rounded-3xl shadow-2xl w-full max-w-2xl max-h-[82vh] flex flex-col overflow-hidden animate-fade-up">
                {/* Header */}
                <div className="bg-[#12372A] text-[#FAF8F4] px-6 py-5 flex justify-between items-center">
                    <div>
                        <span className="font-mono text-[10px] uppercase tracking-[0.2em] text-[#E9B8A6]">
                            Clinical Archive
                        </span>
                        <h2 className="font-serif text-2xl font-medium flex items-center gap-2 mt-0.5">
                            <FileText size={20} className="text-[#E9B8A6]" />
                            Medical History
                        </h2>
                        <p className="text-xs text-[#CFE0D4] mt-1">
                            Patient: <span className="font-semibold text-white">{patient?.name}</span>
                        </p>
                    </div>
                    <button onClick={onClose} className="p-2 hover:bg-[#FAF8F4]/15 rounded-xl transition cursor-pointer">
                        <X size={20} />
                    </button>
                </div>

                {/* Content */}
                <div className="flex-1 overflow-y-auto p-6 bg-[#F6F3EC]">
                    {history.length === 0 ? (
                        <div className="text-center py-12 text-[#6D756F]">
                            <FileText size={40} className="mx-auto mb-3 opacity-30" />
                            <p className="font-serif text-lg text-[#171A18]">No past medical records found.</p>
                        </div>
                    ) : (
                        <div className="space-y-5">
                            {history.map((record) => (
                                <div key={record._id} className="bg-[#FCFBF8] p-5 rounded-2xl border border-[#DDD6C8] shadow-xs relative overflow-hidden">
                                    <div className="absolute left-0 top-0 bottom-0 w-1.5 bg-[#12372A]" />

                                    <div className="flex flex-col md:flex-row justify-between md:items-start gap-3 mb-4 border-b border-[#EFEAE0] pb-3.5 pl-2">
                                        <div className="flex items-start gap-3">
                                            <div className="bg-[#EFEAE0] p-2 rounded-xl text-[#12372A]">
                                                <Calendar size={18} />
                                            </div>
                                            <div>
                                                <p className="font-serif font-semibold text-[#171A18]">
                                                    {new Date(record.date).toLocaleDateString(undefined, {
                                                        weekday: "long",
                                                        year: "numeric",
                                                        month: "long",
                                                        day: "numeric"
                                                    })}
                                                </p>
                                                <p className="font-mono text-xs text-[#6D756F]">{record.time}</p>
                                            </div>
                                        </div>

                                        <div className="flex items-center gap-1.5 bg-[#F6F3EC] border border-[#DDD6C8] px-3 py-1 rounded-full text-xs">
                                            <User size={14} className="text-[#C46345]" />
                                            <span className="text-[#171A18] font-medium">Dr. {record.doctor?.name}</span>
                                        </div>
                                    </div>

                                    <div className="space-y-3 pl-2">
                                        <div>
                                            <h4 className="font-mono text-[10px] font-bold text-[#6D756F] uppercase tracking-wider mb-1">
                                                Diagnosis
                                            </h4>
                                            <p className="text-[#171A18] text-sm font-medium">
                                                {record.prescription?.diagnosis || "No diagnosis provided"}
                                            </p>
                                        </div>

                                        {record.prescription?.symptoms && (
                                            <div>
                                                <h4 className="font-mono text-[10px] font-bold text-[#6D756F] uppercase tracking-wider mb-1">
                                                    Symptoms
                                                </h4>
                                                <p className="text-[#5A625C] text-sm">{record.prescription.symptoms}</p>
                                            </div>
                                        )}

                                        {record.prescription?.medicines && (
                                            <div className="bg-[#EEF3EF] border border-[#C6D8CB] p-4 rounded-xl flex gap-3 items-start">
                                                <Pill size={18} className="text-[#12372A] mt-0.5 shrink-0" />
                                                <div>
                                                    <h4 className="font-semibold text-xs text-[#12372A] mb-1">Prescribed Medicines</h4>
                                                    <p className="text-[#171A18] text-sm whitespace-pre-line">{record.prescription.medicines}</p>
                                                </div>
                                            </div>
                                        )}
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </div>

                {/* Footer */}
                <div className="p-4 border-t border-[#E2DCD0] bg-[#FCFBF8] flex justify-end">
                    <button
                        onClick={onClose}
                        className="px-5 py-2 bg-[#EFEAE0] text-[#171A18] border border-[#DDD6C8] rounded-xl hover:bg-[#E4DDD0] text-xs font-semibold transition cursor-pointer"
                    >
                        Close
                    </button>
                </div>
            </div>
        </div>
    );
}

export default PatientHistoryModal;
