import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import fareApi from "../api/fareApi";

export const fetchCurrentFare = createAsyncThunk(
    "fare/fetchCurrentFare",
    async ({ direction, travelDate }, { rejectWithValue }) => {
        try {
            return await fareApi.getCurrentFare(direction, travelDate);
        } catch (error) {
            return rejectWithValue(
                error.response?.data?.message ||
                "Failed to retrieve current fare."
            );
        }
    }
);

export const fetchFaresByDirection = createAsyncThunk(
    "fare/fetchFaresByDirection",
    async (direction, { rejectWithValue }) => {
        try {
            return await fareApi.getFaresByDirection(direction);
        } catch (error) {
            return rejectWithValue(
                error.response?.data?.message ||
                "Failed to retrieve fares."
            );  
        }
    }
);

export const calculateFare = createAsyncThunk(
    "fare/calculateFare",
    async (
        { direction, travelDate, passengerCount, fareType },
        { rejectWithValue }
    ) => {
        try {
            const response = await fareApi.calculateFare({
                direction,
                travelDate,
                passengerCount,
                fareType,
            });

            return response;

        } catch (error) {
            console.error(
                "FARE CALCULATION ERROR:",
                error.response?.data || error
            );

            return rejectWithValue(
                error.response?.data?.message ||
                "Failed to calculate fare."
            );
        }
    }
);

const fareSlice = createSlice({
    name: "fare",

    initialState: {
        currentFare: null,
        fares: [],
        calculatedFare: null,
        loading: false,
        error: null,
    },

    reducers: {
        clearCurrentFare: (state) => {
            state.currentFare = null;
        },

        clearCalculatedFare: (state) => {
            state.calculatedFare = null;
        },

        clearFareError: (state) => {
            state.error = null;
        },
    },

    extraReducers: (builder) => {
        builder
            // Current fare
            .addCase(fetchCurrentFare.pending, (state) => {
                state.loading = true;
                state.error = null;
            })
            .addCase(fetchCurrentFare.fulfilled, (state, action) => {
                state.loading = false;
                state.currentFare = action.payload;
            })
            .addCase(fetchCurrentFare.rejected, (state, action) => {
                state.loading = false;
                state.currentFare = null;
                state.error = action.payload;
            })

            // Fares by direction
            .addCase(fetchFaresByDirection.pending, (state) => {
                state.loading = true;
                state.error = null;
            })
            .addCase(fetchFaresByDirection.fulfilled, (state, action) => {
                state.loading = false;
                state.fares = action.payload;
            })
            .addCase(fetchFaresByDirection.rejected, (state, action) => {
                state.loading = false;
                state.error = action.payload;
            })

            // Calculate fare
            .addCase(calculateFare.pending, (state) => {
                state.loading = true;
                state.error = null;
                state.calculatedFare = null;
            })
            .addCase(calculateFare.fulfilled, (state, action) => {
                state.loading = false;
                state.calculatedFare = action.payload;
            })
            .addCase(calculateFare.rejected, (state, action) => {
                state.loading = false;
                state.calculatedFare = null;
                state.error = action.payload;
            });
    },
});

export const {
    clearCurrentFare,
    clearCalculatedFare,
    clearFareError,
} = fareSlice.actions;

export default fareSlice.reducer;