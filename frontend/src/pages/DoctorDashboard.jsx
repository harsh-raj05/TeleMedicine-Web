import { useEffect, useState, useRef, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import {
  Star,
  MessageSquare,
  User,
  Edit,
  LogOut,
  ChevronDown,
  History,
  Loader2,
  Calendar,
  Clock,
  Check,
  X,
  FileText,
  Activity,
  Video
} from "lucide-react";
import io from "socket.io-client";
import api from "../services/api";
import EditProfileModal from "../components/EditProfileModal";
import ChatBox from "../components/ChatBox";
import PatientHistoryModal from "../components/PatientHistoryModal";
import ManageScheduleModal from "../components/ManageScheduleModal";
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
  },
  cancelled: {
    label: "Cancelled",
    pill: "bg-[#FCECE9] text-[#9E3320] border-[#EDC6BE]",
    bar: "bg-[#C44536]",
  },
  pending: {
    label: "Pending",
    pill: "bg-[#FBF3E2] text-[#8F5A12] border-[#EAD3A8]",
    bar: "bg-[#C98A2C]",
  },
};

function DoctorDashboard() {
  const [appointments, setAppointments] = useState([]);
  const [reviews, setReviews] = useState([]);
  const [avgRating, setAvgRating] = useState(0);
  const [showReviews, setShowReviews] = useState(false);
  const [showProfileDropdown, setShowProfileDropdown] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showScheduleModal, setShowScheduleModal] = useState(false);
  const [currentUser, setCurrentUser] = useState(null);
  const [chatPatient, setChatPatient] = useState(null);
  const [unreadCounts, setUnreadCounts] = useState({});
  const [showHistoryModal, setShowHistoryModal] = useState(false);
  const [selectedPatientHistory, setSelectedPatientHistory] = useState([]);
  const [historyPatient, setHistoryPatient] = useState(null);
  const [loading, setLoading] = useState(true);
  const [actionLoadingId, setActionLoadingId] = useState(null);
  const [startingConsultationId, setStartingConsultationId] = useState(null);
  const [loadingHistoryId, setLoadingHistoryId] = useState(null);
  const [statusFilter, setStatusFilter] = useState("all");
  const dropdownRef = useRef(null);
  const socketRef = useRef(null);
  const navigate = useNavigate();
  const { showToast } = useToast();

  const user = JSON.parse(localStorage.getItem("user"));

  const fetchUnreadCounts = async () => {
    try {
      const res = await api.get(`/chat/unread/${user.id}`);
      setUnreadCounts(res.data);
    } catch (err) {
      console.error("Error fetching unread counts", err);
    }
  };

  useEffect(() => {
    setCurrentUser(user);
    fetchUnreadCounts();

    const fetchData = async () => {
      try {
        setLoading(true);
        const aptRes = await api.get(`/appointments/${user.id}`);
        setAppointments(sortAppointmentsLatestFirst(aptRes.data.appointments));

        const reviewRes = await api.get(`/reviews/doctor/${user.id}`);
        setReviews(reviewRes.data.reviews);
        setAvgRating(reviewRes.data.avgRating);
      } catch (err) {
        console.error("Error fetching doctor data", err);
      } finally {
        setLoading(false);
      }
    };
    fetchData();

    socketRef.current = io(SOCKET_URL, {
      auth: { token: localStorage.getItem("token") },
    });
    socketRef.current.emit("join_room", user.id);

    socketRef.current.on("receive_message", (data) => {
      if (chatPatient?._id !== data.sender) {
        setUnreadCounts((prev) => ({
          ...prev,
          [data.sender]: (prev[data.sender] || 0) + 1,
        }));
      }
    });

    socketRef.current.on("consultation:status", (payload) => {
      setAppointments((prev) => applyConsultationStatusUpdate(prev, payload));
    });

    const handleClickOutside = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setShowProfileDropdown(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);

    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      socketRef.current.disconnect();
    };
  }, [chatPatient]);

  const updateStatus = async (id, status) => {
    try {
      setActionLoadingId(`${id}-${status}`);
      await api.put(`/appointments/status/${id}`, { status });
      setAppointments((prev) =>
        prev.map((a) => (a._id === id ? { ...a, status } : a))
      );
      showToast(
        `Appointment has been ${status === "approved" ? "approved" : "cancelled"}.`,
        "success",
        status === "approved" ? "Appointment Approved" : "Appointment Cancelled"
      );
    } catch (err) {
      console.error("Error updating appointment status", err);
      showToast("Failed to update status. Please try again.", "error", "Update Failed");
    } finally {
      setActionLoadingId(null);
    }
  };

  const logout = () => {
    localStorage.clear();
    window.location.href = "/login";
  };

  const handleProfileUpdate = (updatedUser) => {
    setCurrentUser(updatedUser);
  };

  const handleViewHistory = async (patient) => {
    try {
      if (!patient?._id) {
        showToast("Patient ID is missing.", "error", "History Unavailable");
        return;
      }
      setLoadingHistoryId(patient._id);
      const res = await api.get(`/appointments/patient-history/${patient._id}`);
      setSelectedPatientHistory(res.data.history);
      setHistoryPatient(patient);
      setShowHistoryModal(true);
    } catch (err) {
      console.error("Error fetching history", err);
      showToast(
        "Failed to fetch patient history: " + (err.response?.data?.error || err.message),
        "error",
        "History Error"
      );
    } finally {
      setLoadingHistoryId(null);
    }
  };

  const handleStartConsultation = async (appointmentId) => {
    try {
      setStartingConsultationId(appointmentId);
      const res = await api.post(`/appointments/${appointmentId}/consultation/start`);
      const updated = res.data?.appointment;
      if (updated) {
        setAppointments((prev) =>
          applyConsultationStatusUpdate(prev, {
            appointmentId,
            consultationStatus: updated.consultationStatus,
            consultationStartedAt: updated.consultationStartedAt,
          })
        );
      }
      navigate(`/consultation/${appointmentId}`);
    } catch (err) {
      console.error("Error starting consultation", err);
      showToast(
        err.response?.data?.message || "Could not start video consultation.",
        "error",
        "Video Consultation"
      );
    } finally {
      setStartingConsultationId(null);
    }
  };

  const getProfilePictureUrl = () => {
    if (currentUser?.profilePicture) {
      return `${import.meta.env.VITE_API_URL || "https://telemedicine-web.onrender.com"}${currentUser.profilePicture}`;
    }
    return null;
  };

  const renderStars = (rating) => (
    <span className="inline-flex gap-0.5">
      {[1, 2, 3, 4, 5].map((star) => (
        <Star
          key={star}
          size={15}
          className={star <= rating ? "fill-[#E9B8A6] text-[#E9B8A6]" : "text-[#FAF8F4]/30"}
        />
      ))}
    </span>
  );

  const stats = useMemo(() => {
    const pending = appointments.filter((a) => a.status === "pending").length;
    const approved = appointments.filter((a) => a.status === "approved").length;
    return {
      total: appointments.length,
      pending,
      approved,
      rating: avgRating || "—",
    };
  }, [appointments, avgRating]);

  const filteredAppointments = useMemo(() => {
    if (statusFilter === "all") return appointments;
    return appointments.filter((a) => a.status === statusFilter);
  }, [appointments, statusFilter]);

  return (
    <div className="min-h-screen bg-[#F6F3EC] text-[#171A18]">
      {/* Chat Box */}
      {chatPatient && (
        <ChatBox
          currentUser={currentUser}
          receiver={chatPatient}
          onClose={() => setChatPatient(null)}
        />
      )}

      {/* Patient History Modal */}
      <PatientHistoryModal
        isOpen={showHistoryModal}
        onClose={() => setShowHistoryModal(false)}
        history={selectedPatientHistory}
        patient={historyPatient}
      />

      {/* Edit Profile Modal */}
      <EditProfileModal
        isOpen={showEditModal}
        onClose={() => setShowEditModal(false)}
        user={currentUser}
        onProfileUpdate={handleProfileUpdate}
      />

      {/* Manage Schedule Modal */}
      <ManageScheduleModal
        isOpen={showScheduleModal}
        onClose={() => setShowScheduleModal(false)}
        user={currentUser}
        onScheduleUpdate={handleProfileUpdate}
      />

      {/* Top Practice Masthead */}
      <header className="relative bg-[#12372A] text-[#FAF8F4] overflow-visible shadow-md">
        <div
          className="absolute inset-0 bg-cover bg-right opacity-20 pointer-events-none"
          style={{ backgroundImage: "url('/images/doctorDash.png')" }}
        />
        <div className="absolute inset-0 bg-gradient-to-r from-[#12372A] via-[#12372A]/95 to-[#12372A]/75 pointer-events-none" />

        <div className="relative z-20 max-w-6xl mx-auto px-4 sm:px-8 py-6 flex flex-col sm:flex-row sm:items-center justify-between gap-5">
          <div className="flex items-center gap-4">
            <div className="w-16 h-16 rounded-2xl overflow-hidden bg-[#FAF8F4]/12 border border-[#FAF8F4]/25 flex-shrink-0 shadow-sm">
              {getProfilePictureUrl() ? (
                <img
                  src={getProfilePictureUrl()}
                  alt="Profile"
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center">
                  <User size={26} className="text-[#CFE0D4]" />
                </div>
              )}
            </div>

            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-mono text-[10px] uppercase tracking-[0.2em] text-[#E9B8A6] flex items-center gap-1">
                  <Activity size={12} /> Physician Desk
                </span>
                {user.specialization && (
                  <span className="px-2.5 py-0.5 text-[11px] font-medium bg-[#FAF8F4]/12 border border-[#FAF8F4]/20 text-[#DCE8DF] rounded-full">
                    {user.specialization
                      .split("-")
                      .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
                      .join(" ")}
                  </span>
                )}
                {currentUser?.schedule?.acceptingBookings === false && (
                  <span className="px-2.5 py-0.5 text-[11px] font-semibold bg-[#FDF2F0] text-[#9E3320] rounded-full">
                    Bookings Paused
                  </span>
                )}
              </div>

              <h1 className="font-serif text-2xl sm:text-3xl font-semibold tracking-tight mt-1">
                Dr. {user.name}
              </h1>

              {avgRating > 0 && (
                <div className="flex items-center gap-2 mt-1.5">
                  {renderStars(Math.round(avgRating))}
                  <span className="font-mono text-xs text-[#D0DCD4]">
                    {avgRating} ({reviews.length} reviews)
                  </span>
                </div>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 self-start sm:self-center">
            <button
              onClick={() => setShowScheduleModal(true)}
              className="bg-[#C46345] hover:bg-[#AA5237] px-4 py-2 rounded-xl text-xs font-semibold text-white transition flex items-center gap-2 cursor-pointer shadow-sm"
            >
              <Calendar size={15} />
              <span>Manage Schedule</span>
            </button>

            <button
              onClick={() => setShowReviews(!showReviews)}
              className="bg-[#FAF8F4]/12 hover:bg-[#FAF8F4]/20 border border-[#FAF8F4]/20 px-4 py-2 rounded-xl text-xs font-semibold text-[#FAF8F4] transition flex items-center gap-2 cursor-pointer"
            >
              <MessageSquare size={15} className="text-[#E9B8A6]" />
              <span>{showReviews ? "Hide" : "Patient"} Feedback</span>
            </button>

            <div className="relative" ref={dropdownRef}>
              <button
                onClick={() => setShowProfileDropdown(!showProfileDropdown)}
                className="bg-[#FAF8F4] hover:bg-[#EFEAE0] text-[#12372A] px-4 py-2 rounded-xl text-xs font-bold shadow-sm transition flex items-center gap-2 cursor-pointer"
              >
                <User size={15} />
                <span>Profile</span>
                <ChevronDown
                  size={15}
                  className={`transition-transform ${showProfileDropdown ? "rotate-180" : ""}`}
                />
              </button>

              {showProfileDropdown && (
                <div className="absolute right-0 mt-2 w-48 bg-[#FCFBF8] border border-[#E2DCD0] rounded-2xl shadow-xl py-1.5 z-30">
                  <button
                    onClick={() => {
                      setShowScheduleModal(true);
                      setShowProfileDropdown(false);
                    }}
                    className="w-full px-4 py-2.5 text-left text-xs font-semibold text-[#171A18] hover:bg-[#F6F3EC] flex items-center gap-2 cursor-pointer"
                  >
                    <Calendar size={15} className="text-[#C46345]" />
                    Manage Schedule
                  </button>
                  <button
                    onClick={() => {
                      setShowEditModal(true);
                      setShowProfileDropdown(false);
                    }}
                    className="w-full px-4 py-2.5 text-left text-xs font-semibold text-[#171A18] hover:bg-[#F6F3EC] flex items-center gap-2 cursor-pointer"
                  >
                    <Edit size={15} className="text-[#12372A]" />
                    Edit Credentials
                  </button>
                  <div className="my-1 border-t border-[#EFEAE0]" />
                  <button
                    onClick={logout}
                    className="w-full px-4 py-2.5 text-left text-xs font-semibold text-[#9E3320] hover:bg-[#FDF2F0] flex items-center gap-2 cursor-pointer"
                  >
                    <LogOut size={15} />
                    Sign Out
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 sm:px-8 py-8 space-y-8">
        {/* Practice KPI Bar */}
        <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-[#FCFBF8] border border-[#E2DCD0] rounded-2xl p-5 shadow-sm">
            <span className="font-mono text-[10px] uppercase tracking-[0.18em] text-[#6D756F]">
              Total Consultations
            </span>
            <p className="font-serif text-3xl font-semibold text-[#171A18] mt-1.5">
              {stats.total}
            </p>
          </div>
          <div className="bg-[#FBF4E4] border border-[#EAD7AE] rounded-2xl p-5 shadow-sm">
            <span className="font-mono text-[10px] uppercase tracking-[0.18em] text-[#8F5A12]">
              Awaiting Approval
            </span>
            <p className="font-serif text-3xl font-semibold text-[#8F5A12] mt-1.5">
              {stats.pending}
            </p>
          </div>
          <div className="bg-[#EEF5F0] border border-[#CFE3D5] rounded-2xl p-5 shadow-sm">
            <span className="font-mono text-[10px] uppercase tracking-[0.18em] text-[#1E563F]">
              Active Approved
            </span>
            <p className="font-serif text-3xl font-semibold text-[#12372A] mt-1.5">
              {stats.approved}
            </p>
          </div>
          <div className="bg-[#FAF0EC] border border-[#E9CEC3] rounded-2xl p-5 shadow-sm">
            <span className="font-mono text-[10px] uppercase tracking-[0.18em] text-[#9E492D]">
              Patient Rating
            </span>
            <p className="font-serif text-3xl font-semibold text-[#9E492D] mt-1.5">
              {stats.rating}
            </p>
          </div>
        </section>

        {/* Anonymous Reviews Panel */}
        {showReviews && (
          <section className="bg-[#FCFBF8] border border-[#E2DCD0] rounded-2xl p-6 shadow-sm animate-fade-up">
            <div className="flex items-center justify-between mb-4 pb-3 border-b border-[#EFEAE0]">
              <h2 className="font-serif text-xl font-semibold text-[#171A18] flex items-center gap-2">
                <MessageSquare size={18} className="text-[#C46345]" />
                Anonymous Patient Feedback
              </h2>
              <button
                onClick={() => setShowReviews(false)}
                className="text-xs font-semibold text-[#6D756F] hover:text-[#171A18] cursor-pointer"
              >
                Close
              </button>
            </div>

            {reviews.length === 0 ? (
              <p className="text-sm text-[#6D756F] italic">No feedback received yet.</p>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 max-h-72 overflow-y-auto pr-1">
                {reviews.map((review) => (
                  <div
                    key={review._id}
                    className="p-4 bg-[#F6F3EC] rounded-xl border border-[#E2DCD0]"
                  >
                    <div className="flex items-center justify-between mb-2">
                      <span className="inline-flex gap-0.5">
                        {[1, 2, 3, 4, 5].map((star) => (
                          <Star
                            key={star}
                            size={14}
                            className={
                              star <= review.rating
                                ? "fill-[#C46345] text-[#C46345]"
                                : "text-[#D4CCC0]"
                            }
                          />
                        ))}
                      </span>
                      <span className="font-mono text-[11px] text-[#6D756F]">
                        {new Date(review.createdAt).toLocaleDateString()}
                      </span>
                    </div>
                    {review.feedback ? (
                      <p className="text-sm text-[#171A18] leading-relaxed">{review.feedback}</p>
                    ) : (
                      <p className="text-xs text-[#7A837C] italic">No written comment</p>
                    )}
                  </div>
                ))}
              </div>
            )}
          </section>
        )}

        {/* Queue Section */}
        <section className="space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-[#E2DCD0] pb-4">
            <div>
              <span className="font-mono text-[11px] uppercase tracking-[0.18em] text-[#6D756F]">
                Consultation Queue
              </span>
              <h2 className="font-serif text-2xl sm:text-3xl font-semibold text-[#171A18] mt-0.5">
                Patient Appointments
              </h2>
            </div>

            <div className="flex flex-wrap gap-2">
              {["all", "pending", "approved", "cancelled"].map((tab) => (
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
              title="Loading doctor dashboard..."
              initialMessage="Fetching your scheduled appointments, patient requests, and reviews..."
              slowMessage="Connecting to cloud server... Server is waking up from idle, which may take 20–40 seconds. Please wait."
            />
          )}

          {!loading && filteredAppointments.length === 0 && (
            <div className="bg-[#FCFBF8] border border-dashed border-[#D5CEC0] rounded-3xl p-10 text-center">
              <Calendar size={30} className="mx-auto text-[#9AA19B] mb-3" />
              <p className="font-serif text-xl text-[#171A18]">
                {appointments.length === 0
                  ? "No appointments booked yet"
                  : `No ${statusFilter} appointments`}
              </p>
            </div>
          )}

          <div className="space-y-4">
            {filteredAppointments.map((a) => {
              const badge = STATUS_BADGE[a.status] || STATUS_BADGE.pending;

              return (
                <article
                  key={a._id}
                  className="relative bg-[#FCFBF8] border border-[#E2DCD0] rounded-2xl shadow-sm hover:shadow-md transition-all overflow-hidden animate-fade-up"
                >
                  <div className={`absolute left-0 top-0 bottom-0 w-1.5 ${badge.bar}`} />

                  <div className="p-5 sm:p-6 pl-6 sm:pl-8 flex flex-col lg:flex-row lg:items-center justify-between gap-5">
                    <div className="space-y-2">
                      <div className="flex flex-wrap items-center gap-3">
                        <h3 className="font-serif text-xl font-semibold text-[#171A18]">
                          {a.patient?.name}
                        </h3>
                        <span
                          className={`px-3 py-1 rounded-full font-semibold text-[11px] border ${badge.pill}`}
                        >
                          {badge.label}
                        </span>
                        {a.status === "approved" && (() => {
                          const cMeta =
                            CONSULTATION_STATUS_META[a.consultationStatus || "scheduled"] ||
                            CONSULTATION_STATUS_META.scheduled;
                          return (
                            <span
                              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full font-semibold text-[11px] border ${cMeta.pill}`}
                            >
                              <span
                                className={`w-1.5 h-1.5 rounded-full ${cMeta.dot} ${
                                  a.consultationStatus === "waiting" ||
                                  a.consultationStatus === "in_progress"
                                    ? "animate-pulse"
                                    : ""
                                }`}
                              />
                              Video: {cMeta.label}
                            </span>
                          );
                        })()}
                      </div>

                      <div className="flex flex-wrap items-center gap-2.5 text-xs">
                        <span className="inline-flex items-center gap-1.5 font-mono text-[#3C423D] bg-[#F6F3EC] border border-[#E2DCD0] px-2.5 py-1 rounded-lg">
                          <Calendar size={12} className="text-[#C46345]" />
                          {a.date}
                        </span>
                        <span className="inline-flex items-center gap-1.5 font-mono text-[#3C423D] bg-[#F6F3EC] border border-[#E2DCD0] px-2.5 py-1 rounded-lg">
                          <Clock size={12} className="text-[#12372A]" />
                          {a.time}
                        </span>
                      </div>

                      <p className="text-sm text-[#5A625C]">
                        Reason: <span className="font-medium text-[#171A18]">{a.reason}</span>
                      </p>
                    </div>

                    {/* Unified Action Controls */}
                    <div className="flex flex-wrap gap-2.5 items-center">
                      {a.status === "approved" && (
                        <>
                          {a.consultationStatus === "completed" ? (
                            <span className="px-3.5 py-2 rounded-xl bg-[#EFEAE0] text-[#5A625C] border border-[#D4CCC0] text-xs font-semibold inline-flex items-center gap-1.5">
                              <Video size={14} />
                              <span>Call Completed</span>
                            </span>
                          ) : (
                            <button
                              disabled={startingConsultationId === a._id}
                              onClick={() => handleStartConsultation(a._id)}
                              className="px-4 py-2 rounded-xl bg-[#1E6B45] hover:bg-[#165235] text-white disabled:opacity-60 text-xs font-semibold cursor-pointer flex items-center gap-1.5 transition shadow-sm"
                            >
                              {startingConsultationId === a._id ? (
                                <>
                                  <Loader2 size={14} className="animate-spin" />
                                  <span>Starting...</span>
                                </>
                              ) : (
                                <>
                                  <Video size={14} />
                                  <span>
                                    {a.consultationStatus === "waiting" ||
                                    a.consultationStatus === "in_progress"
                                      ? "Join / Resume Call"
                                      : "Start Consultation"}
                                  </span>
                                </>
                              )}
                            </button>
                          )}

                          <button
                            onClick={async () => {
                              setChatPatient(a.patient);
                              setUnreadCounts((prev) => ({ ...prev, [a.patient._id]: 0 }));
                              try {
                                await api.put("/chat/read", {
                                  senderId: a.patient._id,
                                  receiverId: user.id,
                                });
                              } catch (err) {
                                console.error("Error marking messages as read", err);
                              }
                            }}
                            className="relative px-4 py-2 rounded-xl bg-[#12372A] hover:bg-[#0B241B] text-[#FAF8F4] text-xs font-semibold cursor-pointer flex items-center gap-1.5 transition"
                          >
                            <MessageSquare size={14} />
                            <span>Chat</span>
                            {unreadCounts[a.patient?._id] > 0 && (
                              <span className="ml-1 bg-[#C46345] text-white text-[10px] font-bold px-1.5 py-0.5 rounded-full">
                                {unreadCounts[a.patient?._id]}
                              </span>
                            )}
                          </button>

                          <button
                            disabled={loadingHistoryId === a.patient?._id}
                            onClick={() => handleViewHistory(a.patient)}
                            className="px-4 py-2 rounded-xl bg-[#EFEAE0] hover:bg-[#E4DDD0] text-[#171A18] border border-[#D4CCC0] disabled:opacity-60 text-xs font-semibold cursor-pointer flex items-center gap-1.5 transition"
                            title="View Medical History"
                          >
                            {loadingHistoryId === a.patient?._id ? (
                              <>
                                <Loader2 size={14} className="animate-spin" />
                                <span>Loading...</span>
                              </>
                            ) : (
                              <>
                                <History size={14} />
                                <span>History</span>
                              </>
                            )}
                          </button>

                          <button
                            onClick={() => navigate(`/write-prescription/${a._id}`)}
                            className="px-4 py-2 rounded-xl bg-[#C46345] hover:bg-[#AA5237] text-white text-xs font-semibold cursor-pointer flex items-center gap-1.5 transition"
                          >
                            <FileText size={14} />
                            <span>Write Rx</span>
                          </button>
                        </>
                      )}

                      {a.status === "pending" && (
                        <button
                          disabled={actionLoadingId === `${a._id}-approved`}
                          onClick={() => updateStatus(a._id, "approved")}
                          className="px-4 py-2 rounded-xl bg-[#1E6B45] hover:bg-[#165235] text-white disabled:opacity-60 text-xs font-semibold cursor-pointer flex items-center gap-1.5 transition"
                        >
                          {actionLoadingId === `${a._id}-approved` ? (
                            <>
                              <Loader2 size={14} className="animate-spin" />
                              <span>Approving...</span>
                            </>
                          ) : (
                            <>
                              <Check size={14} />
                              <span>Approve</span>
                            </>
                          )}
                        </button>
                      )}

                      {a.status !== "cancelled" && (
                        <button
                          disabled={actionLoadingId === `${a._id}-cancelled`}
                          onClick={() => updateStatus(a._id, "cancelled")}
                          className="px-4 py-2 rounded-xl bg-[#FCFBF8] hover:bg-[#FDF2F0] text-[#9E3320] border border-[#EBC6BE] disabled:opacity-60 text-xs font-semibold cursor-pointer flex items-center gap-1.5 transition"
                        >
                          {actionLoadingId === `${a._id}-cancelled` ? (
                            <>
                              <Loader2 size={14} className="animate-spin" />
                              <span>Cancelling...</span>
                            </>
                          ) : (
                            <>
                              <X size={14} />
                              <span>Cancel</span>
                            </>
                          )}
                        </button>
                      )}
                    </div>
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

export default DoctorDashboard;
