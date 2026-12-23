import { normalizeList } from "../utils/normalizeList";
import { createAsyncThunk } from "@reduxjs/toolkit";
import axiosClient from "../api/axiosClient";
import { createLoadSlice } from "./createLoadSlice";

const apiError = (error) =>
    error.response?.data?.message ||
    error.response?.data?.error ||
    error.response?.data?.msg ||
    error.message ||
    "Something went wrong";

export const loadBookings = createAsyncThunk(
    "bookings/loadBookings",
    async (_, { rejectWithValue }) => {
        try {
            const statuses = ["PENDING", "CONFIRMED", "CANCELLED", "COMPLETED"];
            const results = await Promise.all(statuses.map((status) => axiosClient.get(`/bookings/status/${status}`)));
            const unique = new Map();
            results.flatMap((result) => normalizeList(result.data)).forEach((booking) => unique.set(booking.bookingId, booking));
            return [...unique.values()].sort((a, b) => (b.bookingId || 0) - (a.bookingId || 0));
        } catch (error) {
            return rejectWithValue(apiError(error));
        }
    }
);

const slice = createLoadSlice("bookings", loadBookings, "bookings");
export const clearBookingsError = slice.clearError;
export default slice.reducer;
