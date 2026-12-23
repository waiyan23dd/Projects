export const selectBookings = (state) => state.booking.bookings;

export const selectSelectedBooking = (state) =>
    state.booking.selectedBooking;

export const selectCreatedBooking = (state) =>
    state.booking.createdBooking;

export const selectBookingLoading = (state) =>
    state.booking.loading;

export const selectBookingError = (state) =>
    state.booking.error;