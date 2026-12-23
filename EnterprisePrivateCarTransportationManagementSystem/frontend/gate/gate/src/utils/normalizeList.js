/** Convert common Spring Page / wrapped API responses into a safe array. */
export function normalizeList(response) {
  if (Array.isArray(response)) return response;
  if (!response || typeof response !== "object") return [];

  const candidates = [
    response.content,
    response.data,
    response.result,
    response.records,
    response.items,
    response.bookings,
    response.payments,
    response.vehicles,
    response.users,
    response.drivers,
    response.trips,
    response.queues,
    response.customers,
    response.fares,
    response.notifications
  ];

  for (const candidate of candidates) {
    if (Array.isArray(candidate)) return candidate;
    if (candidate && typeof candidate === "object") {
      const nested = normalizeList(candidate);
      if (nested.length) return nested;
    }
  }

  return [];
}
