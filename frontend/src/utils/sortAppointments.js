/**
 * Sorts appointments with the latest on top and oldest at the bottom.
 * Uses `createdAt` first, falling back to `date` and MongoDB `_id`.
 */
export function sortAppointmentsLatestFirst(list = []) {
  return [...list].sort((a, b) => {
    const createdA = a?.createdAt ? new Date(a.createdAt).getTime() : 0;
    const createdB = b?.createdAt ? new Date(b.createdAt).getTime() : 0;

    if (createdA !== createdB) {
      return createdB - createdA;
    }

    const dateA = a?.date || "";
    const dateB = b?.date || "";
    if (dateA !== dateB) {
      return dateB.localeCompare(dateA);
    }

    return String(b?._id || "").localeCompare(String(a?._id || ""));
  });
}
