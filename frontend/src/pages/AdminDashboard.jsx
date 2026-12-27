import { useEffect, useState, useMemo, useCallback } from "react";
import {
  ShieldCheck,
  Users,
  Stethoscope,
  Calendar,
  Star,
  LogOut,
  Check,
  X,
  Trash2,
  Ban,
  CheckCircle2,
  Eye,
  Search,
  RefreshCw,
  FileText,
  ExternalLink,
  Loader2,
  Clock,
  AlertTriangle,
  LayoutDashboard
} from "lucide-react";
import api from "../services/api";
import WaitNotice from "../components/WaitNotice";
import { useToast } from "../context/ToastContext";

const API_ORIGIN = import.meta.env.VITE_API_URL || "https://telemedicine-web.onrender.com";

const formatSpec = (spec) =>
  spec
    ? spec
        .split("-")
        .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
        .join(" ")
    : "General";

const VERIFICATION_BADGE = {
  pending: "bg-[#FBF3E2] text-[#8F5A12] border-[#EAD3A8]",
  approved: "bg-[#E6F2EA] text-[#175938] border-[#BBDAC6]",
  rejected: "bg-[#FCECE9] text-[#9E3320] border-[#EDC6BE]",
};

function AdminDashboard() {
  const [activeTab, setActiveTab] = useState("overview");
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({});
  const [doctors, setDoctors] = useState([]);
  const [users, setUsers] = useState([]);
  const [appointments, setAppointments] = useState([]);
  const [reviews, setReviews] = useState([]);

  // Filters & search
  const [doctorFilter, setDoctorFilter] = useState("pending");
  const [userFilter, setUserFilter] = useState("all");
  const [userSearch, setUserSearch] = useState("");
  const [aptFilter, setAptFilter] = useState("all");
  const [aptSearch, setAptSearch] = useState("");

  // Interactive modals / confirmations
  const [proofPreview, setProofPreview] = useState(null);
  const [rejectTarget, setRejectTarget] = useState(null);
  const [rejectReason, setRejectReason] = useState("");
  const [confirmDeleteId, setConfirmDeleteId] = useState(null);
  const [busyKey, setBusyKey] = useState(null);

  const { showToast } = useToast();
  const adminUser = JSON.parse(localStorage.getItem("user") || "{}");

  const loadAllAdminData = useCallback(async () => {
    try {
      setLoading(true);
      const [overviewRes, doctorsRes, usersRes, aptsRes, reviewsRes] = await Promise.all([
        api.get("/admin/overview"),
        api.get("/admin/doctors"),
        api.get("/admin/users"),
        api.get("/admin/appointments"),
        api.get("/admin/reviews"),
      ]);

      setStats(overviewRes.data.stats || {});
      setDoctors(doctorsRes.data.doctors || []);
      setUsers(usersRes.data.users || []);
      setAppointments(aptsRes.data.appointments || []);
      setReviews(reviewsRes.data.reviews || []);
    } catch (err) {
      console.error("Admin data fetch error:", err);
      showToast(
        err.response?.data?.message || "Failed to load admin console data.",
        "error",
        "Load Failed"
      );
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    loadAllAdminData();
  }, [loadAllAdminData]);

  const logout = () => {
    localStorage.clear();
    window.location.href = "/login";
  };

  // Doctor Approval / Rejection
  const handleVerifyDoctor = async (doctorId, status, reason = "") => {
    try {
      setBusyKey(`verify-${doctorId}-${status}`);
      const res = await api.put(`/admin/doctors/${doctorId}/verify`, {
        status,
        rejectionReason: reason,
      });

      const updatedDoc = res.data.doctor;
      setDoctors((prev) => prev.map((d) => (d._id === doctorId ? updatedDoc : d)));
      setUsers((prev) => prev.map((u) => (u._id === doctorId ? updatedDoc : u)));

      // Refresh overview counters accurately
      const overviewRes = await api.get("/admin/overview");
      setStats(overviewRes.data.stats || {});

      setRejectTarget(null);
      setRejectReason("");
      showToast(res.data.message, "success", status === "approved" ? "Doctor Approved" : "Status Updated");
    } catch (err) {
      showToast(
        err.response?.data?.message || "Failed to update verification status.",
        "error",
        "Verification Error"
      );
    } finally {
      setBusyKey(null);
    }
  };

  // Suspend / Activate User
  const handleToggleUserStatus = async (userObj) => {
    const nextActive = userObj.isActive === false;
    try {
      setBusyKey(`user-status-${userObj._id}`);
      const res = await api.put(`/admin/users/${userObj._id}/status`, { isActive: nextActive });
      const updated = res.data.user;
      setUsers((prev) => prev.map((u) => (u._id === userObj._id ? updated : u)));
      setDoctors((prev) => prev.map((d) => (d._id === userObj._id ? updated : d)));
      const overviewRes = await api.get("/admin/overview");
      setStats(overviewRes.data.stats || {});
      showToast(res.data.message, "success", nextActive ? "Account Activated" : "Account Suspended");
    } catch (err) {
      showToast(err.response?.data?.message || "Failed to update account status.", "error");
    } finally {
      setBusyKey(null);
    }
  };

  // Delete User
  const handleDeleteUser = async (userId) => {
    try {
      setBusyKey(`delete-user-${userId}`);
      const res = await api.delete(`/admin/users/${userId}`);
      setUsers((prev) => prev.filter((u) => u._id !== userId));
      setDoctors((prev) => prev.filter((d) => d._id !== userId));
      setAppointments((prev) =>
        prev.filter((a) => a.patient?._id !== userId && a.doctor?._id !== userId)
      );
      setReviews((prev) =>
        prev.filter((r) => r.patient?._id !== userId && r.doctor?._id !== userId)
      );
      const overviewRes = await api.get("/admin/overview");
      setStats(overviewRes.data.stats || {});
      setConfirmDeleteId(null);
      showToast(res.data.message, "success", "User Deleted");
    } catch (err) {
      showToast(err.response?.data?.message || "Failed to delete user.", "error");
    } finally {
      setBusyKey(null);
    }
  };

  // Update Appointment Status
  const handleAppointmentStatus = async (aptId, status) => {
    try {
      setBusyKey(`apt-${aptId}-${status}`);
      const res = await api.put(`/admin/appointments/${aptId}/status`, { status });
      setAppointments((prev) => prev.map((a) => (a._id === aptId ? res.data.appointment : a)));
      const overviewRes = await api.get("/admin/overview");
      setStats(overviewRes.data.stats || {});
      showToast(res.data.message, "success", "Appointment Updated");
    } catch (err) {
      showToast(err.response?.data?.message || "Failed to update appointment.", "error");
    } finally {
      setBusyKey(null);
    }
  };

  // Delete Appointment
  const handleDeleteAppointment = async (aptId) => {
    try {
      setBusyKey(`delete-apt-${aptId}`);
      const res = await api.delete(`/admin/appointments/${aptId}`);
      setAppointments((prev) => prev.filter((a) => a._id !== aptId));
      const overviewRes = await api.get("/admin/overview");
      setStats(overviewRes.data.stats || {});
      setConfirmDeleteId(null);
      showToast(res.data.message, "success", "Appointment Deleted");
    } catch (err) {
      showToast(err.response?.data?.message || "Failed to delete appointment.", "error");
    } finally {
      setBusyKey(null);
    }
  };

  // Delete Review
  const handleDeleteReview = async (reviewId) => {
    try {
      setBusyKey(`delete-review-${reviewId}`);
      const res = await api.delete(`/admin/reviews/${reviewId}`);
      setReviews((prev) => prev.filter((r) => r._id !== reviewId));
      const overviewRes = await api.get("/admin/overview");
      setStats(overviewRes.data.stats || {});
      setConfirmDeleteId(null);
      showToast(res.data.message, "success", "Review Removed");
    } catch (err) {
      showToast(err.response?.data?.message || "Failed to remove review.", "error");
    } finally {
      setBusyKey(null);
    }
  };

  const pendingDoctorsList = useMemo(
    () => doctors.filter((d) => (d.verificationStatus || "approved") === "pending"),
    [doctors]
  );

  const filteredDoctors = useMemo(() => {
    if (doctorFilter === "all") return doctors;
    return doctors.filter((d) => (d.verificationStatus || "approved") === doctorFilter);
  }, [doctors, doctorFilter]);

  const filteredUsers = useMemo(() => {
    return users.filter((u) => {
      if (userFilter === "patient" && u.role !== "patient") return false;
      if (userFilter === "doctor" && u.role !== "doctor") return false;
      if (userFilter === "suspended" && u.isActive !== false) return false;

      if (userSearch.trim()) {
        const q = userSearch.trim().toLowerCase();
        return (
          u.name?.toLowerCase().includes(q) ||
          u.email?.toLowerCase().includes(q) ||
          u.specialization?.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [users, userFilter, userSearch]);

  const filteredAppointments = useMemo(() => {
    return appointments.filter((a) => {
      if (aptFilter !== "all" && a.status !== aptFilter) return false;
      if (aptSearch.trim()) {
        const q = aptSearch.trim().toLowerCase();
        return (
          a.patient?.name?.toLowerCase().includes(q) ||
          a.doctor?.name?.toLowerCase().includes(q) ||
          a.reason?.toLowerCase().includes(q) ||
          a.date?.includes(q)
        );
      }
      return true;
    });
  }, [appointments, aptFilter, aptSearch]);

  const tabs = [
    { id: "overview", label: "Overview", Icon: LayoutDashboard },
    {
      id: "doctors",
      label: "Doctor Approvals",
      Icon: Stethoscope,
      badge: pendingDoctorsList.length,
    },
    { id: "users", label: "Users", Icon: Users },
    { id: "appointments", label: "Appointments", Icon: Calendar },
    { id: "reviews", label: "Reviews", Icon: Star },
  ];

  const handleInspectProof = async (doc) => {
    if (proofPreview?.objectUrl) {
      URL.revokeObjectURL(proofPreview.objectUrl);
    }

    setProofPreview({
      doctor: doc,
      loading: true,
      objectUrl: null,
      isPdf: false,
      error: "",
    });

    try {
      const res = await api.get(`/admin/doctors/${doc._id}/proof`, {
        responseType: "blob",
      });

      const contentType = res.headers?.["content-type"] || res.data?.type || "";
      const objectUrl = URL.createObjectURL(res.data);

      setProofPreview({
        doctor: doc,
        loading: false,
        objectUrl,
        isPdf: contentType.toLowerCase().includes("pdf"),
        error: "",
      });
    } catch (err) {
      // Fallback for legacy /uploads/... paths if backend hasn't been redeployed yet
      if (doc.verificationProof?.startsWith("/uploads/")) {
        try {
          const fallbackRes = await fetch(`${API_ORIGIN}${doc.verificationProof}`);
          if (fallbackRes.ok) {
            const blob = await fallbackRes.blob();
            const contentType = fallbackRes.headers.get("content-type") || blob.type || "";
            const objectUrl = URL.createObjectURL(blob);
            setProofPreview({
              doctor: doc,
              loading: false,
              objectUrl,
              isPdf:
                contentType.toLowerCase().includes("pdf") ||
                doc.verificationProof.toLowerCase().endsWith(".pdf"),
              error: "",
            });
            return;
          }
        } catch {
          // fall through to detailed error message below
        }
      }

      let msg = "Unable to load verification proof.";
      if (err.response?.data instanceof Blob) {
        try {
          const text = await err.response.data.text();
          const parsed = JSON.parse(text);
          if (parsed?.message) msg = parsed.message;
        } catch {
          if (err.response?.status === 404) {
            msg =
              "Proof not found!";
          }
        }
      } else if (err.response?.data?.message) {
        msg = err.response.data.message;
      }

      setProofPreview({
        doctor: doc,
        loading: false,
        objectUrl: null,
        isPdf: false,
        error: msg,
      });
    }
  };

  const closeProofPreview = () => {
    if (proofPreview?.objectUrl) {
      URL.revokeObjectURL(proofPreview.objectUrl);
    }
    setProofPreview(null);
  };

  return (
    <div className="min-h-screen bg-[#F6F3EC] text-[#171A18]">
      {/* Proof Document Preview Modal */}
      {proofPreview && (
        <div className="fixed inset-0 bg-[#12372A]/55 backdrop-blur-xs flex items-center justify-center z-50 p-4">
          <div className="bg-[#FCFBF8] border border-[#DDD6C8] rounded-3xl w-full max-w-3xl max-h-[88vh] flex flex-col overflow-hidden shadow-2xl animate-fade-up">
            <div className="bg-[#12372A] text-[#FAF8F4] px-6 py-4 flex items-center justify-between gap-4">
              <div>
                <span className="font-mono text-[10px] uppercase tracking-[0.2em] text-[#E9B8A6]">
                  Submitted Verification Proof
                </span>
                <h3 className="font-serif text-xl font-medium">
                  Dr. {proofPreview.doctor?.name} · License #{proofPreview.doctor?.medicalLicenseNumber || "N/A"}
                </h3>
              </div>
              <div className="flex items-center gap-2">
                {proofPreview.objectUrl && (
                  <a
                    href={proofPreview.objectUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-3 py-1.5 rounded-lg bg-[#FAF8F4]/15 hover:bg-[#FAF8F4]/25 text-xs font-semibold flex items-center gap-1.5"
                  >
                    <ExternalLink size={14} /> Open Original
                  </a>
                )}
                <button
                  onClick={closeProofPreview}
                  className="p-1.5 hover:bg-[#FAF8F4]/15 rounded-xl cursor-pointer"
                >
                  <X size={18} />
                </button>
              </div>
            </div>

            <div className="flex-1 overflow-auto p-6 bg-[#F6F3EC] flex items-center justify-center min-h-[260px]">
              {proofPreview.loading ? (
                <div className="flex flex-col items-center gap-2 text-[#12372A]">
                  <Loader2 size={28} className="animate-spin" />
                  <span className="text-xs font-semibold">Loading verification document...</span>
                </div>
              ) : proofPreview.error ? (
                <div className="max-w-md text-center bg-[#FDF2F0] border border-[#EBC6BE] rounded-2xl p-6 text-[#9E3320] space-y-2">
                  <AlertTriangle size={28} className="mx-auto text-[#C44536]" />
                  <h4 className="font-serif text-lg font-semibold">Proof Document Unavailable</h4>
                  <p className="text-xs leading-relaxed">{proofPreview.error}</p>
                </div>
              ) : proofPreview.isPdf ? (
                <iframe
                  src={proofPreview.objectUrl}
                  title="Verification Proof PDF"
                  className="w-full h-[65vh] rounded-xl border border-[#DDD6C8] bg-white"
                />
              ) : (
                <img
                  src={proofPreview.objectUrl}
                  alt={`Proof for Dr. ${proofPreview.doctor?.name}`}
                  className="max-h-[65vh] rounded-xl border border-[#DDD6C8] shadow-sm object-contain bg-white"
                />
              )}
            </div>
          </div>
        </div>
      )}

      {/* Reject Reason Modal */}
      {rejectTarget && (
        <div className="fixed inset-0 bg-[#12372A]/45 backdrop-blur-xs flex items-center justify-center z-50 p-4">
          <div className="bg-[#FCFBF8] border border-[#DDD6C8] rounded-3xl p-6 max-w-md w-full shadow-2xl animate-fade-up">
            <span className="font-mono text-[10px] uppercase tracking-[0.2em] text-[#C44536] font-semibold">
              Application Decision
            </span>
            <h3 className="font-serif text-2xl font-semibold text-[#171A18] mt-1">
              Reject Dr. {rejectTarget.name}
            </h3>
            <p className="text-xs text-[#5A625C] mt-1 mb-4">
              Optionally provide a reason so the applicant knows why verification was declined.
            </p>
            <textarea
              value={rejectReason}
              onChange={(e) => setRejectReason(e.target.value)}
              placeholder="e.g., Medical license photo is unreadable or registration number could not be verified..."
              className="w-full border border-[#DDD6C8] bg-[#F6F3EC] focus:bg-white p-3 rounded-xl h-28 text-sm outline-none focus:border-[#12372A] resize-none mb-4"
            />
            <div className="flex gap-3">
              <button
                type="button"
                onClick={() => {
                  setRejectTarget(null);
                  setRejectReason("");
                }}
                className="flex-1 py-2.5 rounded-xl bg-[#EFEAE0] hover:bg-[#E4DDD0] text-xs font-semibold text-[#171A18] border border-[#DDD6C8] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={busyKey === `verify-${rejectTarget._id}-rejected`}
                onClick={() => handleVerifyDoctor(rejectTarget._id, "rejected", rejectReason)}
                className="flex-1 py-2.5 rounded-xl bg-[#C44536] hover:bg-[#9E3320] text-white text-xs font-semibold cursor-pointer flex items-center justify-center gap-1.5"
              >
                {busyKey === `verify-${rejectTarget._id}-rejected` ? (
                  <Loader2 size={14} className="animate-spin" />
                ) : (
                  <X size={14} />
                )}
                <span>Confirm Rejection</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Top Admin Masthead */}
      <header className="bg-[#12372A] text-[#FAF8F4] shadow-md">
        <div className="max-w-7xl mx-auto px-4 sm:px-8 py-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div className="w-11 h-11 rounded-2xl bg-[#FAF8F4]/12 border border-[#FAF8F4]/20 flex items-center justify-center">
              <ShieldCheck size={22} className="text-[#E9B8A6]" />
            </div>
            <div>
              <span className="font-mono text-[10px] uppercase tracking-[0.22em] text-[#E9B8A6]">
                System Governance
              </span>
              <h1 className="font-serif text-2xl sm:text-3xl font-semibold tracking-tight">
                Admin Control Center
              </h1>
              <p className="text-xs text-[#CFE0D4]">
                Signed in as {adminUser.name || "Administrator"} ({adminUser.email})
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5 self-start sm:self-center">
            <button
              onClick={loadAllAdminData}
              disabled={loading}
              className="px-3.5 py-2 rounded-xl bg-[#FAF8F4]/12 hover:bg-[#FAF8F4]/20 border border-[#FAF8F4]/20 text-xs font-semibold flex items-center gap-1.5 cursor-pointer transition"
            >
              <RefreshCw size={14} className={loading ? "animate-spin" : ""} />
              <span>Refresh</span>
            </button>
            <button
              onClick={logout}
              className="px-4 py-2 rounded-xl bg-[#FAF8F4] hover:bg-[#EFEAE0] text-[#12372A] text-xs font-bold flex items-center gap-1.5 cursor-pointer transition"
            >
              <LogOut size={14} />
              <span>Sign Out</span>
            </button>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="max-w-7xl mx-auto px-4 sm:px-8 flex gap-1 overflow-x-auto no-scrollbar border-t border-[#FAF8F4]/12 pt-2">
          {tabs.map((tab) => {
            const Icon = tab.Icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`px-4 py-2.5 rounded-t-xl text-xs font-semibold flex items-center gap-2 transition cursor-pointer whitespace-nowrap ${
                  active
                    ? "bg-[#F6F3EC] text-[#12372A]"
                    : "text-[#D0DCD4] hover:text-white hover:bg-[#FAF8F4]/10"
                }`}
              >
                <Icon size={15} />
                <span>{tab.label}</span>
                {tab.badge > 0 && (
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#C46345] text-white">
                    {tab.badge}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-8 py-8 space-y-6">
        <WaitNotice
          loading={loading}
          title="Loading platform administration data..."
          initialMessage="Fetching doctor verification queue, users, appointments, and reviews..."
          slowMessage="Connecting to cloud server... Server is waking up from idle. Please wait."
        />

        {/* TAB 1: OVERVIEW */}
        {!loading && activeTab === "overview" && (
          <div className="space-y-8 animate-fade-up">
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
              <div className="bg-[#FCFBF8] border border-[#E2DCD0] rounded-2xl p-4">
                <span className="font-mono text-[10px] uppercase tracking-wider text-[#6D756F]">
                  Patients
                </span>
                <p className="font-serif text-3xl font-semibold mt-1">{stats.totalPatients ?? 0}</p>
              </div>
              <div className="bg-[#EEF5F0] border border-[#CFE3D5] rounded-2xl p-4">
                <span className="font-mono text-[10px] uppercase tracking-wider text-[#1E563F]">
                  Verified Doctors
                </span>
                <p className="font-serif text-3xl font-semibold text-[#12372A] mt-1">
                  {stats.approvedDoctors ?? 0}
                </p>
              </div>
              <div className="bg-[#FBF4E4] border border-[#EAD7AE] rounded-2xl p-4">
                <span className="font-mono text-[10px] uppercase tracking-wider text-[#8F5A12]">
                  Pending Doctors
                </span>
                <p className="font-serif text-3xl font-semibold text-[#8F5A12] mt-1">
                  {stats.pendingDoctors ?? 0}
                </p>
              </div>
              <div className="bg-[#FCFBF8] border border-[#E2DCD0] rounded-2xl p-4">
                <span className="font-mono text-[10px] uppercase tracking-wider text-[#6D756F]">
                  Appointments
                </span>
                <p className="font-serif text-3xl font-semibold mt-1">
                  {stats.totalAppointments ?? 0}
                </p>
              </div>
              <div className="bg-[#FDF2F0] border border-[#EBC6BE] rounded-2xl p-4">
                <span className="font-mono text-[10px] uppercase tracking-wider text-[#9E3320]">
                  Suspended Users
                </span>
                <p className="font-serif text-3xl font-semibold text-[#9E3320] mt-1">
                  {stats.suspendedUsers ?? 0}
                </p>
              </div>
              <div className="bg-[#FAF0EC] border border-[#E9CEC3] rounded-2xl p-4">
                <span className="font-mono text-[10px] uppercase tracking-wider text-[#9E492D]">
                  Total Reviews
                </span>
                <p className="font-serif text-3xl font-semibold text-[#9E492D] mt-1">
                  {stats.totalReviews ?? 0}
                </p>
              </div>
            </div>

            {/* Pending Doctor Verification Highlight */}
            <section className="bg-[#FCFBF8] border border-[#E2DCD0] rounded-3xl p-6 shadow-sm">
              <div className="flex flex-wrap items-center justify-between gap-3 mb-5 pb-3 border-b border-[#EFEAE0]">
                <div>
                  <span className="font-mono text-[10px] uppercase tracking-[0.18em] text-[#C46345] font-semibold">
                    Action Required
                  </span>
                  <h2 className="font-serif text-2xl font-semibold">
                    Pending Doctor Verification Requests ({pendingDoctorsList.length})
                  </h2>
                </div>
                <button
                  onClick={() => {
                    setDoctorFilter("pending");
                    setActiveTab("doctors");
                  }}
                  className="text-xs font-semibold text-[#12372A] hover:text-[#C46345] underline underline-offset-4 cursor-pointer"
                >
                  Open Full Verification Queue →
                </button>
              </div>

              {pendingDoctorsList.length === 0 ? (
                <div className="text-center py-8 text-sm text-[#5A625C]">
                  <CheckCircle2 size={28} className="mx-auto text-[#1E6B45] mb-2" />
                  All doctor registration requests have been reviewed.
                </div>
              ) : (
                <div className="space-y-4">
                  {pendingDoctorsList.slice(0, 5).map((doc) => (
                    <div
                      key={doc._id}
                      className="p-4 rounded-2xl bg-[#F6F3EC] border border-[#DDD6C8] flex flex-col lg:flex-row lg:items-center justify-between gap-4"
                    >
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="font-serif text-lg font-semibold">Dr. {doc.name}</h3>
                          <span className="text-xs px-2.5 py-0.5 rounded-full bg-[#FCFBF8] border border-[#DDD6C8] font-medium">
                            {formatSpec(doc.specialization)}
                          </span>
                          <span className="font-mono text-[11px] text-[#C46345] font-semibold">
                            License: {doc.medicalLicenseNumber || "Not provided"}
                          </span>
                        </div>
                        <p className="text-xs text-[#5A625C]">
                          {doc.email} · {doc.degreeQualification} · {doc.workingExperience} · {doc.contactNumber}
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        {doc.verificationProof && (
                          <button
                            onClick={() => handleInspectProof(doc)}
                            className="px-3.5 py-2 rounded-xl bg-[#FCFBF8] hover:bg-white border border-[#DDD6C8] text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                          >
                            <Eye size={14} className="text-[#12372A]" />
                            <span>View Proof</span>
                          </button>
                        )}
                        <button
                          disabled={busyKey === `verify-${doc._id}-approved`}
                          onClick={() => handleVerifyDoctor(doc._id, "approved")}
                          className="px-3.5 py-2 rounded-xl bg-[#1E6B45] hover:bg-[#165235] text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                        >
                          <Check size={14} /> Approve
                        </button>
                        <button
                          onClick={() => setRejectTarget(doc)}
                          className="px-3.5 py-2 rounded-xl bg-[#FDF2F0] hover:bg-[#F9E3DF] text-[#9E3320] border border-[#EBC6BE] text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                        >
                          <X size={14} /> Reject
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>
        )}

        {/* TAB 2: DOCTOR APPROVALS */}
        {!loading && activeTab === "doctors" && (
          <section className="space-y-5 animate-fade-up">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#E2DCD0] pb-4">
              <div>
                <h2 className="font-serif text-2xl font-semibold">Doctor Verification & Registry</h2>
                <p className="text-xs text-[#5A625C]">
                  Inspect submitted medical licenses and proof certificates before approving doctors.
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                {["pending", "approved", "rejected", "all"].map((tab) => (
                  <button
                    key={tab}
                    onClick={() => setDoctorFilter(tab)}
                    className={`px-3.5 py-1.5 rounded-full text-xs font-semibold capitalize border cursor-pointer transition ${
                      doctorFilter === tab
                        ? "bg-[#12372A] text-[#FAF8F4] border-[#12372A]"
                        : "bg-[#FCFBF8] text-[#5A625C] border-[#DDD6C8]"
                    }`}
                  >
                    {tab}
                  </button>
                ))}
              </div>
            </div>

            {filteredDoctors.length === 0 ? (
              <div className="bg-[#FCFBF8] border border-dashed border-[#D5CEC0] rounded-3xl p-10 text-center text-sm text-[#6D756F]">
                No doctor records matching "{doctorFilter}".
              </div>
            ) : (
              <div className="space-y-4">
                {filteredDoctors.map((doc) => {
                  const status = doc.verificationStatus || "approved";
                  return (
                    <div
                      key={doc._id}
                      className="bg-[#FCFBF8] border border-[#E2DCD0] rounded-2xl p-5 shadow-xs space-y-4"
                    >
                      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                        <div className="space-y-1.5">
                          <div className="flex flex-wrap items-center gap-2.5">
                            <h3 className="font-serif text-xl font-semibold">Dr. {doc.name}</h3>
                            <span
                              className={`px-3 py-0.5 rounded-full text-[11px] font-bold border uppercase ${
                                VERIFICATION_BADGE[status] || VERIFICATION_BADGE.pending
                              }`}
                            >
                              {status}
                            </span>
                            {doc.isActive === false && (
                              <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-[#9E3320] text-white">
                                SUSPENDED
                              </span>
                            )}
                          </div>
                          <p className="text-xs text-[#5A625C]">
                            {doc.email} · {formatSpec(doc.specialization)} · Phone: {doc.contactNumber || "—"}
                          </p>
                          <div className="flex flex-wrap gap-3 text-xs pt-1">
                            <span className="bg-[#F6F3EC] border border-[#E2DCD0] px-2.5 py-1 rounded-lg">
                              <strong>Degree:</strong> {doc.degreeQualification || "—"}
                            </span>
                            <span className="bg-[#F6F3EC] border border-[#E2DCD0] px-2.5 py-1 rounded-lg">
                              <strong>Experience:</strong> {doc.workingExperience || "—"}
                            </span>
                            <span className="bg-[#F6F3EC] border border-[#E2DCD0] px-2.5 py-1 rounded-lg font-mono">
                              <strong>License:</strong> {doc.medicalLicenseNumber || "Legacy / Not submitted"}
                            </span>
                          </div>
                          {status === "rejected" && doc.rejectionReason && (
                            <p className="text-xs text-[#9E3320] mt-1">
                              <strong>Rejection Note:</strong> {doc.rejectionReason}
                            </p>
                          )}
                        </div>

                        <div className="flex flex-wrap items-center gap-2">
                          {doc.verificationProof ? (
                            <button
                              onClick={() => handleInspectProof(doc)}
                              className="px-3.5 py-2 rounded-xl bg-[#EFEAE0] hover:bg-[#E4DDD0] border border-[#DDD6C8] text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                            >
                              <FileText size={14} className="text-[#12372A]" />
                              <span>Inspect Proof</span>
                            </button>
                          ) : (
                            <span className="text-xs text-[#8E958F] italic px-2">No proof uploaded</span>
                          )}

                          {status !== "approved" && (
                            <button
                              disabled={busyKey === `verify-${doc._id}-approved`}
                              onClick={() => handleVerifyDoctor(doc._id, "approved")}
                              className="px-4 py-2 rounded-xl bg-[#1E6B45] hover:bg-[#165235] text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                            >
                              <Check size={14} /> Approve Doctor
                            </button>
                          )}

                          {status !== "rejected" && (
                            <button
                              onClick={() => setRejectTarget(doc)}
                              className="px-4 py-2 rounded-xl bg-[#FDF2F0] hover:bg-[#F9E3DF] text-[#9E3320] border border-[#EBC6BE] text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                            >
                              <X size={14} /> {status === "approved" ? "Revoke / Reject" : "Reject"}
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        )}

        {/* TAB 3: ALL USERS */}
        {!loading && activeTab === "users" && (
          <section className="space-y-5 animate-fade-up">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-[#E2DCD0] pb-4">
              <div className="relative flex-1 max-w-md">
                <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#7A837C]" />
                <input
                  value={userSearch}
                  onChange={(e) => setUserSearch(e.target.value)}
                  placeholder="Search users by name, email, or specialty..."
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-[#DDD6C8] bg-[#FCFBF8] text-sm outline-none focus:border-[#12372A]"
                />
              </div>
              <div className="flex flex-wrap gap-2">
                {[
                  { id: "all", label: "All Users" },
                  { id: "patient", label: "Patients" },
                  { id: "doctor", label: "Doctors" },
                  { id: "suspended", label: "Suspended" },
                ].map((f) => (
                  <button
                    key={f.id}
                    onClick={() => setUserFilter(f.id)}
                    className={`px-3.5 py-1.5 rounded-full text-xs font-semibold border cursor-pointer transition ${
                      userFilter === f.id
                        ? "bg-[#12372A] text-[#FAF8F4] border-[#12372A]"
                        : "bg-[#FCFBF8] text-[#5A625C] border-[#DDD6C8]"
                    }`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-3">
              {filteredUsers.map((u) => (
                <div
                  key={u._id}
                  className="bg-[#FCFBF8] border border-[#E2DCD0] rounded-2xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                >
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="font-serif text-lg font-semibold">
                        {u.role === "doctor" ? `Dr. ${u.name}` : u.name}
                      </h3>
                      <span className="px-2.5 py-0.5 rounded-full text-[11px] font-mono uppercase bg-[#EFEAE0] text-[#3C423D] border border-[#DDD6C8]">
                        {u.role}
                      </span>
                      {u.isActive === false ? (
                        <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-[#FDF2F0] text-[#9E3320] border border-[#EBC6BE]">
                          Suspended
                        </span>
                      ) : (
                        <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-[#E6F2EA] text-[#175938] border border-[#BBDAC6]">
                          Active
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-[#5A625C] mt-1">
                      {u.email}
                      {u.specialization ? ` · ${formatSpec(u.specialization)}` : ""}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      disabled={busyKey === `user-status-${u._id}`}
                      onClick={() => handleToggleUserStatus(u)}
                      className={`px-3.5 py-2 rounded-xl text-xs font-semibold border flex items-center gap-1.5 cursor-pointer transition ${
                        u.isActive === false
                          ? "bg-[#E6F2EA] hover:bg-[#D5EBD9] text-[#175938] border-[#BBDAC6]"
                          : "bg-[#FBF3E2] hover:bg-[#F5E6C8] text-[#8F5A12] border-[#EAD3A8]"
                      }`}
                    >
                      <Ban size={13} />
                      <span>{u.isActive === false ? "Activate" : "Suspend"}</span>
                    </button>

                    {confirmDeleteId === u._id ? (
                      <div className="flex items-center gap-1.5">
                        <button
                          disabled={busyKey === `delete-user-${u._id}`}
                          onClick={() => handleDeleteUser(u._id)}
                          className="px-3 py-2 rounded-xl bg-[#C44536] text-white text-xs font-semibold cursor-pointer flex items-center gap-1"
                        >
                          <AlertTriangle size={13} /> Confirm Delete
                        </button>
                        <button
                          onClick={() => setConfirmDeleteId(null)}
                          className="px-2.5 py-2 rounded-xl bg-[#EFEAE0] text-xs font-semibold cursor-pointer"
                        >
                          Cancel
                        </button>
                      </div>
                    ) : (
                      <button
                        onClick={() => setConfirmDeleteId(u._id)}
                        className="px-3.5 py-2 rounded-xl bg-[#FDF2F0] hover:bg-[#F9E3DF] text-[#9E3320] border border-[#EBC6BE] text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                      >
                        <Trash2 size={13} /> Delete
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* TAB 4: ALL APPOINTMENTS */}
        {!loading && activeTab === "appointments" && (
          <section className="space-y-5 animate-fade-up">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-[#E2DCD0] pb-4">
              <div className="relative flex-1 max-w-md">
                <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#7A837C]" />
                <input
                  value={aptSearch}
                  onChange={(e) => setAptSearch(e.target.value)}
                  placeholder="Search by patient, doctor, reason, or date..."
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-[#DDD6C8] bg-[#FCFBF8] text-sm outline-none focus:border-[#12372A]"
                />
              </div>
              <div className="flex flex-wrap gap-2">
                {["all", "pending", "approved", "cancelled"].map((s) => (
                  <button
                    key={s}
                    onClick={() => setAptFilter(s)}
                    className={`px-3.5 py-1.5 rounded-full text-xs font-semibold capitalize border cursor-pointer transition ${
                      aptFilter === s
                        ? "bg-[#12372A] text-[#FAF8F4] border-[#12372A]"
                        : "bg-[#FCFBF8] text-[#5A625C] border-[#DDD6C8]"
                    }`}
                  >
                    {s}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-3">
              {filteredAppointments.map((a) => (
                <div
                  key={a._id}
                  className="bg-[#FCFBF8] border border-[#E2DCD0] rounded-2xl p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
                >
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2.5">
                      <span className="font-serif text-lg font-semibold">
                        {a.patient?.name || "Deleted Patient"}
                      </span>
                      <span className="text-xs text-[#6D756F]">with</span>
                      <span className="font-serif text-lg font-semibold text-[#12372A]">
                        Dr. {a.doctor?.name || "Deleted Doctor"}
                      </span>
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold border uppercase ${
                          VERIFICATION_BADGE[a.status] || VERIFICATION_BADGE.pending
                        }`}
                      >
                        {a.status}
                      </span>
                    </div>
                    <div className="flex flex-wrap gap-3 text-xs text-[#5A625C]">
                      <span className="font-mono flex items-center gap-1">
                        <Calendar size={12} className="text-[#C46345]" /> {a.date}
                      </span>
                      <span className="font-mono flex items-center gap-1">
                        <Clock size={12} className="text-[#12372A]" /> {a.time}
                      </span>
                      <span>Reason: {a.reason}</span>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {a.status !== "approved" && (
                      <button
                        disabled={busyKey === `apt-${a._id}-approved`}
                        onClick={() => handleAppointmentStatus(a._id, "approved")}
                        className="px-3.5 py-2 rounded-xl bg-[#1E6B45] hover:bg-[#165235] text-white text-xs font-semibold cursor-pointer flex items-center gap-1"
                      >
                        <Check size={13} /> Approve
                      </button>
                    )}
                    {a.status !== "cancelled" && (
                      <button
                        disabled={busyKey === `apt-${a._id}-cancelled`}
                        onClick={() => handleAppointmentStatus(a._id, "cancelled")}
                        className="px-3.5 py-2 rounded-xl bg-[#FBF3E2] hover:bg-[#F5E6C8] text-[#8F5A12] border border-[#EAD3A8] text-xs font-semibold cursor-pointer flex items-center gap-1"
                      >
                        <X size={13} /> Cancel
                      </button>
                    )}

                    {confirmDeleteId === a._id ? (
                      <div className="flex items-center gap-1.5">
                        <button
                          disabled={busyKey === `delete-apt-${a._id}`}
                          onClick={() => handleDeleteAppointment(a._id)}
                          className="px-3 py-2 rounded-xl bg-[#C44536] text-white text-xs font-semibold cursor-pointer"
                        >
                          Confirm Delete
                        </button>
                        <button
                          onClick={() => setConfirmDeleteId(null)}
                          className="px-2.5 py-2 rounded-xl bg-[#EFEAE0] text-xs font-semibold cursor-pointer"
                        >
                          Cancel
                        </button>
                      </div>
                    ) : (
                      <button
                        onClick={() => setConfirmDeleteId(a._id)}
                        className="px-3.5 py-2 rounded-xl bg-[#FDF2F0] hover:bg-[#F9E3DF] text-[#9E3320] border border-[#EBC6BE] text-xs font-semibold flex items-center gap-1 cursor-pointer"
                      >
                        <Trash2 size={13} /> Delete
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* TAB 5: REVIEWS MODERATION */}
        {!loading && activeTab === "reviews" && (
          <section className="space-y-4 animate-fade-up">
            <h2 className="font-serif text-2xl font-semibold border-b border-[#E2DCD0] pb-3">
              Patient Reviews Moderation ({reviews.length})
            </h2>

            {reviews.length === 0 ? (
              <div className="bg-[#FCFBF8] border border-dashed border-[#D5CEC0] rounded-3xl p-10 text-center text-sm text-[#6D756F]">
                No reviews submitted yet.
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {reviews.map((r) => (
                  <div
                    key={r._id}
                    className="bg-[#FCFBF8] border border-[#E2DCD0] rounded-2xl p-5 flex flex-col justify-between gap-3"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2 mb-2">
                        <span className="inline-flex gap-0.5">
                          {[1, 2, 3, 4, 5].map((star) => (
                            <Star
                              key={star}
                              size={14}
                              className={
                                star <= r.rating
                                  ? "fill-[#C46345] text-[#C46345]"
                                  : "text-[#D4CCC0]"
                              }
                            />
                          ))}
                        </span>
                        <span className="font-mono text-[11px] text-[#6D756F]">
                          {new Date(r.createdAt).toLocaleDateString()}
                        </span>
                      </div>
                      <p className="text-xs text-[#5A625C] mb-2">
                        Patient: <strong className="text-[#171A18]">{r.patient?.name || "Unknown"}</strong> →
                        Doctor: <strong className="text-[#12372A]"> Dr. {r.doctor?.name || "Unknown"}</strong>
                      </p>
                      <p className="text-sm text-[#171A18]">
                        {r.feedback || <span className="italic text-[#7A837C]">No comment left</span>}
                      </p>
                    </div>

                    <div className="flex justify-end pt-2 border-t border-[#EFEAE0]">
                      {confirmDeleteId === r._id ? (
                        <div className="flex items-center gap-1.5">
                          <button
                            disabled={busyKey === `delete-review-${r._id}`}
                            onClick={() => handleDeleteReview(r._id)}
                            className="px-3 py-1.5 rounded-xl bg-[#C44536] text-white text-xs font-semibold cursor-pointer"
                          >
                            Confirm Remove
                          </button>
                          <button
                            onClick={() => setConfirmDeleteId(null)}
                            className="px-2.5 py-1.5 rounded-xl bg-[#EFEAE0] text-xs font-semibold cursor-pointer"
                          >
                            Cancel
                          </button>
                        </div>
                      ) : (
                        <button
                          onClick={() => setConfirmDeleteId(r._id)}
                          className="px-3 py-1.5 rounded-xl bg-[#FDF2F0] hover:bg-[#F9E3DF] text-[#9E3320] border border-[#EBC6BE] text-xs font-semibold flex items-center gap-1 cursor-pointer"
                        >
                          <Trash2 size={13} /> Remove Review
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        )}
      </main>
    </div>
  );
}

export default AdminDashboard;
