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
  ChevronRight,
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  Activity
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
            size={13}
            className={star <= fullStars ? "fill-[#C46345] text-[#C46345]" : "text-[#D4CCC0]"}
          />
        ))}
      </span>
    );
  };

  return (
    <div className="min-h-screen bg-[#F6F3EC] text-[#171A18]">
      {/* Doctor Description Popup */}
      <DoctorDescriptionPopup
        isOpen={descriptionPopup.open}
        onClose={() => setDescriptionPopup({ open: false, doctor: null })}
        doctor={descriptionPopup.doctor}
      />

      {/* Top Navigation Bar */}
      <header className="sticky top-0 z-30 bg-[#FCFBF8]/90 backdrop-blur-md border-b border-[#E2DCD0]">
        <div className="max-w-6xl mx-auto px-4 sm:px-8 py-3.5 flex items-center justify-between">
          <Link
            to="/patient-dashboard"
            className="inline-flex items-center gap-2 text-xs font-semibold text-[#5A625C] hover:text-[#12372A] transition"
          >
            <ArrowLeft size={16} />
            <span>Back to Dashboard</span>
          </Link>

          <div className="flex items-center gap-2">
            <Activity size={16} className="text-[#12372A]" />
            <span className="font-serif text-base font-semibold text-[#171A18]">
              Schedule Consultation
            </span>
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 sm:px-8 py-8 lg:py-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* LEFT 4-COL: Editorial Context & Live Summary Sticky Sidebar */}
          <aside className="lg:col-span-4 lg:sticky lg:top-24 space-y-5">
            <div className="relative rounded-3xl overflow-hidden bg-[#12372A] text-[#FAF8F4] p-7 shadow-md">
              <div
                className="absolute inset-0 bg-cover bg-center opacity-30"
                style={{ backgroundImage: "url('/images/appointment.jpg')" }}
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#12372A] via-[#12372A]/85 to-[#12372A]/70" />

              <div className="relative z-10 space-y-4">
                <span className="font-mono text-[10px] uppercase tracking-[0.2em] text-[#E9B8A6]">
                  Virtual Consultation
                </span>
                <h1 className="font-serif text-3xl font-medium leading-tight">
                  Book your <em className="italic font-normal text-[#E9B8A6]">dedicated</em> slot.
                </h1>
                <p className="text-xs sm:text-sm text-[#D0DCD4] leading-relaxed">
                  Filter by medical specialty, inspect physician credentials and feedback, and lock in an instant date & time slot.
                </p>
              </div>
            </div>

            {/* Live Selection Summary Sheet */}
            <div
              className={`bg-[#FCFBF8] border border-[#E2DCD0] rounded-3xl p-6 shadow-sm space-y-4 ${
                selectedDoctor || form.date || form.time ? "block" : "hidden lg:block"
              }`}
            >
              <div className="flex items-center justify-between border-b border-[#EFEAE0] pb-3">
                <span className="font-mono text-[11px] uppercase tracking-[0.18em] text-[#6D756F] font-semibold">
                  Visit Summary
                </span>
                <span className="w-2 h-2 rounded-full bg-[#1E6B45]" />
              </div>

              <div className="space-y-3 text-sm">
                <div>
                  <span className="font-mono text-[10px] uppercase tracking-wider text-[#7A837C] block">
                    Physician
                  </span>
                  <p className="font-serif text-base font-semibold text-[#171A18] mt-0.5">
                    {selectedDoctor ? `Dr. ${selectedDoctor.name}` : "Not selected yet"}
                  </p>
                  {selectedDoctor?.specialization && (
                    <p className="text-xs text-[#C46345] font-medium">
                      {formatSpecialization(selectedDoctor.specialization)}
                    </p>
                  )}
                </div>

                <div className="pt-2 border-t border-[#EFEAE0]">
                  <span className="font-mono text-[10px] uppercase tracking-wider text-[#7A837C] block">
                    Date
                  </span>
                  <p className="font-medium text-[#171A18] mt-0.5">
                    {form.date ? formatFriendlyDate(form.date) : "Choose a day"}
                  </p>
                </div>

                <div className="pt-2 border-t border-[#EFEAE0]">
                  <span className="font-mono text-[10px] uppercase tracking-wider text-[#7A837C] block">
                    Time Slot
                  </span>
                  <p className="font-mono text-sm font-semibold text-[#12372A] mt-0.5">
                    {form.time || "Choose a slot"}
                  </p>
                </div>
              </div>
            </div>
          </aside>

          {/* RIGHT 8-COL: Interactive Booking Form */}
          <section className="lg:col-span-8 bg-[#FCFBF8] border border-[#E2DCD0] rounded-3xl p-6 sm:p-8 shadow-sm animate-fade-up">
            {errorMsg && (
              <div className="mb-6 p-4 rounded-xl bg-[#FDF2F0] border border-[#EBC6BE] text-[#9E3320] text-xs font-medium flex items-center gap-2">
                <AlertCircle size={16} className="text-[#C44536] flex-shrink-0" />
                <span>{errorMsg}</span>
              </div>
            )}

            {successMsg && (
              <div className="mb-6 p-4 rounded-xl bg-[#EEF3EF] border border-[#C6D8CB] text-[#12372A] text-xs font-semibold flex items-center gap-2">
                <CheckCircle2 size={16} className="text-[#1E563F] flex-shrink-0" />
                <span>{successMsg}</span>
              </div>
            )}

            <WaitNotice
              loading={loadingDoctors}
              title="Loading doctor schedules..."
              initialMessage="Fetching available doctors and clinic appointment slots from the server..."
              slowMessage="Connecting to cloud server... The server is waking up from idle, which may take 20–40 seconds. Please wait."
            />

            <form onSubmit={handleSubmit} className="space-y-7" noValidate>
              {/* Step 1: Doctor Filtering & Selection */}
              <div>
                <div className="flex items-center gap-2 mb-4 pb-2 border-b border-[#EFEAE0]">
                  <span className="font-mono text-xs text-[#C46345] font-bold">01</span>
                  <h2 className="font-serif text-xl font-semibold text-[#171A18]">
                    Select Specialist
                  </h2>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wider text-[#5A625C] mb-2 flex items-center gap-1.5">
                      <Stethoscope size={15} className="text-[#12372A]" /> Specialization
                    </label>
                    <select
                      value={filterSpec}
                      onChange={(e) => setFilterSpec(e.target.value)}
                      className="w-full border border-[#DDD6C8] p-3 rounded-xl focus:border-[#12372A] focus:ring-2 focus:ring-[#12372A]/10 outline-none transition bg-[#F6F3EC]/60 hover:bg-white text-[#171A18] text-sm"
                    >
                      <option value="">All Specializations</option>
                      {SPECIALIZATIONS.map((spec) => (
                        <option key={spec.value} value={spec.value}>
                          {spec.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wider text-[#5A625C] mb-2 flex items-center gap-1.5">
                      <User size={15} className="text-[#12372A]" /> Doctor
                    </label>
                    <select
                      value={form.doctor || ""}
                      onChange={handleDoctorSelect}
                      className={`w-full border p-3 rounded-xl focus:border-[#12372A] focus:ring-2 focus:ring-[#12372A]/10 outline-none transition text-[#171A18] text-sm ${
                        errors.doctor
                          ? "border-[#C44536] bg-[#FDF2F0] ring-1 ring-[#C44536]/30"
                          : "border-[#DDD6C8] bg-[#F6F3EC]/60 hover:bg-white"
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
                      <p className="text-xs text-[#C44536] mt-1 font-medium">{errors.doctor}</p>
                    )}
                    {filteredDoctors.length === 0 && filterSpec && (
                      <p className="text-xs text-[#8F5A12] mt-1">
                        No doctors found for this specialization
                      </p>
                    )}
                  </div>
                </div>

                {/* Selected Doctor Card */}
                {selectedDoctor && (
                  <div className="mt-4 bg-[#F6F3EC] border border-[#DDD6C8] rounded-2xl p-4 flex justify-between items-center gap-4">
                    <div className="flex items-center gap-3.5">
                      <div className="w-12 h-12 rounded-xl overflow-hidden bg-white border border-[#DDD6C8] flex-shrink-0 flex items-center justify-center">
                        {selectedDoctor.profilePicture ? (
                          <img
                            src={`${import.meta.env.VITE_API_URL || "https://telemedicine-web.onrender.com"}${selectedDoctor.profilePicture}`}
                            alt={selectedDoctor.name}
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <Stethoscope size={20} className="text-[#12372A]" />
                        )}
                      </div>

                      <div>
                        <h3 className="font-serif text-lg font-semibold text-[#171A18]">
                          Dr. {selectedDoctor.name}
                        </h3>
                        <p className="text-[#C46345] text-xs font-semibold">
                          {formatSpecialization(selectedDoctor.specialization)}
                        </p>
                        <div className="flex items-center gap-2 mt-1">
                          {ratings[selectedDoctor._id] ? (
                            <>
                              {renderStars(ratings[selectedDoctor._id].avgRating)}
                              <span className="font-mono text-[11px] text-[#5A625C]">
                                ({ratings[selectedDoctor._id].totalReviews} reviews)
                              </span>
                            </>
                          ) : (
                            <span className="text-xs text-[#7A837C] italic">No reviews yet</span>
                          )}
                        </div>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => setDescriptionPopup({ open: true, doctor: selectedDoctor })}
                      className="bg-[#FCFBF8] px-3 py-2 rounded-xl text-[#171A18] hover:border-[#12372A] transition border border-[#DDD6C8] cursor-pointer flex-shrink-0 flex items-center gap-1.5 text-xs font-semibold"
                    >
                      <Info size={15} className="text-[#12372A]" />
                      <span>View Bio</span>
                    </button>
                  </div>
                )}
              </div>

              {/* Step 2: Date Selection */}
              <div>
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4 pb-2 border-b border-[#EFEAE0]">
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-xs text-[#C46345] font-bold">02</span>
                    <h2 className="font-serif text-xl font-semibold text-[#171A18] flex items-center gap-2">
                      <span>Appointment Date</span>
                    </h2>
                  </div>

                  {form.date && (
                    <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#12372A] bg-[#E6F2EA] border border-[#BBDAC6] px-3 py-1 rounded-full self-start sm:self-auto">
                      <CalendarDays size={13} />
                      {formatFriendlyDate(form.date)}
                    </span>
                  )}
                </div>

                <div className="flex gap-2.5 overflow-x-auto pb-2 pt-1 no-scrollbar scroll-smooth">
                  {upcomingDays.map((d) => {
                    const isSelected = form.date === d.iso;
                    return (
                      <button
                        key={d.iso}
                        type="button"
                        onClick={() => handleDateSelect(d.iso)}
                        className={`flex-shrink-0 w-20 py-3 px-2 rounded-2xl flex flex-col items-center justify-center transition-all cursor-pointer select-none text-center ${
                          isSelected
                            ? "bg-[#12372A] text-[#FAF8F4] shadow-md ring-2 ring-[#12372A] ring-offset-2 ring-offset-[#FCFBF8]"
                            : "bg-[#F6F3EC] hover:bg-[#EFEAE0] border border-[#DDD6C8] text-[#171A18]"
                        }`}
                      >
                        <span
                          className={`font-mono text-[10px] font-bold uppercase tracking-wider mb-1 ${
                            isSelected
                              ? "text-[#E9B8A6]"
                              : d.isToday
                              ? "text-[#C46345]"
                              : "text-[#6D756F]"
                          }`}
                        >
                          {d.dayLabel}
                        </span>
                        <span
                          className={`font-serif text-xl font-semibold leading-tight ${
                            isSelected ? "text-[#FAF8F4]" : "text-[#171A18]"
                          }`}
                        >
                          {d.dateNum}
                        </span>
                        <span
                          className={`text-[11px] mt-0.5 ${
                            isSelected ? "text-[#D0DCD4]" : "text-[#6D756F]"
                          }`}
                        >
                          {d.monthName}
                        </span>
                      </button>
                    );
                  })}
                </div>

                <div className="mt-3 pt-3 border-t border-[#EFEAE0] flex items-center justify-between text-xs text-[#5A625C]">
                  <span className="flex items-center gap-1.5 font-medium">
                    <Calendar size={14} className="text-[#7A837C]" />
                    Or pick another calendar date:
                  </span>
                  <input
                    type="date"
                    min={todayISO}
                    value={form.date || ""}
                    onChange={(e) => handleDateSelect(e.target.value)}
                    className="border border-[#DDD6C8] rounded-lg px-2.5 py-1.5 text-xs text-[#171A18] bg-[#F6F3EC] hover:bg-white focus:border-[#12372A] outline-none cursor-pointer"
                  />
                </div>

                {errors.date && (
                  <p className="text-xs text-[#C44536] mt-2 font-medium flex items-center gap-1">
                    <AlertCircle size={14} /> {errors.date}
                  </p>
                )}
              </div>

              {/* Step 3: Time Slot Selection */}
              <div>
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4 pb-2 border-b border-[#EFEAE0]">
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-xs text-[#C46345] font-bold">03</span>
                    <h2 className="font-serif text-xl font-semibold text-[#171A18]">
                      Preferred Time Slot
                    </h2>
                  </div>

                  {form.time && (
                    <span className="inline-flex items-center gap-1 text-xs font-mono font-bold text-[#12372A] bg-[#E6F2EA] border border-[#BBDAC6] px-3 py-1 rounded-full self-start sm:self-auto">
                      <Check size={13} className="stroke-[3]" /> {form.time}
                    </span>
                  )}
                </div>

                {/* Period Filter Buttons */}
                <div className="flex flex-wrap items-center gap-2 mb-4">
                  <button
                    type="button"
                    onClick={() => setActiveTimePeriod("all")}
                    className={`text-xs font-semibold px-3.5 py-1.5 rounded-full transition cursor-pointer border ${
                      activeTimePeriod === "all"
                        ? "bg-[#12372A] text-[#FAF8F4] border-[#12372A]"
                        : "bg-[#F6F3EC] text-[#5A625C] border-[#DDD6C8] hover:border-[#12372A]/40"
                    }`}
                  >
                    All Slots
                  </button>

                  <button
                    type="button"
                    onClick={() => setActiveTimePeriod("morning")}
                    className={`text-xs font-semibold px-3.5 py-1.5 rounded-full transition cursor-pointer flex items-center gap-1.5 border ${
                      activeTimePeriod === "morning"
                        ? "bg-[#C98A2C] text-white border-[#C98A2C]"
                        : "bg-[#F6F3EC] text-[#5A625C] border-[#DDD6C8] hover:border-[#C98A2C]/50"
                    }`}
                  >
                    <Sunrise size={14} /> Morning
                  </button>

                  <button
                    type="button"
                    onClick={() => setActiveTimePeriod("afternoon")}
                    className={`text-xs font-semibold px-3.5 py-1.5 rounded-full transition cursor-pointer flex items-center gap-1.5 border ${
                      activeTimePeriod === "afternoon"
                        ? "bg-[#C46345] text-white border-[#C46345]"
                        : "bg-[#F6F3EC] text-[#5A625C] border-[#DDD6C8] hover:border-[#C46345]/50"
                    }`}
                  >
                    <Sun size={14} /> Afternoon
                  </button>

                  <button
                    type="button"
                    onClick={() => setActiveTimePeriod("evening")}
                    className={`text-xs font-semibold px-3.5 py-1.5 rounded-full transition cursor-pointer flex items-center gap-1.5 border ${
                      activeTimePeriod === "evening"
                        ? "bg-[#2C4A3E] text-white border-[#2C4A3E]"
                        : "bg-[#F6F3EC] text-[#5A625C] border-[#DDD6C8] hover:border-[#2C4A3E]/50"
                    }`}
                  >
                    <Moon size={14} /> Evening
                  </button>
                </div>

                <div className="space-y-4">
                  {(activeTimePeriod === "all" || activeTimePeriod === "morning") && (
                    <div>
                      <div className="flex items-center gap-2 text-xs font-semibold text-[#6D756F] mb-2">
                        <Sunrise size={14} className="text-[#C98A2C]" /> Morning (9:00 AM – 11:30 AM)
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
                              className={`py-2 px-2 rounded-xl font-mono text-xs font-semibold transition-all flex items-center justify-center gap-1 cursor-pointer ${
                                passed
                                  ? "bg-[#EFEAE0] text-[#9AA19B] border border-[#E2DCD0] line-through cursor-not-allowed opacity-60"
                                  : isSelected
                                  ? "bg-[#12372A] text-[#FAF8F4] shadow-sm ring-2 ring-[#12372A] ring-offset-1"
                                  : "bg-[#F6F3EC] hover:bg-[#EFEAE0] border border-[#DDD6C8] text-[#171A18]"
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

                  {(activeTimePeriod === "all" || activeTimePeriod === "afternoon") && (
                    <div>
                      <div className="flex items-center gap-2 text-xs font-semibold text-[#6D756F] mb-2">
                        <Sun size={14} className="text-[#C46345]" /> Afternoon (12:30 PM – 4:30 PM)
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
                              className={`py-2 px-2 rounded-xl font-mono text-xs font-semibold transition-all flex items-center justify-center gap-1 cursor-pointer ${
                                passed
                                  ? "bg-[#EFEAE0] text-[#9AA19B] border border-[#E2DCD0] line-through cursor-not-allowed opacity-60"
                                  : isSelected
                                  ? "bg-[#12372A] text-[#FAF8F4] shadow-sm ring-2 ring-[#12372A] ring-offset-1"
                                  : "bg-[#F6F3EC] hover:bg-[#EFEAE0] border border-[#DDD6C8] text-[#171A18]"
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

                  {(activeTimePeriod === "all" || activeTimePeriod === "evening") && (
                    <div>
                      <div className="flex items-center gap-2 text-xs font-semibold text-[#6D756F] mb-2">
                        <Moon size={14} className="text-[#2C4A3E]" /> Evening (5:00 PM – 8:00 PM)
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
                              className={`py-2 px-2 rounded-xl font-mono text-xs font-semibold transition-all flex items-center justify-center gap-1 cursor-pointer ${
                                passed
                                  ? "bg-[#EFEAE0] text-[#9AA19B] border border-[#E2DCD0] line-through cursor-not-allowed opacity-60"
                                  : isSelected
                                  ? "bg-[#12372A] text-[#FAF8F4] shadow-sm ring-2 ring-[#12372A] ring-offset-1"
                                  : "bg-[#F6F3EC] hover:bg-[#EFEAE0] border border-[#DDD6C8] text-[#171A18]"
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

                <div className="mt-4 pt-3 border-t border-[#EFEAE0] flex flex-wrap items-center justify-between gap-2 text-xs text-[#5A625C]">
                  <button
                    type="button"
                    onClick={() => setShowCustomTimeInput(!showCustomTimeInput)}
                    className="text-[#12372A] hover:text-[#C46345] font-semibold cursor-pointer underline underline-offset-2 flex items-center gap-1"
                  >
                    <Clock size={13} />
                    {showCustomTimeInput ? "Hide custom time input" : "Prefer a custom time?"}
                  </button>

                  {showCustomTimeInput && (
                    <div className="flex items-center gap-2">
                      <span>Pick exact time:</span>
                      <input
                        type="time"
                        value={customTime}
                        onChange={handleCustomTimeApply}
                        className="border border-[#DDD6C8] rounded-lg px-2.5 py-1 text-xs text-[#171A18] bg-[#F6F3EC] hover:bg-white focus:border-[#12372A] outline-none cursor-pointer"
                      />
                    </div>
                  )}
                </div>

                {errors.time && (
                  <p className="text-xs text-[#C44536] mt-2 font-medium flex items-center gap-1">
                    <AlertCircle size={14} /> {errors.time}
                  </p>
                )}
              </div>

              {/* Step 4: Reason */}
              <div>
                <div className="flex items-center gap-2 mb-3 pb-2 border-b border-[#EFEAE0]">
                  <span className="font-mono text-xs text-[#C46345] font-bold">04</span>
                  <h2 className="font-serif text-xl font-semibold text-[#171A18]">
                    Reason for Visit
                  </h2>
                </div>
                <textarea
                  name="reason"
                  required
                  placeholder="Briefly describe your symptoms, health concerns, or questions for the doctor..."
                  value={form.reason || ""}
                  onChange={(e) => {
                    setForm({ ...form, reason: e.target.value });
                    if (errors.reason) setErrors((prev) => ({ ...prev, reason: "" }));
                    if (errorMsg) setErrorMsg("");
                  }}
                  className={`w-full border p-3.5 rounded-xl h-24 focus:border-[#12372A] focus:ring-2 focus:ring-[#12372A]/10 outline-none resize-none text-sm transition ${
                    errors.reason
                      ? "border-[#C44536] bg-[#FDF2F0] ring-1 ring-[#C44536]/30"
                      : "border-[#DDD6C8] bg-[#F6F3EC]/50 hover:bg-white"
                  }`}
                />
                {errors.reason && (
                  <p className="text-xs text-[#C44536] mt-1 font-medium">{errors.reason}</p>
                )}
              </div>

              <WaitNotice
                loading={submitting}
                title="Securing your appointment..."
                initialMessage="Booking your slot with the doctor and notifying the clinic..."
                slowMessage="Connecting to cloud server... The server is recording your appointment. Please do not refresh."
              />

              <button
                type="submit"
                disabled={submitting || Boolean(successMsg)}
                className="w-full bg-[#12372A] hover:bg-[#0B241B] disabled:bg-[#5E7A6F] text-[#FAF8F4] py-4 rounded-2xl font-semibold text-sm shadow-sm hover:shadow-md transition-all cursor-pointer flex items-center justify-center gap-2"
              >
                {submitting ? (
                  <>
                    <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                    <span>Confirming Appointment...</span>
                  </>
                ) : (
                  <>
                    <span>Confirm Appointment</span>
                    <ChevronRight size={17} />
                  </>
                )}
              </button>
            </form>
          </section>
        </div>
      </main>
    </div>
  );
}

export default BookAppointment;
