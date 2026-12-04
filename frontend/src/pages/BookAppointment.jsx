import { useEffect, useState, useMemo } from "react";
import { useNavigate, Link } from "react-router-dom";
import {
  Star,
  Info,
  Calendar,
  Clock,
  Stethoscope,
  User,
  Sunrise,
  Sun,
  Moon,
  Check,
  CalendarDays,
  Sparkles,
  ChevronRight,
  AlertCircle,
  ArrowLeft,
  CheckCircle2
} from "lucide-react";
import api from "../services/api";
import DoctorDescriptionPopup from "../components/DoctorDescriptionPopup";
import WaitNotice from "../components/WaitNotice";
import { useToast } from "../context/ToastContext";

const SPECIALIZATIONS = [
  { value: "general-physician", label: "General Physician" },
  { value: "dermatologist", label: "Dermatologist (Skin)" },
  { value: "cardiologist", label: "Cardiologist (Heart)" },
  { value: "dentist", label: "Dentist (Oral Health)" },
  { value: "orthopedic", label: "Orthopedic (Bones/Joints)" },
  { value: "neurologist", label: "Neurologist (Brain/Nerves)" },
  { value: "pediatrician", label: "Pediatrician (Child Care)" },
  { value: "gynecologist", label: "Gynecologist (Women's Health)" },
  { value: "psychiatrist", label: "Psychiatrist (Mental Health)" },
  { value: "ophthalmologist", label: "Ophthalmologist (Eyes)" },
  { value: "ent-specialist", label: "ENT Specialist (Ear/Nose/Throat)" },
  { value: "pulmonologist", label: "Pulmonologist (Lungs)" },
  { value: "gastroenterologist", label: "Gastroenterologist (Digestive)" },
];

const TIME_SLOTS = {
  morning: [
    "09:00 AM", "09:30 AM", "10:00 AM", "10:30 AM", "11:00 AM", "11:30 AM"
  ],
  afternoon: [
    "12:30 PM", "01:00 PM", "01:30 PM", "02:00 PM", "02:30 PM", "03:00 PM", "03:30 PM", "04:00 PM", "04:30 PM"
  ],
  evening: [
    "05:00 PM", "05:30 PM", "06:00 PM", "06:30 PM", "07:00 PM", "07:30 PM", "08:00 PM"
  ]
};

const formatSpecialization = (spec) => {
  if (!spec) return "";
  return spec
    .split("-")
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");
};

// Generate upcoming days starting from today
const getUpcomingDays = (count = 10) => {
  const days = [];
  const today = new Date();

  for (let i = 0; i < count; i++) {
    const d = new Date(today);
    d.setDate(today.getDate() + i);

    const year = d.getFullYear();
    const month = String(d.getMonth() + 1).padStart(2, "0");
    const dateNum = String(d.getDate()).padStart(2, "0");
    const iso = `${year}-${month}-${dateNum}`;

    let dayLabel = d.toLocaleDateString("en-US", { weekday: "short" });
    if (i === 0) dayLabel = "Today";
    else if (i === 1) dayLabel = "Tomorrow";

    days.push({
      iso,
      dayLabel,
      weekday: d.toLocaleDateString("en-US", { weekday: "short" }),
      dateNum,
      monthName: d.toLocaleDateString("en-US", { month: "short" }),
      isToday: i === 0,
    });
  }
  return days;
};

// Check if a time slot has already passed for today
const isSlotPassed = (timeStr, selectedDateStr) => {
  if (!selectedDateStr) return false;
  const now = new Date();
  const todayISO = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;

  if (selectedDateStr !== todayISO) return false;

  const [time, period] = timeStr.split(" ");
  let [hours, minutes] = time.split(":").map(Number);
  if (period === "PM" && hours < 12) hours += 12;
  if (period === "AM" && hours === 12) hours = 0;

  const slotTime = new Date();
  slotTime.setHours(hours, minutes, 0, 0);

  return slotTime <= now;
};

// Format ISO date string into human-friendly format
const formatFriendlyDate = (isoStr) => {
  if (!isoStr) return "";
  const [year, month, day] = isoStr.split("-").map(Number);
  if (!year || !month || !day) return isoStr;
  const d = new Date(year, month - 1, day);
  return d.toLocaleDateString("en-US", {
    weekday: "long",
    month: "short",
    day: "numeric",
    year: "numeric"
  });
};

