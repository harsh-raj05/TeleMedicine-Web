import { Sunrise, Sun, Moon } from "lucide-react";

export const TIME_SLOTS = {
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

export const ALL_CLINIC_SLOTS = [
  ...TIME_SLOTS.morning,
  ...TIME_SLOTS.afternoon,
  ...TIME_SLOTS.evening
];

export const TIME_PERIOD_SECTIONS = [
  {
    key: "morning",
    label: "Morning (9:00 AM – 11:30 AM)",
    shortLabel: "Morning",
    Icon: Sunrise,
    iconColor: "text-[#C98A2C]",
    slots: TIME_SLOTS.morning,
  },
  {
    key: "afternoon",
    label: "Afternoon (12:30 PM – 4:30 PM)",
    shortLabel: "Afternoon",
    Icon: Sun,
    iconColor: "text-[#C46345]",
    slots: TIME_SLOTS.afternoon,
  },
  {
    key: "evening",
    label: "Evening (5:00 PM – 8:00 PM)",
    shortLabel: "Evening",
    Icon: Moon,
    iconColor: "text-[#2C4A3E]",
    slots: TIME_SLOTS.evening,
  },
];

export const WEEKDAYS = [
  { value: 1, short: "Mon", full: "Monday" },
  { value: 2, short: "Tue", full: "Tuesday" },
  { value: 3, short: "Wed", full: "Wednesday" },
  { value: 4, short: "Thu", full: "Thursday" },
  { value: 5, short: "Fri", full: "Friday" },
  { value: 6, short: "Sat", full: "Saturday" },
  { value: 0, short: "Sun", full: "Sunday" },
];

export const normalizeTimeSlot = (timeStr = "") => {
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

export const getWeekdayFromISO = (isoDate = "") => {
  const parts = String(isoDate).split("-").map(Number);
  if (parts.length !== 3 || parts.some((n) => Number.isNaN(n))) return null;
  const [y, m, d] = parts;
  return new Date(y, m - 1, d).getDay();
};
