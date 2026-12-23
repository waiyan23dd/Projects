export const selectCurrentFare = (state) =>
    state.fare.currentFare;

export const selectFares = (state) =>
    state.fare.fares;

export const selectCalculatedFare = (state) =>
    state.fare.calculatedFare;

export const selectFareLoading = (state) =>
    state.fare.loading;

export const selectFareError = (state) =>
    state.fare.error;