function BookAppointment() {
  const [doctors, setDoctors] = useState([]);
  const [filteredDoctors, setFilteredDoctors] = useState([]);
  const [filterSpec, setFilterSpec] = useState("");
  const [ratings, setRatings] = useState({});
  const [form, setForm] = useState({
    doctor: "",
    date: "",
    time: "",
    reason: ""
  });
  const [errors, setErrors] = useState({});
  const [errorMsg, setErrorMsg] = useState("");
  const [successMsg, setSuccessMsg] = useState("");
  const [selectedDoctor, setSelectedDoctor] = useState(null);
  const [descriptionPopup, setDescriptionPopup] = useState({ open: false, doctor: null });
  const [activeTimePeriod, setActiveTimePeriod] = useState("all");
  const [customTime, setCustomTime] = useState("");
  const [showCustomTimeInput, setShowCustomTimeInput] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [loadingDoctors, setLoadingDoctors] = useState(true);
  const navigate = useNavigate();
  const { showToast } = useToast();

  const user = JSON.parse(localStorage.getItem("user") || "{}");
  const upcomingDays = useMemo(() => getUpcomingDays(10), []);

  const todayISO = useMemo(() => {
    const now = new Date();
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
  }, []);

  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoadingDoctors(true);
        const docRes = await api.get("/auth/doctors");
        setDoctors(docRes.data);
        setFilteredDoctors(docRes.data);

        const ratingsRes = await api.get("/reviews/ratings");
        setRatings(ratingsRes.data);
      } catch (err) {
        console.error("Failed to load doctors:", err);
      } finally {
        setLoadingDoctors(false);
      }
    };
    fetchData();
  }, []);

  // Filter doctors when filter changes
  useEffect(() => {
    if (filterSpec === "") {
      setFilteredDoctors(doctors);
    } else {
      setFilteredDoctors(doctors.filter((d) => d.specialization === filterSpec));
    }
    setSelectedDoctor(null);
    setForm((prev) => ({ ...prev, doctor: "" }));
  }, [filterSpec, doctors]);

  const handleDoctorSelect = (e) => {
    const doctorId = e.target.value;
    if (errors.doctor) setErrors((prev) => ({ ...prev, doctor: "" }));
    if (errorMsg) setErrorMsg("");

    if (!doctorId) {
      setSelectedDoctor(null);
      setForm((prev) => ({ ...prev, doctor: "" }));
      return;
    }
    setForm((prev) => ({ ...prev, doctor: doctorId }));
    setSelectedDoctor(doctors.find((d) => d._id === doctorId));
  };

  const handleDateSelect = (isoDate) => {
    setForm((prev) => ({
      ...prev,
      date: isoDate,
      // Reset selected time if it's now in the past on today
      time: isSlotPassed(prev.time, isoDate) ? "" : prev.time
    }));
    if (errors.date) setErrors((prev) => ({ ...prev, date: "" }));
    if (errorMsg) setErrorMsg("");
  };

  const handleTimeSelect = (timeSlot) => {
    setForm((prev) => ({ ...prev, time: timeSlot }));
    setShowCustomTimeInput(false);
    if (errors.time) setErrors((prev) => ({ ...prev, time: "" }));
    if (errorMsg) setErrorMsg("");
  };

  const handleCustomTimeApply = (e) => {
    const val = e.target.value;
    setCustomTime(val);
    if (!val) return;

    // Convert 24h format (HH:MM) to 12h format (hh:mm AM/PM)
    const [h, m] = val.split(":").map(Number);
    const period = h >= 12 ? "PM" : "AM";
    const hours12 = h % 12 === 0 ? 12 : h % 12;
    const formatted12 = `${String(hours12).padStart(2, "0")}:${String(m).padStart(2, "0")} ${period}`;

    setForm((prev) => ({ ...prev, time: formatted12 }));
    if (errors.time) setErrors((prev) => ({ ...prev, time: "" }));
    if (errorMsg) setErrorMsg("");
  };

  const validate = () => {
    const errs = {};
    if (!form.doctor) errs.doctor = "Please select a doctor";
    if (!form.date) errs.date = "Please select an appointment date";
    if (!form.time) errs.time = "Please choose a time slot";
    if (!form.reason || !form.reason.trim()) errs.reason = "Please enter reason for visit";
    return errs;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg("");

    const errs = validate();
    if (Object.keys(errs).length > 0) {
      setErrors(errs);
      setErrorMsg("Please fill in all required appointment details.");
      return;
    }

    try {
      setSubmitting(true);
      await api.post("/appointments/book", {
        patient: user.id,
        doctor: form.doctor,
        date: form.date,
        time: form.time,
        reason: form.reason.trim(),
      });

      setSuccessMsg("Appointment booked successfully! Redirecting to your dashboard...");
      showToast(
        "Appointment booked successfully! Waiting for doctor confirmation.",
        "success",
        "Appointment Booked"
      );
      setTimeout(() => {
        navigate("/patient-dashboard");
      }, 1200);
    } catch (err) {
      const msg = err.response?.data?.message || err.response?.data?.error || "Failed to book appointment";
      setErrorMsg(msg);
      showToast(msg, "error", "Booking Failed");
    } finally {
      setSubmitting(false);
    }
  };

  const renderStars = (rating) => {
    const fullStars = Math.floor(rating || 0);
    return (
      <span className="inline-flex items-center gap-0.5">
        {[1, 2, 3, 4, 5].map((star) => (
          <Star
            key={star}
            size={14}
            className={star <= fullStars ? "fill-yellow-400 text-yellow-400" : "text-gray-300"}
          />
        ))}
      </span>
    );
  };

  return (
    <div
      className="min-h-screen flex justify-center items-center bg-center bg-cover bg-no-repeat relative py-12 px-4"
      style={{
        backgroundImage: "url('/images/appointment.jpg')",
      }}
    >
      {/* Dark overlay for contrast */}
      <div className="absolute inset-0 bg-slate-900/40 backdrop-blur-[2px]" />

      {/* Doctor Description Popup */}
      <DoctorDescriptionPopup
        isOpen={descriptionPopup.open}
        onClose={() => setDescriptionPopup({ open: false, doctor: null })}
        doctor={descriptionPopup.doctor}
      />

      <div className="relative bg-white/95 backdrop-blur-md p-6 sm:p-10 rounded-3xl shadow-2xl max-w-3xl w-full border border-white/60 my-6 transition-all">
        {/* Navigation shortcut */}
        <div className="mb-4">
          <Link
            to="/patient-dashboard"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-gray-500 hover:text-blue-600 transition"
          >
            <ArrowLeft size={16} /> Back to Dashboard
          </Link>
        </div>

        {/* Header */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-50 text-blue-700 text-xs font-semibold uppercase tracking-wider mb-2 border border-blue-100">
            <Sparkles size={14} /> Easy Online Booking
          </div>
          <h2 className="text-3xl font-extrabold text-gray-900 tracking-tight">
            Book an Appointment
          </h2>
          <p className="text-sm text-gray-600 mt-1">
            Choose your doctor, pick a convenient date & time slot, and confirm your visit
          </p>
        </div>

        {/* Global error alert */}
        {errorMsg && (
          <div className="mb-6 p-4 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs font-medium flex items-center gap-2">
            <AlertCircle size={16} className="text-red-500 flex-shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        {/* Global success banner */}
        {successMsg && (
          <div className="mb-6 p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold flex items-center gap-2">
            <CheckCircle2 size={16} className="text-emerald-600 flex-shrink-0" />
            <span>{successMsg}</span>
          </div>
        )}

        {/* Loading doctors notice */}
        <WaitNotice
          loading={loadingDoctors}
          title="Loading doctor schedules..."
          initialMessage="Fetching available doctors and clinic appointment slots from the server..."
          slowMessage="Connecting to cloud server... The server is waking up from idle, which may take 20–40 seconds. Please wait."
        />

        <form onSubmit={handleSubmit} className="space-y-7" noValidate>
          {/* Doctor Filtering & Selection */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {/* Filter by Specialization */}
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2 flex items-center gap-2">
                <Stethoscope size={18} className="text-blue-600" /> Filter by Specialization
              </label>
              <select
                value={filterSpec}
                onChange={(e) => setFilterSpec(e.target.value)}
                className="w-full border border-gray-300 p-3 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition bg-gray-50/80 hover:bg-white text-gray-800 text-sm"
              >
                <option value="">All Specializations</option>
                {SPECIALIZATIONS.map((spec) => (
                  <option key={spec.value} value={spec.value}>
                    {spec.label}
                  </option>
                ))}
              </select>
            </div>

            {/* Select Doctor Dropdown */}
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2 flex items-center gap-2">
                <User size={18} className="text-blue-600" /> Select Doctor
              </label>
              <select
                value={form.doctor || ""}
                onChange={handleDoctorSelect}
                className={`w-full border p-3 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition text-gray-800 text-sm ${errors.doctor
                  ? "border-red-500 bg-red-50/50 ring-1 ring-red-400"
                  : "border-gray-300 bg-gray-50/80 hover:bg-white"
                  }`}
                disabled={filteredDoctors.length === 0}
              >
                <option value="">-- Choose a Doctor --</option>
                {filteredDoctors.map((d) => (
                  <option key={d._id} value={d._id}>
                    Dr. {d.name} {d.specialization ? `(${formatSpecialization(d.specialization)})` : ""}
                  </option>
                ))}
              </select>
              {errors.doctor && (
                <p className="text-xs text-red-500 mt-1 font-medium">{errors.doctor}</p>
              )}
              {filteredDoctors.length === 0 && filterSpec && (
                <p className="text-xs text-amber-600 mt-1">No doctors found for this specialization</p>
              )}
            </div>
          </div>

          {/* Selected Doctor Card */}
          {selectedDoctor && (
            <div className="bg-gradient-to-r from-blue-50/90 to-indigo-50/90 border border-blue-100 rounded-2xl p-4 sm:p-5 shadow-sm transition-all">
              <div className="flex justify-between items-center gap-4">
                <div className="flex items-center gap-4">
                  <div className="w-14 h-14 rounded-2xl overflow-hidden bg-white border-2 border-white shadow-sm flex-shrink-0 flex items-center justify-center">
                    {selectedDoctor.profilePicture ? (
                      <img
                        src={`${import.meta.env.VITE_API_URL || "https://telemedicine-web.onrender.com"}${selectedDoctor.profilePicture}`}
                        alt={selectedDoctor.name}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <span className="text-3xl">👨‍⚕️</span>
                    )}
                  </div>

                  <div>
                    <h3 className="text-lg font-bold text-gray-900">Dr. {selectedDoctor.name}</h3>
                    <p className="text-blue-600 text-xs sm:text-sm font-semibold">
                      {formatSpecialization(selectedDoctor.specialization)}
                    </p>
                    <div className="flex items-center gap-2 mt-1">
                      {ratings[selectedDoctor._id] ? (
                        <>
                          {renderStars(ratings[selectedDoctor._id].avgRating)}
                          <span className="text-xs text-gray-500 font-medium">
                            ({ratings[selectedDoctor._id].totalReviews} reviews)
                          </span>
                        </>
                      ) : (
                        <span className="text-xs text-gray-400 italic">No reviews yet</span>
                      )}
                    </div>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setDescriptionPopup({ open: true, doctor: selectedDoctor })}
                  className="bg-white p-2.5 rounded-xl text-gray-600 hover:text-blue-600 hover:bg-blue-50 transition shadow-sm border border-gray-200 cursor-pointer flex-shrink-0 flex items-center gap-1.5 text-xs font-semibold"
                  title="View Doctor Profile"
                >
                  <Info size={16} className="text-blue-600" />
                  <span className="hidden sm:inline">Profile</span>
                </button>
              </div>
            </div>
          )}

          {/* ============================================================== */}
          {/* MODERN DATE SELECTION                                         */}
          {/* ============================================================== */}
          <div className="border border-gray-200 rounded-2xl p-5 bg-white shadow-sm">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-3">
              <label className="text-sm font-bold text-gray-800 flex items-center gap-2">
                <CalendarDays size={18} className="text-blue-600" />
                <span>Select Appointment Date</span>
              </label>

              {form.date && (
                <span className="text-xs font-medium text-blue-700 bg-blue-50 border border-blue-200 px-3 py-1 rounded-full self-start sm:self-auto">
                  {formatFriendlyDate(form.date)}
                </span>
              )}
            </div>

            {/* Quick 10-day strip cards */}
            <div className="flex gap-2 overflow-x-auto pb-2 pt-1 scroll-smooth">
              {upcomingDays.map((d) => {
                const isSelected = form.date === d.iso;
                return (
                  <button
                    key={d.iso}
                    type="button"
                    onClick={() => handleDateSelect(d.iso)}
                    className={`flex-shrink-0 w-20 py-3 px-2 rounded-2xl flex flex-col items-center justify-center transition-all cursor-pointer select-none text-center ${isSelected
                      ? "bg-gradient-to-b from-blue-600 to-indigo-600 text-white shadow-md shadow-blue-500/30 scale-105 ring-2 ring-blue-500 ring-offset-2"
                      : "bg-gray-50/80 hover:bg-blue-50/50 border border-gray-200 text-gray-700 hover:border-blue-300"
                      }`}
                  >
                    <span
                      className={`text-[11px] font-bold uppercase tracking-wider mb-1 ${isSelected ? "text-blue-100" : d.isToday ? "text-blue-600" : "text-gray-500"
                        }`}
                    >
                      {d.dayLabel}
                    </span>
                    <span
                      className={`text-xl font-extrabold leading-tight ${isSelected ? "text-white" : "text-gray-900"
                        }`}
                    >
                      {d.dateNumber}
                    </span>
                    <span
                      className={`text-[11px] font-medium mt-0.5 ${isSelected ? "text-blue-100" : "text-gray-500"
                        }`}
                    >
                      {d.monthName}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Custom Date Input for picking future dates beyond the strip */}
            <div className="mt-3 pt-3 border-t border-gray-100 flex items-center justify-between text-xs text-gray-500">
              <span className="flex items-center gap-1.5 font-medium">
                <Calendar size={14} className="text-gray-400" />
                Or pick any other date:
              </span>
              <input
                type="date"
                min={todayISO}
                value={form.date || ""}
                onChange={(e) => handleDateSelect(e.target.value)}
                className="border border-gray-300 rounded-lg px-2.5 py-1 text-xs text-gray-700 bg-gray-50 hover:bg-white focus:ring-1 focus:ring-blue-500 outline-none cursor-pointer"
              />
            </div>

            {errors.date && (
              <p className="text-xs text-red-500 mt-2 font-medium flex items-center gap-1">
                <AlertCircle size={14} /> {errors.date}
              </p>
            )}
          </div>

          {/* ============================================================== */}
          {/* MODERN TIME SELECTION                                         */}
          {/* ============================================================== */}
          <div className="border border-gray-200 rounded-2xl p-5 bg-white shadow-sm">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-3">
              <label className="text-sm font-bold text-gray-800 flex items-center gap-2">
                <Clock size={18} className="text-blue-600" />
                <span>Select Time Slot</span>
              </label>

              {form.time && (
                <span className="inline-flex items-center gap-1 text-xs font-bold text-blue-700 bg-blue-50 border border-blue-200 px-3 py-1 rounded-full self-start sm:self-auto">
                  <Check size={13} className="stroke-[3]" /> Selected: {form.time}
                </span>
              )}
            </div>

            {/* Period filter buttons */}
            <div className="flex flex-wrap items-center gap-2 mb-4">
              <button
                type="button"
                onClick={() => setActiveTimePeriod("all")}
                className={`text-xs font-semibold px-3 py-1.5 rounded-xl transition cursor-pointer ${activeTimePeriod === "all"
                  ? "bg-blue-600 text-white shadow-sm"
                  : "bg-gray-100 text-gray-600 hover:bg-gray-200"
                  }`}
              >
                All Slots
              </button>

              <button
                type="button"
                onClick={() => setActiveTimePeriod("morning")}
                className={`text-xs font-semibold px-3 py-1.5 rounded-xl transition cursor-pointer flex items-center gap-1.5 ${activeTimePeriod === "morning"
                  ? "bg-amber-500 text-white shadow-sm"
                  : "bg-gray-100 text-gray-600 hover:bg-gray-200"
                  }`}
              >
                <Sunrise size={14} /> Morning
              </button>

              <button
                type="button"
                onClick={() => setActiveTimePeriod("afternoon")}
                className={`text-xs font-semibold px-3 py-1.5 rounded-xl transition cursor-pointer flex items-center gap-1.5 ${activeTimePeriod === "afternoon"
                  ? "bg-orange-500 text-white shadow-sm"
                  : "bg-gray-100 text-gray-600 hover:bg-gray-200"
                  }`}
              >
                <Sun size={14} /> Afternoon
              </button>

              <button
                type="button"
                onClick={() => setActiveTimePeriod("evening")}
                className={`text-xs font-semibold px-3 py-1.5 rounded-xl transition cursor-pointer flex items-center gap-1.5 ${activeTimePeriod === "evening"
                  ? "bg-indigo-600 text-white shadow-sm"
                  : "bg-gray-100 text-gray-600 hover:bg-gray-200"
                  }`}
              >
                <Moon size={14} /> Evening
              </button>
            </div>

            {/* Slot Badges Grid */}
            <div className="space-y-4">
              {/* Morning Slots */}
              {(activeTimePeriod === "all" || activeTimePeriod === "morning") && (
                <div>
                  <div className="flex items-center gap-2 text-xs font-semibold text-gray-500 mb-2">
                    <Sunrise size={14} className="text-amber-500" /> Morning (9:00 AM - 12:00 PM)
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-2">
                    {TIME_SLOTS.morning.map((slot) => {
                      const isSelected = form.time === slot;
                      const passed = isSlotPassed(slot, form.date);
                      return (
                        <button
                          key={slot}
                          type="button"
                          disabled={passed}
                          onClick={() => handleTimeSelect(slot)}
                          className={`py-2 px-2 rounded-xl text-xs font-semibold transition-all flex items-center justify-center gap-1 cursor-pointer ${passed
                            ? "bg-gray-100 text-gray-400 border border-gray-200 line-through cursor-not-allowed opacity-50"
                            : isSelected
                              ? "bg-blue-600 text-white shadow-md shadow-blue-500/25 ring-2 ring-blue-500 ring-offset-1 font-bold"
                              : "bg-gray-50/80 hover:bg-blue-50/60 border border-gray-200 text-gray-700 hover:border-blue-400"
                            }`}
                        >
                          {isSelected && <Check size={12} className="stroke-[3]" />}
                          <span>{slot}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Afternoon Slots */}
              {(activeTimePeriod === "all" || activeTimePeriod === "afternoon") && (
                <div>
                  <div className="flex items-center gap-2 text-xs font-semibold text-gray-500 mb-2">
                    <Sun size={14} className="text-orange-500" /> Afternoon (12:30 PM - 4:30 PM)
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-2">
                    {TIME_SLOTS.afternoon.map((slot) => {
                      const isSelected = form.time === slot;
                      const passed = isSlotPassed(slot, form.date);
                      return (
                        <button
                          key={slot}
                          type="button"
                          disabled={passed}
                          onClick={() => handleTimeSelect(slot)}
                          className={`py-2 px-2 rounded-xl text-xs font-semibold transition-all flex items-center justify-center gap-1 cursor-pointer ${passed
                            ? "bg-gray-100 text-gray-400 border border-gray-200 line-through cursor-not-allowed opacity-50"
                            : isSelected
                              ? "bg-blue-600 text-white shadow-md shadow-blue-500/25 ring-2 ring-blue-500 ring-offset-1 font-bold"
                              : "bg-gray-50/80 hover:bg-blue-50/60 border border-gray-200 text-gray-700 hover:border-blue-400"
                            }`}
                        >
                          {isSelected && <Check size={12} className="stroke-[3]" />}
                          <span>{slot}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Evening Slots */}
              {(activeTimePeriod === "all" || activeTimePeriod === "evening") && (
                <div>
                  <div className="flex items-center gap-2 text-xs font-semibold text-gray-500 mb-2">
                    <Moon size={14} className="text-indigo-500" /> Evening (5:00 PM - 8:00 PM)
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-2">
                    {TIME_SLOTS.evening.map((slot) => {
                      const isSelected = form.time === slot;
                      const passed = isSlotPassed(slot, form.date);
                      return (
                        <button
                          key={slot}
                          type="button"
                          disabled={passed}
                          onClick={() => handleTimeSelect(slot)}
                          className={`py-2 px-2 rounded-xl text-xs font-semibold transition-all flex items-center justify-center gap-1 cursor-pointer ${passed
                            ? "bg-gray-100 text-gray-400 border border-gray-200 line-through cursor-not-allowed opacity-50"
                            : isSelected
                              ? "bg-blue-600 text-white shadow-md shadow-blue-500/25 ring-2 ring-blue-500 ring-offset-1 font-bold"
                              : "bg-gray-50/80 hover:bg-blue-50/60 border border-gray-200 text-gray-700 hover:border-blue-400"
                            }`}
                        >
                          {isSelected && <Check size={12} className="stroke-[3]" />}
                          <span>{slot}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>

            {/* Custom time picker toggle */}
            <div className="mt-4 pt-3 border-t border-gray-100 flex flex-wrap items-center justify-between gap-2 text-xs text-gray-500">
              <button
                type="button"
                onClick={() => setShowCustomTimeInput(!showCustomTimeInput)}
                className="text-blue-600 hover:text-blue-700 font-semibold cursor-pointer underline flex items-center gap-1"
              >
                <Clock size={13} />
                {showCustomTimeInput ? "Hide custom time input" : "Prefer a custom time?"}
              </button>

              {showCustomTimeInput && (
                <div className="flex items-center gap-2">
                  <span className="text-gray-600">Pick exact time:</span>
                  <input
                    type="time"
                    value={customTime}
                    onChange={handleCustomTimeApply}
                    className="border border-gray-300 rounded-lg px-2.5 py-1 text-xs text-gray-700 bg-gray-50 hover:bg-white focus:ring-1 focus:ring-blue-500 outline-none cursor-pointer"
                  />
                </div>
              )}
            </div>

            {errors.time && (
              <p className="text-xs text-red-500 mt-2 font-medium flex items-center gap-1">
                <AlertCircle size={14} /> {errors.time}
              </p>
            )}
          </div>

          {/* Reason for Appointment */}
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-2">
              Reason for Appointment
            </label>
            <textarea
              name="reason"
              required
              placeholder="Briefly describe your symptoms, health concerns, or reason for visit..."
              value={form.reason || ""}
              onChange={(e) => {
                setForm({ ...form, reason: e.target.value });
                if (errors.reason) setErrors((prev) => ({ ...prev, reason: "" }));
                if (errorMsg) setErrorMsg("");
              }}
              className={`w-full border p-3.5 rounded-xl h-24 focus:ring-2 focus:ring-blue-500 outline-none resize-none text-sm transition ${errors.reason
                ? "border-red-500 bg-red-50/50 ring-1 ring-red-400"
                : "border-gray-300 bg-gray-50/80 hover:bg-white"
                }`}
            />
            {errors.reason && (
              <p className="text-xs text-red-500 mt-1 font-medium">{errors.reason}</p>
            )}
          </div>

          {/* Live Booking Preview Summary Card */}
          {selectedDoctor && form.date && form.time && (
            <div className="bg-gradient-to-r from-blue-50 to-indigo-50 border border-blue-100 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-sm animate-fade-in">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-blue-600 text-white flex items-center justify-center flex-shrink-0 shadow-sm">
                  <Sparkles size={18} />
                </div>
                <div>
                  <p className="text-[11px] font-bold text-blue-600 uppercase tracking-wider">
                    Appointment Summary
                  </p>
                  <p className="text-sm font-bold text-gray-900">
                    Dr. {selectedDoctor.name} • {formatFriendlyDate(form.date)}
                  </p>
                </div>
              </div>
              <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-blue-600 text-white text-xs font-bold shadow-sm self-start sm:self-auto">
                <Clock size={13} />
                <span>{form.time}</span>
              </div>
            </div>
          )}

          {/* Submitting notice */}
          <WaitNotice
            loading={submitting}
            title="Securing your appointment..."
            initialMessage="Booking your slot with the doctor and notifying the clinic..."
            slowMessage="Connecting to cloud server... The server is recording your appointment. Please do not refresh."
          />

          {/* Submit Button */}
          <button
            type="submit"
            disabled={submitting}
            className="w-full bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white py-4 rounded-2xl font-bold text-base shadow-lg shadow-blue-500/25 hover:shadow-xl hover:shadow-blue-500/35 hover:-translate-y-0.5 active:translate-y-0 transition-all disabled:opacity-60 disabled:cursor-not-allowed disabled:transform-none cursor-pointer flex items-center justify-center gap-2"
          >
            {submitting ? (
              <>
                <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                <span>Confirming Appointment...</span>
              </>
            ) : (
              <>
                <span>Confirm Appointment</span>
                <ChevronRight size={18} />
              </>
            )}
          </button>
        </form>
      </div>
    </div>
  );
}

export default BookAppointment;
