const DEFAULT_CLINIC_SLOTS = [
  "09:00 AM", "09:30 AM", "10:00 AM", "10:30 AM", "11:00 AM", "11:30 AM",
  "12:30 PM", "01:00 PM", "01:30 PM", "02:00 PM", "02:30 PM", "03:00 PM", "03:30 PM", "04:00 PM", "04:30 PM",
  "05:00 PM", "05:30 PM", "06:00 PM", "06:30 PM", "07:00 PM", "07:30 PM", "08:00 PM"
];

const WEEKDAY_NAMES = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

// Normalize "09:00 AM", "9:00 am", or "09:00" to canonical "hh:mm AM/PM"
const normalizeTimeSlot = (timeStr = "") => {
  const trimmed = String(timeStr).trim().toUpperCase();
  if (!trimmed) return "";

  const amPmMatch = trimmed.match(/^(\d{1,2}):(\d{2})\s*(AM|PM)$/);
  if (amPmMatch) {
    const hours = String(Number(amPmMatch[1])).padStart(2, "0");
    return `${hours}:${amPmMatch[2]} ${amPmMatch[3]}`;
  }

  const h24Match = trimmed.match(/^(\d{1,2}):(\d{2})$/);
  if (h24Match) {
    const h = Number(h24Match[1]);
    const period = h >= 12 ? "PM" : "AM";
    const hours12 = h % 12 === 0 ? 12 : h % 12;
    return `${String(hours12).padStart(2, "0")}:${h24Match[2]} ${period}`;
  }

  return trimmed;
};

// Parse YYYY-MM-DD without UTC timezone drift
const getWeekdayFromISO = (isoDate = "") => {
  const parts = String(isoDate).split("-").map(Number);
  if (parts.length !== 3 || parts.some((n) => Number.isNaN(n))) return null;
  const [y, m, d] = parts;
  return new Date(y, m - 1, d).getDay();
};

const getEffectiveSchedule = (doctor) => {
  const raw = doctor?.schedule || {};
  const workingDays = Array.isArray(raw.workingDays)
    ? raw.workingDays
    : [0, 1, 2, 3, 4, 5, 6];
  const availableSlots = Array.isArray(raw.availableSlots)
    ? raw.availableSlots.map(normalizeTimeSlot)
    : DEFAULT_CLINIC_SLOTS;
  const blockedDates = Array.isArray(raw.blockedDates) ? raw.blockedDates : [];
  const acceptingBookings = raw.acceptingBookings !== false;

  return {
    workingDays,
    availableSlots,
    blockedDates,
    acceptingBookings,
    hasCustomSlots: Array.isArray(raw.availableSlots)
  };
};

const checkDateAvailability = (doctor, dateStr) => {
  const schedule = getEffectiveSchedule(doctor);

  if (!schedule.acceptingBookings) {
    return {
      available: false,
      reason: "This doctor is currently not accepting new appointments.",
      schedule
    };
  }

  if (schedule.blockedDates.includes(dateStr)) {
    return {
      available: false,
      reason: "Doctor is unavailable (marked as day off) on this date.",
      schedule
    };
  }

  const weekday = getWeekdayFromISO(dateStr);
  if (weekday !== null && !schedule.workingDays.includes(weekday)) {
    return {
      available: false,
      reason: `Doctor does not hold consultations on ${WEEKDAY_NAMES[weekday]}s.`,
      schedule
    };
  }

  return { available: true, reason: "", schedule };
};

module.exports = {
  DEFAULT_CLINIC_SLOTS,
  normalizeTimeSlot,
  getWeekdayFromISO,
  getEffectiveSchedule,
  checkDateAvailability
};
