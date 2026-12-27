export const CONSULTATION_STATUS_META = {
  scheduled: {
    label: "Scheduled",
    pill: "bg-[#F6F3EC] text-[#5A625C] border-[#DDD6C8]",
    dot: "bg-[#8D958E]",
  },
  waiting: {
    label: "Waiting",
    pill: "bg-[#FBF3E2] text-[#8F5A12] border-[#EAD3A8]",
    dot: "bg-[#C98A2C]",
  },
  in_progress: {
    label: "In Progress",
    pill: "bg-[#E6F2EA] text-[#175938] border-[#BBDAC6]",
    dot: "bg-[#1E6B45]",
  },
  completed: {
    label: "Completed",
    pill: "bg-[#EFEAE0] text-[#3C423D] border-[#D4CCC0]",
    dot: "bg-[#5A625C]",
  },
};

/**
 * Updates consultation status fields on the matching appointment in state.
 */
export function applyConsultationStatusUpdate(appointments, payload) {
  if (!payload?.appointmentId) return appointments;
  return appointments.map((apt) =>
    String(apt._id) === String(payload.appointmentId)
      ? {
          ...apt,
          consultationStatus: payload.consultationStatus || apt.consultationStatus,
          ...(payload.consultationStartedAt
            ? { consultationStartedAt: payload.consultationStartedAt }
            : {}),
          ...(payload.consultationEndedAt
            ? { consultationEndedAt: payload.consultationEndedAt }
            : {}),
        }
      : apt
  );
}
