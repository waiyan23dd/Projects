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

export const loadPayments = createAsyncThunk(
    "payments/loadPayments",
    async (_, { rejectWithValue }) => {
        try {
            const statuses = ["PENDING", "COMPLETED", "FAILED", "REFUNDED"];
            const results = await Promise.all(statuses.map((status) => axiosClient.get(`/payments/status/${status}`)));
            const unique = new Map();
            results.flatMap((result) => normalizeList(result.data)).forEach((payment) => unique.set(payment.paymentId, payment));
            return [...unique.values()].sort((a, b) => (b.paymentId || 0) - (a.paymentId || 0));
        } catch (error) {
            return rejectWithValue(apiError(error));
        }
    }
);

const slice = createLoadSlice("payments", loadPayments, "payments");
export const clearPaymentsError = slice.clearError;
export default slice.reducer;
