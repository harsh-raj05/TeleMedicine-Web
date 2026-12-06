import { useEffect, useState } from "react";
import {
  X,
  Calendar,
  Clock,
  Check,
  Loader2,
  AlertCircle,
  CalendarOff,
  Plus,
  Trash2,
  Save
} from "lucide-react";
import api from "../services/api";
import WaitNotice from "./WaitNotice";
import { useToast } from "../context/ToastContext";
import {
  ALL_CLINIC_SLOTS,
  TIME_PERIOD_SECTIONS,
  WEEKDAYS,
  normalizeTimeSlot
} from "../utils/clinicSchedule";

function ManageScheduleModal({ isOpen, onClose, user, onScheduleUpdate }) {
  const [acceptingBookings, setAcceptingBookings] = useState(true);
  const [workingDays, setWorkingDays] = useState([0, 1, 2, 3, 4, 5, 6]);
  const [availableSlots, setAvailableSlots] = useState(ALL_CLINIC_SLOTS);
  const [blockedDates, setBlockedDates] = useState([]);
  const [newBlockedDate, setNewBlockedDate] = useState("");
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const { showToast } = useToast();

  const todayISO = (() => {
    const now = new Date();
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
  })();

  const hydrateFromUser = (u) => {
    const s = u?.schedule;
    if (!s) return;
    setAcceptingBookings(s.acceptingBookings !== false);
    setWorkingDays(Array.isArray(s.workingDays) ? s.workingDays : [0, 1, 2, 3, 4, 5, 6]);
    setAvailableSlots(
      Array.isArray(s.availableSlots)
        ? s.availableSlots.map(normalizeTimeSlot)
        : ALL_CLINIC_SLOTS
    );
    setBlockedDates(Array.isArray(s.blockedDates) ? s.blockedDates : []);
  };

  useEffect(() => {
    if (!isOpen) return;
    setErrorMsg("");
    hydrateFromUser(user);

    const fetchLatestProfile = async () => {
      try {
        setLoading(true);
        const res = await api.get("/profile");
        if (res.data?.user) {
          hydrateFromUser(res.data.user);
        }
      } catch (err) {
        console.error("Error loading schedule:", err);
      } finally {
        setLoading(false);
      }
    };
    fetchLatestProfile();
  }, [isOpen]);

  if (!isOpen) return null;

  const toggleDay = (dayVal) => {
    setWorkingDays((prev) =>
      prev.includes(dayVal) ? prev.filter((d) => d !== dayVal) : [...prev, dayVal]
    );
  };

  const toggleSlot = (slot) => {
    const norm = normalizeTimeSlot(slot);
    setAvailableSlots((prev) =>
      prev.includes(norm) ? prev.filter((s) => s !== norm) : [...prev, norm]
    );
  };

  const togglePeriodSlots = (periodSlots) => {
    const allSelected = periodSlots.every((s) => availableSlots.includes(s));
    if (allSelected) {
      setAvailableSlots((prev) => prev.filter((s) => !periodSlots.includes(s)));
    } else {
      setAvailableSlots((prev) => [...new Set([...prev, ...periodSlots])]);
    }
  };

  const handleAddBlockedDate = () => {
    if (!newBlockedDate) return;
    if (!blockedDates.includes(newBlockedDate)) {
      setBlockedDates((prev) => [...prev, newBlockedDate].sort());
    }
    setNewBlockedDate("");
  };

  const handleRemoveBlockedDate = (dateStr) => {
    setBlockedDates((prev) => prev.filter((d) => d !== dateStr));
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setErrorMsg("");

    if (acceptingBookings && workingDays.length === 0) {
      setErrorMsg("Please select at least one working day, or pause new bookings.");
      return;
    }

    if (acceptingBookings && availableSlots.length === 0) {
      setErrorMsg("Please select at least one consultation time slot, or pause new bookings.");
      return;
    }

    try {
      setSaving(true);
      const res = await api.put("/profile/schedule", {
        acceptingBookings,
        workingDays,
        availableSlots,
        blockedDates,
      });

      const updatedUser = res.data.user;
      localStorage.setItem("user", JSON.stringify(updatedUser));
      if (onScheduleUpdate) {
        onScheduleUpdate(updatedUser);
      }

      showToast(
        "Your consultation days and time slots have been updated.",
        "success",
        "Schedule Saved"
      );
      onClose();
    } catch (err) {
      const msg = err.response?.data?.message || "Failed to update consultation schedule";
      setErrorMsg(msg);
      showToast(msg, "error", "Schedule Update Failed");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-[#12372A]/45 backdrop-blur-xs flex justify-center items-center z-50 p-4">
      <div className="bg-[#FCFBF8] border border-[#DDD6C8] rounded-3xl w-full max-w-2xl max-h-[90vh] flex flex-col overflow-hidden shadow-2xl animate-fade-up">
        {/* Header */}
        <div className="bg-[#12372A] text-[#FAF8F4] px-6 py-5 flex justify-between items-center">
          <div>
            <span className="font-mono text-[10px] uppercase tracking-[0.2em] text-[#E9B8A6]">
              Clinic Availability
            </span>
            <h2 className="font-serif text-2xl font-medium flex items-center gap-2 mt-0.5">
              <Calendar size={20} className="text-[#E9B8A6]" />
              Manage Consultation Schedule
            </h2>
          </div>
          <button
            onClick={onClose}
            className="p-2 hover:bg-[#FAF8F4]/15 rounded-xl transition cursor-pointer"
            aria-label="Close schedule modal"
          >
            <X size={20} />
          </button>
        </div>

        {/* Form Content */}
        <form onSubmit={handleSave} className="flex-1 overflow-y-auto p-6 space-y-6 bg-[#F6F3EC]">
          {loading && (
            <div className="flex items-center gap-2 text-xs font-medium text-[#12372A] bg-[#EEF3EF] border border-[#C6D8CB] px-3.5 py-2.5 rounded-xl">
              <Loader2 size={14} className="animate-spin" />
              <span>Syncing your latest schedule...</span>
            </div>
          )}

          {errorMsg && (
            <div className="p-3.5 rounded-xl bg-[#FDF2F0] border border-[#EBC6BE] text-[#9E3320] text-xs font-medium flex items-center gap-2">
              <AlertCircle size={15} className="text-[#C44536] flex-shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          {/* Accepting New Bookings Switch */}
          <div className="bg-[#FCFBF8] border border-[#E2DCD0] rounded-2xl p-4 flex items-center justify-between gap-4">
            <div>
              <h3 className="font-serif text-base font-semibold text-[#171A18]">
                Accepting New Appointments
              </h3>
              <p className="text-xs text-[#5A625C] mt-0.5">
                Turn off to temporarily pause incoming patient bookings without changing your hours.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setAcceptingBookings((prev) => !prev)}
              className={`w-13 h-7 rounded-full transition-colors p-1 cursor-pointer flex-shrink-0 ${
                acceptingBookings ? "bg-[#1E6B45]" : "bg-[#C7C1B5]"
              }`}
              aria-pressed={acceptingBookings}
            >
              <div
                className={`w-5 h-5 rounded-full bg-white shadow-sm transition-transform ${
                  acceptingBookings ? "translate-x-6" : "translate-x-0"
                }`}
              />
            </button>
          </div>

          {/* Working Days */}
          <div className="bg-[#FCFBF8] border border-[#E2DCD0] rounded-2xl p-5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="font-serif text-base font-semibold text-[#171A18]">
                Weekly Working Days
              </h3>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setWorkingDays([1, 2, 3, 4, 5])}
                  className="text-[11px] font-semibold px-2.5 py-1 rounded-lg bg-[#EFEAE0] hover:bg-[#E4DDD0] text-[#171A18] cursor-pointer transition"
                >
                  Weekdays
                </button>
                <button
                  type="button"
                  onClick={() => setWorkingDays([0, 1, 2, 3, 4, 5, 6])}
                  className="text-[11px] font-semibold px-2.5 py-1 rounded-lg bg-[#EFEAE0] hover:bg-[#E4DDD0] text-[#171A18] cursor-pointer transition"
                >
                  All 7 Days
                </button>
              </div>
            </div>

            <div className="grid grid-cols-4 sm:grid-cols-7 gap-2">
              {WEEKDAYS.map((day) => {
                const active = workingDays.includes(day.value);
                return (
                  <button
                    key={day.value}
                    type="button"
                    onClick={() => toggleDay(day.value)}
                    className={`py-2.5 rounded-xl font-mono text-xs font-semibold transition border cursor-pointer flex flex-col items-center justify-center gap-0.5 ${
                      active
                        ? "bg-[#12372A] text-[#FAF8F4] border-[#12372A] shadow-xs"
                        : "bg-[#F6F3EC] text-[#6D756F] border-[#DDD6C8] hover:border-[#12372A]/40"
                    }`}
                  >
                    <span>{day.short}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Available Time Slots */}
          <div className="bg-[#FCFBF8] border border-[#E2DCD0] rounded-2xl p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="font-serif text-base font-semibold text-[#171A18] flex items-center gap-2">
                  <Clock size={16} className="text-[#C46345]" />
                  <span>Available Time Slots</span>
                </h3>
                <p className="text-xs text-[#5A625C] mt-0.5">
                  Selected {availableSlots.length} of {ALL_CLINIC_SLOTS.length} clinic slots
                </p>
              </div>

              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setAvailableSlots(ALL_CLINIC_SLOTS)}
                  className="text-[11px] font-semibold px-2.5 py-1 rounded-lg bg-[#EFEAE0] hover:bg-[#E4DDD0] text-[#171A18] cursor-pointer transition"
                >
                  Select All
                </button>
                <button
                  type="button"
                  onClick={() => setAvailableSlots([])}
                  className="text-[11px] font-semibold px-2.5 py-1 rounded-lg bg-[#FDF2F0] hover:bg-[#F9E3DF] text-[#9E3320] cursor-pointer transition"
                >
                  Clear All
                </button>
              </div>
            </div>

            {TIME_PERIOD_SECTIONS.map((section) => {
              const PeriodIcon = section.Icon;
              const allSelected = section.slots.every((s) => availableSlots.includes(s));

              return (
                <div key={section.key} className="space-y-2 pt-2 border-t border-[#EFEAE0] first:border-t-0 first:pt-0">
                  <div className="flex items-center justify-between">
                    <span className="flex items-center gap-1.5 text-xs font-semibold text-[#5A625C]">
                      <PeriodIcon size={14} className={section.iconColor} />
                      {section.label}
                    </span>
                    <button
                      type="button"
                      onClick={() => togglePeriodSlots(section.slots)}
                      className="text-[11px] font-semibold text-[#12372A] hover:text-[#C46345] cursor-pointer underline underline-offset-2"
                    >
                      {allSelected ? `Uncheck ${section.shortLabel}` : `Select ${section.shortLabel}`}
                    </button>
                  </div>

                  <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
                    {section.slots.map((slot) => {
                      const active = availableSlots.includes(slot);
                      return (
                        <button
                          key={slot}
                          type="button"
                          onClick={() => toggleSlot(slot)}
                          className={`py-2 px-1.5 rounded-xl font-mono text-[11px] font-semibold transition border cursor-pointer flex items-center justify-center gap-1 ${
                            active
                              ? "bg-[#12372A] text-[#FAF8F4] border-[#12372A]"
                              : "bg-[#F6F3EC] text-[#6D756F] border-[#DDD6C8] hover:border-[#12372A]/40"
                          }`}
                        >
                          {active && <Check size={11} className="stroke-[3]" />}
                          <span>{slot}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Blocked Dates / Leave Days */}
          <div className="bg-[#FCFBF8] border border-[#E2DCD0] rounded-2xl p-5 space-y-3">
            <h3 className="font-serif text-base font-semibold text-[#171A18] flex items-center gap-2">
              <CalendarOff size={16} className="text-[#C46345]" />
              <span>Blocked Dates / Days Off</span>
            </h3>
            <p className="text-xs text-[#5A625C]">
              Mark specific dates when you are unavailable (holidays, conferences, or leave).
            </p>

            <div className="flex flex-wrap gap-2 items-center">
              <input
                type="date"
                min={todayISO}
                value={newBlockedDate}
                onChange={(e) => setNewBlockedDate(e.target.value)}
                className="border border-[#DDD6C8] rounded-xl px-3 py-2 text-xs text-[#171A18] bg-[#F6F3EC] focus:border-[#12372A] outline-none cursor-pointer"
              />
              <button
                type="button"
                disabled={!newBlockedDate}
                onClick={handleAddBlockedDate}
                className="px-3.5 py-2 rounded-xl bg-[#EFEAE0] hover:bg-[#E4DDD0] border border-[#DDD6C8] text-[#171A18] text-xs font-semibold flex items-center gap-1.5 cursor-pointer disabled:opacity-50 transition"
              >
                <Plus size={14} />
                <span>Add Day Off</span>
              </button>
            </div>

            {blockedDates.length > 0 && (
              <div className="flex flex-wrap gap-2 pt-2">
                {blockedDates.map((d) => (
                  <span
                    key={d}
                    className="inline-flex items-center gap-2 font-mono text-xs bg-[#FDF2F0] text-[#9E3320] border border-[#EBC6BE] px-3 py-1.5 rounded-xl"
                  >
                    <span>{d}</span>
                    <button
                      type="button"
                      onClick={() => handleRemoveBlockedDate(d)}
                      className="hover:text-[#7A2315] cursor-pointer"
                      aria-label={`Remove ${d}`}
                    >
                      <Trash2 size={13} />
                    </button>
                  </span>
                ))}
              </div>
            )}
          </div>

          <WaitNotice
            loading={saving}
            title="Saving your schedule..."
            initialMessage="Updating your working days and time slots..."
            slowMessage="Connecting to cloud server... Saving schedule changes. Please wait."
          />
        </form>

        {/* Footer Actions */}
        <div className="px-6 py-4 border-t border-[#E2DCD0] bg-[#FCFBF8] flex justify-end gap-3">
          <button
            type="button"
            disabled={saving}
            onClick={onClose}
            className="px-5 py-2.5 rounded-xl bg-[#EFEAE0] hover:bg-[#E4DDD0] text-[#171A18] border border-[#DDD6C8] text-xs font-semibold cursor-pointer disabled:opacity-50 transition"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={saving}
            onClick={handleSave}
            className="px-5 py-2.5 rounded-xl bg-[#12372A] hover:bg-[#0B241B] disabled:bg-[#5E7A6F] text-[#FAF8F4] text-xs font-semibold flex items-center gap-2 cursor-pointer shadow-sm transition"
          >
            {saving ? (
              <>
                <Loader2 size={15} className="animate-spin" />
                <span>Saving...</span>
              </>
            ) : (
              <>
                <Save size={15} />
                <span>Save Schedule</span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}

export default ManageScheduleModal;
