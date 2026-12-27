import { useEffect, useState, useRef, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import {
  Star,
  MessageSquare,
  Loader2,
  Calendar,
  Clock,
  Plus,
  LogOut,
  FileText,
  Download,
  Activity,
  CheckCircle2,
  Hourglass,
  XCircle,
  Stethoscope,
  Video
} from "lucide-react";
import io from "socket.io-client";
import api from "../services/api";
import RatingModal from "../components/RatingModal";
import ChatBox from "../components/ChatBox";
import WaitNotice from "../components/WaitNotice";
import { useToast } from "../context/ToastContext";
import { sortAppointmentsLatestFirst } from "../utils/sortAppointments";
import {
  CONSULTATION_STATUS_META,
  applyConsultationStatusUpdate,
} from "../utils/consultationStatus";

const SOCKET_URL = import.meta.env.VITE_API_URL || "https://telemedicine-web.onrender.com";

const STATUS_BADGE = {
  approved: {
    label: "Approved",
    pill: "bg-[#E6F2EA] text-[#175938] border-[#BBDAC6]",
    bar: "bg-[#1E6B45]",
    Icon: CheckCircle2,
  },
  cancelled: {
    label: "Cancelled",
    pill: "bg-[#FCECE9] text-[#9E3320] border-[#EDC6BE]",
    bar: "bg-[#C44536]",
    Icon: XCircle,
  },
  pending: {
    label: "Pending",
    pill: "bg-[#FBF3E2] text-[#8F5A12] border-[#EAD3A8]",
    bar: "bg-[#C98A2C]",
    Icon: Hourglass,
  },
};

function PatientDashboard() {
  const [appointments, setAppointments] = useState([]);
  const [reviewedAppointments, setReviewedAppointments] = useState({});
  const [ratingModal, setRatingModal] = useState({ open: false, appointment: null });
  const [chatDoctor, setChatDoctor] = useState(null);
  const [unreadCounts, setUnreadCounts] = useState({});
  const [loading, setLoading] = useState(true);
  const [downloadingPdfId, setDownloadingPdfId] = useState(null);
  const [statusFilter, setStatusFilter] = useState("all");
  const socketRef = useRef(null);
  const navigate = useNavigate();
  const { showToast } = useToast();

  const user = JSON.parse(localStorage.getItem("user"));

  const fetchAppointments = async () => {
    try {
      setLoading(true);
      const res = await api.get(`/appointments/${user.id}`);
      const sorted = sortAppointmentsLatestFirst(res.data.appointments);
      setAppointments(sorted);

      const reviewed = {};
      for (const apt of res.data.appointments) {
        if (apt.status === "approved") {
          try {
            const checkRes = await api.get(`/reviews/check/${apt._id}`);
            reviewed[apt._id] = checkRes.data.reviewed;
          } catch {
            reviewed[apt._id] = false;
          }
        }
      }
      setReviewedAppointments(reviewed);
    } catch (err) {
      console.error("Error fetching patient appointments", err);
    } finally {
      setLoading(false);
    }
  };

  const fetchUnreadCounts = async () => {
    try {
      const res = await api.get(`/chat/unread/${user.id}`);
      setUnreadCounts(res.data);
    } catch (err) {
      console.error("Error fetching unread counts", err);
    }
  };

  useEffect(() => {
    fetchAppointments();
    fetchUnreadCounts();

    socketRef.current = io(SOCKET_URL, {
      auth: { token: localStorage.getItem("token") },
    });
    socketRef.current.emit("join_room", user.id);

    socketRef.current.on("receive_message", (data) => {
      if (chatDoctor?._id !== data.sender) {
        setUnreadCounts((prev) => ({
          ...prev,
          [data.sender]: (prev[data.sender] || 0) + 1,
        }));
      }
    });

    socketRef.current.on("consultation:status", (payload) => {
      setAppointments((prev) => applyConsultationStatusUpdate(prev, payload));
      if (payload?.consultationStatus === "waiting") {
        showToast(
          "Your doctor has started the video consultation. Join when ready.",
          "success",
          "Consultation Ready"
        );
      } else if (payload?.consultationStatus === "completed") {
        showToast("Your video consultation has ended.", "info", "Consultation Completed");
      }
    });

    return () => {
      socketRef.current.disconnect();
    };
  }, [chatDoctor]);

  const logout = () => {
    localStorage.clear();
    window.location.href = "/login";
  };

  const handleRatingSuccess = () => {
    fetchAppointments();
  };

  const openChat = async (doctor) => {
    setChatDoctor(doctor);
    setUnreadCounts((prev) => ({ ...prev, [doctor._id]: 0 }));
    try {
      await api.put("/chat/read", { senderId: doctor._id, receiverId: user.id });
    } catch (err) {
      console.error("Error marking messages as read", err);
    }
  };

  const stats = useMemo(() => {
    const approved = appointments.filter((a) => a.status === "approved").length;
    const pending = appointments.filter((a) => a.status === "pending").length;
    const rxCount = appointments.filter((a) => Boolean(a.prescription?.medicines)).length;
    return { total: appointments.length, approved, pending, rxCount };
  }, [appointments]);

  const filteredAppointments = useMemo(() => {
    if (statusFilter === "all") return appointments;
    return appointments.filter((a) => a.status === statusFilter);
  }, [appointments, statusFilter]);

  return (
    <div className="min-h-screen bg-[#F6F3EC] text-[#171A18]">
      {/* Chat Box */}
      {chatDoctor && (
        <ChatBox
          currentUser={user}
          receiver={chatDoctor}
          onClose={() => setChatDoctor(null)}
        />
      )}

      {/* Rating Modal */}
      <RatingModal
        isOpen={ratingModal.open}
        onClose={() => setRatingModal({ open: false, appointment: null })}
        appointment={ratingModal.appointment}
        onSuccess={handleRatingSuccess}
      />

      {/* Top Sticky Masthead */}
      <header className="sticky top-0 z-40 bg-[#FCFBF8]/90 backdrop-blur-md border-b border-[#E2DCD0]">
        <div className="max-w-6xl mx-auto px-4 sm:px-8 py-3.5 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-[#12372A] text-[#FAF8F4] flex items-center justify-center shadow-sm">
              <Activity size={18} />
            </div>
            <div>
              <span className="font-serif text-lg font-semibold tracking-tight text-[#171A18]">
                TeleHealth
              </span>
              <span className="hidden sm:inline-block ml-2 font-mono text-[10px] uppercase tracking-[0.18em] text-[#C46345] font-semibold">
                Patient Journal
              </span>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={() => navigate("/book-appointment")}
              className="cursor-pointer bg-[#12372A] hover:bg-[#0B241B] text-[#FAF8F4] px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold shadow-sm transition flex items-center gap-1.5"
            >
              <Plus size={16} />
              <span>Book Visit</span>
            </button>

            <div className="hidden sm:flex items-center gap-2.5 pl-3 border-l border-[#E2DCD0]">
              <img
                src="/images/user1.png"
                alt={user.name}
                className="w-8 h-8 rounded-full border border-[#D4CCC0] object-cover bg-[#EFEAE0]"
              />
              <span className="text-xs font-semibold text-[#3C423D]">{user.name}</span>
            </div>

            <button
              onClick={logout}
              className="cursor-pointer p-2 sm:px-3 sm:py-2 rounded-xl border border-[#E2DCD0] bg-[#FCFBF8] hover:bg-[#FDF2F0] hover:border-[#EBC6BE] text-[#5A625C] hover:text-[#9E3320] text-xs font-semibold transition flex items-center gap-1.5"
              title="Sign Out"
            >
              <LogOut size={15} />
              <span className="hidden sm:inline">Sign Out</span>
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 sm:px-8 py-8 space-y-8">
        {/* Asymmetric Editorial Hero + Quick Summary Strip */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
          <div className="lg:col-span-8 relative rounded-3xl overflow-hidden bg-[#12372A] text-[#FAF8F4] p-7 sm:p-9 flex flex-col justify-between min-h-[210px] shadow-md">
            <div
              className="absolute inset-0 bg-cover bg-center opacity-25"
              style={{ backgroundImage: "url('/images/telemed10.jpg')" }}
            />
            <div className="absolute inset-0 bg-gradient-to-r from-[#12372A] via-[#12372A]/90 to-[#12372A]/60" />

            <div className="relative z-10">
              <span className="font-mono text-[11px] uppercase tracking-[0.2em] text-[#E9B8A6]">
                Welcome Back
              </span>
              <h1 className="font-serif text-3xl sm:text-4xl font-medium mt-1.5 tracking-tight">
                Hello, <em className="italic font-normal text-[#E9B8A6]">{user.name}</em>
              </h1>
              <p className="text-sm text-[#D0DCD4] mt-2 max-w-lg leading-relaxed">
                Track upcoming specialist consultations, message approved physicians directly, and download your verified prescriptions anytime.
              </p>
            </div>

            <div className="relative z-10 mt-6 flex flex-wrap items-center gap-3">
              <button
                onClick={() => navigate("/book-appointment")}
                className="cursor-pointer bg-[#FAF8F4] hover:bg-[#EFEAE0] text-[#12372A] px-5 py-2.5 rounded-xl text-xs font-bold shadow-sm transition inline-flex items-center gap-2"
              >
                <Plus size={15} />
                Schedule New Appointment
              </button>
            </div>
          </div>

          {/* Right 4-Col Clean Metrics Box */}
          <div className="lg:col-span-4 bg-[#FCFBF8] border border-[#E2DCD0] rounded-3xl p-6 grid grid-cols-2 gap-4 shadow-sm">
            <div className="p-3.5 rounded-2xl bg-[#F6F3EC] border border-[#EAE4D8] flex flex-col justify-between">
              <span className="font-mono text-[10px] uppercase tracking-wider text-[#6D756F]">
                Total Visits
              </span>
              <span className="font-serif text-3xl font-semibold text-[#171A18] mt-2">
                {stats.total}
              </span>
            </div>
            <div className="p-3.5 rounded-2xl bg-[#EEF5F0] border border-[#CFE3D5] flex flex-col justify-between">
              <span className="font-mono text-[10px] uppercase tracking-wider text-[#1E563F]">
                Approved
              </span>
              <span className="font-serif text-3xl font-semibold text-[#12372A] mt-2">
                {stats.approved}
              </span>
            </div>
            <div className="p-3.5 rounded-2xl bg-[#FBF4E4] border border-[#EAD7AE] flex flex-col justify-between">
              <span className="font-mono text-[10px] uppercase tracking-wider text-[#8F5A12]">
                Pending
              </span>
              <span className="font-serif text-3xl font-semibold text-[#8F5A12] mt-2">
                {stats.pending}
              </span>
            </div>
            <div className="p-3.5 rounded-2xl bg-[#FAF0EC] border border-[#E9CEC3] flex flex-col justify-between">
              <span className="font-mono text-[10px] uppercase tracking-wider text-[#9E492D]">
                Digital Rx
              </span>
              <span className="font-serif text-3xl font-semibold text-[#9E492D] mt-2">
                {stats.rxCount}
              </span>
            </div>
          </div>
        </section>

        {/* Section Header + Status Filter Pills */}
        <section className="space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-[#E2DCD0] pb-4">
            <div>
              <span className="font-mono text-[11px] uppercase tracking-[0.18em] text-[#6D756F]">
                Chronological Record
              </span>
              <h2 className="font-serif text-2xl sm:text-3xl font-semibold text-[#171A18] mt-0.5">
                Your Appointments
              </h2>
            </div>

            <div className="flex flex-wrap gap-2">
              {["all", "approved", "pending", "cancelled"].map((tab) => (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setStatusFilter(tab)}
                  className={`px-3.5 py-1.5 rounded-full text-xs font-semibold capitalize transition cursor-pointer border ${
                    statusFilter === tab
                      ? "bg-[#12372A] text-[#FAF8F4] border-[#12372A]"
                      : "bg-[#FCFBF8] text-[#5A625C] border-[#DDD6C8] hover:border-[#12372A]/40"
                  }`}
                >
                  {tab}
                </button>
              ))}
            </div>
          </div>

          {loading && (
            <WaitNotice
              loading={loading}
              title="Loading your health portal..."
              initialMessage="Fetching your appointments, doctors, and prescriptions from the server..."
              slowMessage="Connecting to cloud server... Server is waking up from idle, which may take 20–40 seconds. Please wait."
            />
          )}

          {!loading && filteredAppointments.length === 0 && (
            <div className="bg-[#FCFBF8] border border-dashed border-[#D5CEC0] rounded-3xl p-10 text-center">
              <Stethoscope size={32} className="mx-auto text-[#9AA19B] mb-3" />
              <p className="font-serif text-xl text-[#171A18]">
                {appointments.length === 0
                  ? "No appointments scheduled yet"
                  : `No ${statusFilter} appointments`}
              </p>
              <p className="text-sm text-[#6D756F] mt-1">
                {appointments.length === 0
                  ? "Book your first virtual consultation with one of our specialists."
                  : "Try selecting another filter tab above."}
              </p>
            </div>
          )}

          {/* Appointment List */}
          <div className="space-y-5">
            {filteredAppointments.map((a) => {
              const badge = STATUS_BADGE[a.status] || STATUS_BADGE.pending;
              const BadgeIcon = badge.Icon;

              return (
                <article
                  key={a._id}
                  className="relative bg-[#FCFBF8] border border-[#E2DCD0] rounded-2xl shadow-sm hover:shadow-md transition-all overflow-hidden animate-fade-up"
                >
                  {/* Left Status Accent Bar */}
                  <div className={`absolute left-0 top-0 bottom-0 w-1.5 ${badge.bar}`} />

                  <div className="p-5 sm:p-7 pl-6 sm:pl-8">
                    {/* Top Row: Doctor & Status */}
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-[#EFEAE0]">
                      <div className="flex items-start sm:items-center gap-3.5">
                        <div className="w-11 h-11 rounded-xl bg-[#EFEAE0] border border-[#DDD6C8] flex items-center justify-center text-[#12372A] flex-shrink-0">
                          <Stethoscope size={20} />
                        </div>
                        <div>
                          <div className="flex flex-wrap items-center gap-2">
                            <h3 className="font-serif text-xl font-semibold text-[#171A18]">
                              Dr. {a.doctor?.name}
                            </h3>
                            {a.doctor?.specialization && (
                              <span className="px-2.5 py-0.5 text-[11px] font-semibold bg-[#EFEAE0] text-[#3C423D] border border-[#DDD6C8] rounded-full">
                                {a.doctor.specialization
                                  .split("-")
                                  .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
                                  .join(" ")}
                              </span>
                            )}
                          </div>
                          <p className="text-xs text-[#5A625C] mt-1">
                            Reason: <span className="font-medium text-[#171A18]">{a.reason}</span>
                          </p>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-2 self-start sm:self-center">
                        <span className="inline-flex items-center gap-1.5 font-mono text-xs text-[#3C423D] bg-[#F6F3EC] border border-[#E2DCD0] px-3 py-1.5 rounded-lg">
                          <Calendar size={13} className="text-[#C46345]" />
                          {a.date}
                        </span>
                        <span className="inline-flex items-center gap-1.5 font-mono text-xs text-[#3C423D] bg-[#F6F3EC] border border-[#E2DCD0] px-3 py-1.5 rounded-lg">
                          <Clock size={13} className="text-[#12372A]" />
                          {a.time}
                        </span>
                        <span
                          className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold border ${badge.pill}`}
                        >
                          <BadgeIcon size={13} />
                          {badge.label}
                        </span>
                        {a.status === "approved" && (() => {
                          const cMeta =
                            CONSULTATION_STATUS_META[a.consultationStatus || "scheduled"] ||
                            CONSULTATION_STATUS_META.scheduled;
                          return (
                            <span
                              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border ${cMeta.pill}`}
                            >
                              <span
                                className={`w-1.5 h-1.5 rounded-full ${cMeta.dot} ${
                                  a.consultationStatus === "waiting" ||
                                  a.consultationStatus === "in_progress"
                                    ? "animate-pulse"
                                    : ""
                                }`}
                              />
                              Call: {cMeta.label}
                            </span>
                          );
                        })()}
                      </div>
                    </div>

                    {/* Prescription Sheet */}
                    {a.prescription?.medicines ? (
                      <div className="mt-5 bg-[#F6F3EC] border border-[#DDD6C8] rounded-2xl p-5">
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4 pb-3 border-b border-[#E2DCD0]">
                          <div className="flex items-center gap-2">
                            <div className="w-7 h-7 rounded-lg bg-[#12372A] text-[#FAF8F4] flex items-center justify-center font-serif font-bold text-sm">
                              Rx
                            </div>
                            <h4 className="font-serif text-lg font-semibold text-[#171A18]">
                              Digital Prescription
                            </h4>
                          </div>

                          <button
                            disabled={downloadingPdfId === a._id}
                            onClick={() => {
                              setDownloadingPdfId(a._id);
                              const token = localStorage.getItem("token");
                              showToast("Opening your prescription PDF...", "success", "Prescription PDF");
                              window.open(
                                `https://telemedicine-web.onrender.com/api/appointments/prescription-pdf/${a._id}?token=${token}`
                              );
                              setTimeout(() => setDownloadingPdfId(null), 3000);
                            }}
                            className="cursor-pointer bg-[#12372A] hover:bg-[#0B241B] disabled:bg-[#5E7A6F] text-[#FAF8F4] px-4 py-2 rounded-xl text-xs font-semibold transition inline-flex items-center gap-2 self-start sm:self-auto"
                          >
                            {downloadingPdfId === a._id ? (
                              <>
                                <Loader2 size={14} className="animate-spin" />
                                <span>Preparing PDF...</span>
                              </>
                            ) : (
                              <>
                                <Download size={14} />
                                <span>Download Rx PDF</span>
                              </>
                            )}
                          </button>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
                          <div className="bg-[#FCFBF8] p-3.5 rounded-xl border border-[#E6E0D4]">
                            <span className="font-mono text-[10px] uppercase tracking-wider text-[#6D756F] block mb-1">
                              Symptoms
                            </span>
                            <p className="text-[#171A18]">{a.prescription.symptoms || "—"}</p>
                          </div>
                          <div className="bg-[#FCFBF8] p-3.5 rounded-xl border border-[#E6E0D4]">
                            <span className="font-mono text-[10px] uppercase tracking-wider text-[#6D756F] block mb-1">
                              Diagnosis
                            </span>
                            <p className="text-[#171A18] font-medium">{a.prescription.diagnosis || "—"}</p>
                          </div>
                          <div className="bg-[#FCFBF8] p-3.5 rounded-xl border border-[#E6E0D4]">
                            <span className="font-mono text-[10px] uppercase tracking-wider text-[#C46345] font-semibold block mb-1">
                              Medicines & Dosage
                            </span>
                            <p className="text-[#171A18] font-medium">{a.prescription.medicines}</p>
                          </div>
                          <div className="bg-[#FCFBF8] p-3.5 rounded-xl border border-[#E6E0D4]">
                            <span className="font-mono text-[10px] uppercase tracking-wider text-[#6D756F] block mb-1">
                              Instructions
                            </span>
                            <p className="text-[#171A18]">{a.prescription.instructions || "—"}</p>
                          </div>
                        </div>
                      </div>
                    ) : (
                      <div className="mt-4 flex items-center gap-2 text-xs text-[#7A837C]">
                        <FileText size={14} />
                        <span>Prescription has not been issued for this consultation yet.</span>
                      </div>
                    )}

                    {/* Approved Actions */}
                    {a.status === "approved" && (
                      <div className="mt-5 pt-4 border-t border-[#EFEAE0] flex flex-wrap gap-3 items-center">
                        {a.consultationStatus === "completed" ? (
                          <button
                            onClick={() => navigate(`/consultation/${a._id}`)}
                            className="cursor-pointer inline-flex items-center gap-2 bg-[#EFEAE0] hover:bg-[#E4DDD0] text-[#5A625C] border border-[#D4CCC0] px-4 py-2 rounded-xl text-xs font-semibold transition"
                          >
                            <Video size={15} />
                            <span>Consultation Ended</span>
                          </button>
                        ) : (
                          <button
                            onClick={() => navigate(`/consultation/${a._id}`)}
                            className={`cursor-pointer inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold transition shadow-sm ${
                              a.consultationStatus === "waiting" ||
                              a.consultationStatus === "in_progress"
                                ? "bg-[#1E6B45] hover:bg-[#165235] text-white"
                                : "bg-[#FAF0EC] hover:bg-[#F5E1D9] text-[#9E492D] border border-[#E9CEC3]"
                            }`}
                          >
                            <Video size={15} />
                            <span>
                              {a.consultationStatus === "waiting" ||
                              a.consultationStatus === "in_progress"
                                ? "Join Video Consultation (Live)"
                                : "Join Video Consultation"}
                            </span>
                          </button>
                        )}

                        <button
                          onClick={() => openChat(a.doctor)}
                          className="relative cursor-pointer inline-flex items-center gap-2 bg-[#12372A] hover:bg-[#0B241B] text-[#FAF8F4] px-4 py-2 rounded-xl text-xs font-semibold transition shadow-sm"
                        >
                          <MessageSquare size={15} />
                          <span>Chat with Doctor</span>
                          {unreadCounts[a.doctor?._id] > 0 && (
                            <span className="ml-1 bg-[#C46345] text-white text-[10px] font-bold px-1.5 py-0.5 rounded-full">
                              {unreadCounts[a.doctor?._id]}
                            </span>
                          )}
                        </button>

                        {reviewedAppointments[a._id] ? (
                          <span className="inline-flex items-center gap-1.5 text-[#175938] text-xs font-semibold bg-[#E6F2EA] border border-[#BBDAC6] px-3.5 py-2 rounded-xl">
                            <Star size={14} className="fill-[#175938]" />
                            Reviewed
                          </span>
                        ) : (
                          <button
                            onClick={() => setRatingModal({ open: true, appointment: a })}
                            className="cursor-pointer inline-flex items-center gap-2 bg-[#FAF0EC] hover:bg-[#F5E1D9] text-[#9E492D] border border-[#E9CEC3] px-4 py-2 rounded-xl text-xs font-semibold transition"
                          >
                            <Star size={15} />
                            <span>Rate Experience</span>
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        </section>
      </main>
    </div>
  );
}

export default PatientDashboard;
