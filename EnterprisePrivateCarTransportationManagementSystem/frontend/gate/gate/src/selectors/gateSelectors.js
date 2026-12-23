const asArray = (value) => (Array.isArray(value) ? value : []);

export const selectGateData = (state) => {
  const gate = state.gate || {};
  const slices = Object.values(gate);

  return {
    bookings: asArray(gate.bookings?.bookings),
    customers: asArray(gate.customers?.customers),
    drivers: asArray(gate.drivers?.drivers),
    vehicles: asArray(gate.vehicles?.vehicles),
    queues: asArray(gate.queues?.queues),
    trips: asArray(gate.trips?.trips),
    payments: asArray(gate.payments?.payments),
    fares: asArray(gate.fares?.fares),
    notifications: asArray(gate.notifications?.notifications),
    loading: slices.some((slice) => Boolean(slice?.loading)),
    error: slices.map((slice) => slice?.error).find(Boolean) || null
  };
};

export const selectDashboardData = (state) => {
  const data = selectGateData(state);
  return {
    bookings: data.bookings,
    drivers: data.drivers,
    vehicles: data.vehicles,
    trips: data.trips,
    payments: data.payments,
    queues: data.queues,
    loading: data.loading,
    error: data.error
  };
};

export const selectReportsData = (state) => {
  const data = selectGateData(state);
  return {
    bookings: data.bookings,
    payments: data.payments,
    trips: data.trips
  };
};
