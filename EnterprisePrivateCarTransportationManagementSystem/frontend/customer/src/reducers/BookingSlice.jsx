import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import bookingApi from "../api/bookingAPI";

export const createBooking = createAsyncThunk(
    "booking/createBooking",
    async (bookingData, { rejectWithValue }) => {
        try {
            return await bookingApi.createBooking(bookingData);
        } catch (error) {
            return rejectWithValue(
                error.response?.data?.message ||
                error.response?.data?.msg ||
                "Failed to create booking."
            );
        }
    }
);

export const fetchMyBookings = createAsyncThunk(
    "booking/fetchMyBookings",
    async (_, { rejectWithValue }) => {
        try {
            return await bookingApi.getMyBookings();
        } catch (error) {
            return rejectWithValue(
                error.response?.data?.message ||
                error.response?.data?.msg ||
                "Failed to retrieve bookings."
            );
        }
    }
);

export const fetchBookingById = createAsyncThunk(
    "booking/fetchBookingById",
    async (bookingId, { rejectWithValue }) => {
        try {
            return await bookingApi.getBookingById(bookingId);
        } catch (error) {
            return rejectWithValue(
                error.response?.data?.message ||
                error.response?.data?.msg ||
                "Failed to retrieve booking."
            );
        }
    }
);

export const cancelBooking = createAsyncThunk(
    "booking/cancelBooking",
    async (bookingId, { rejectWithValue }) => {
        try {
            return await bookingApi.cancelBooking(bookingId);
        } catch (error) {
            return rejectWithValue(
                error.response?.data?.message ||
                error.response?.data?.msg ||
                "Failed to cancel booking."
            );
        }
    }
);

const bookingSlice = createSlice({
    name: "booking",

    initialState: {
        bookings: [],
        selectedBooking: null,
        createdBooking: null,
        loading: false,
        error: null,
    },

    reducers: {
        clearCreatedBooking: (state) => {
            state.createdBooking = null;
        },

        clearSelectedBooking: (state) => {
            state.selectedBooking = null;
        },

        clearBookingError: (state) => {
            state.error = null;
        },
    },

    extraReducers: (builder) => {
        builder
            // Create booking
            .addCase(createBooking.pending, (state) => {
                state.loading = true;
                state.error = null;
            })
            .addCase(createBooking.fulfilled, (state, action) => {
                state.loading = false;
                state.createdBooking = action.payload;
            })
            .addCase(createBooking.rejected, (state, action) => {
                state.loading = false;
                state.error = action.payload;
            })

            // Get my bookings
            .addCase(fetchMyBookings.pending, (state) => {
                state.loading = true;
                state.error = null;
            })
            .addCase(fetchMyBookings.fulfilled, (state, action) => {
                state.loading = false;
                state.bookings = action.payload;
            })
            .addCase(fetchMyBookings.rejected, (state, action) => {
                state.loading = false;
                state.error = action.payload;
            })

            // Get booking by ID
            .addCase(fetchBookingById.pending, (state) => {
                state.loading = true;
                state.error = null;
            })
            .addCase(fetchBookingById.fulfilled, (state, action) => {
                state.loading = false;
                state.selectedBooking = action.payload;
            })
            .addCase(fetchBookingById.rejected, (state, action) => {
                state.loading = false;
                state.error = action.payload;
            })

            // Cancel booking
            .addCase(cancelBooking.pending, (state) => {
                state.loading = true;
                state.error = null;
            })
            .addCase(cancelBooking.fulfilled, (state, action) => {
                state.loading = false;

                const cancelledBooking = action.payload;

                state.selectedBooking = cancelledBooking;

                state.bookings = state.bookings.map((booking) =>
                    booking.bookingId === cancelledBooking.bookingId
                        ? cancelledBooking
                        : booking
                );
            })
            .addCase(cancelBooking.rejected, (state, action) => {
                state.loading = false;
                state.error = action.payload;
            });
    },
});

export const {
    clearCreatedBooking,
    clearSelectedBooking,
    clearBookingError,
} = bookingSlice.actions;

export default bookingSlice.reducer;