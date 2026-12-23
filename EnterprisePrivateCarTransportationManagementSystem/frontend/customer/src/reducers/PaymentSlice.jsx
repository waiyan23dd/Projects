import { createSlice, createAsyncThunk } from "@reduxjs/toolkit";
import paymentAPI from "../api/paymentAPI";

export const createPayment = createAsyncThunk(
    "payment/createPayment",
    async (formData, { rejectWithValue }) => {
        try {
            return await paymentAPI.submitPayment(formData);
        } catch (error) {
            return rejectWithValue(
                error.response?.data?.message ||
                error.response?.data?.error ||
                "Failed to submit payment."
            );
        }
    }
);
export const fetchMyPayments = createAsyncThunk(
    "payment/fetchMyPayments",
    async (_, { rejectWithValue }) => {
        try {
            return await paymentAPI.getMyPayments();
        } catch (error) {
            return rejectWithValue(
                error.response?.data?.message ||
                error.response?.data?.error ||
                "Failed to fetch payment history."
            );
        }
    }
);
export const fetchPaymentsByBookingId = createAsyncThunk(
    "payment/fetchPaymentsByBookingId",
    async (bookingId, { rejectWithValue }) => {
        try {
            return await paymentAPI.getPaymentsByBookingId(bookingId);
        } catch (error) {
            return rejectWithValue(
                error.response?.data?.message ||
                error.response?.data?.error ||
                "Failed to fetch payments."
            );
        }
    }
);

const initialState = {
    payment: null,
    payments: [],
    loading: false,
    error: null,
};

const paymentSlice = createSlice({
    name: "payment",
    initialState,
    reducers: {
        clearPayment: (state) => {
            state.payment = null;
        },

        clearPayments: (state) => {
            state.payments = [];
        },

        clearPaymentError: (state) => {
            state.error = null;
        },

        clearPaymentState: (state) => {
            state.payment = null;
            state.payments = [];
            state.loading = false;
            state.error = null;
        },
    },

    extraReducers: (builder) => {
        builder

            // CREATE PAYMENT
            .addCase(createPayment.pending, (state) => {
                state.loading = true;
                state.error = null;
            })

            .addCase(createPayment.fulfilled, (state, action) => {
                state.loading = false;
                state.payment = action.payload;
            })

            .addCase(createPayment.rejected, (state, action) => {
                state.loading = false;
                state.error = action.payload;
            })

            // FETCH PAYMENTS BY BOOKING ID
            .addCase(fetchPaymentsByBookingId.pending, (state) => {
                state.loading = true;
                state.error = null;
            })

            .addCase(fetchPaymentsByBookingId.fulfilled, (state, action) => {
                state.loading = false;
                state.payments = action.payload;
            })

            .addCase(fetchPaymentsByBookingId.rejected, (state, action) => {
                state.loading = false;
                state.error = action.payload;
            })
            .addCase(fetchMyPayments.pending, (state) => {
                state.loading = true;
                state.error = null;
            })
            .addCase(fetchMyPayments.fulfilled, (state, action) => {
                state.loading = false;
                state.payments = action.payload;
            })
            .addCase(fetchMyPayments.rejected, (state, action) => {
                state.loading = false;
                state.error = action.payload;
            });
                },
            });

export const {
    clearPayment,
    clearPayments,
    clearPaymentError,
    clearPaymentState,
} = paymentSlice.actions;

export default paymentSlice.reducer;