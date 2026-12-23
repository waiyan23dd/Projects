import { normalizeList } from "../utils/normalizeList";
import { createAsyncThunk } from "@reduxjs/toolkit";
import axiosClient from "../api/axiosClient";
import { createLoadSlice } from "./createLoadSlice";

// ==========================================
// LOCAL DATE
// ==========================================

const getLocalDate = () => {
    const date = new Date();

    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");

    return `${year}-${month}-${day}`;
};

// ==========================================
// API ERROR
// ==========================================

const apiError = (error) =>
    error.response?.data?.message ||
    error.response?.data?.error ||
    error.response?.data?.msg ||
    error.message ||
    "Something went wrong";

// ==========================================
// LOAD DAILY QUEUES
// ==========================================

export const loadQueues = createAsyncThunk(
    "vehicleQueue/loadQueues",

    async (date, { rejectWithValue }) => {

        try {

            const { data } = await axiosClient.get(
                "/vehicle-queues/daily",
                {
                    params: {
                        queueDate: date || getLocalDate()
                    }
                }
            );

            return normalizeList(data);

        } catch (error) {

            return rejectWithValue(apiError(error));

        }
    }
);

// ==========================================
// REDUX SLICE
// ==========================================

const slice = createLoadSlice(
    "vehicleQueue",
    loadQueues,
    "queues"
);

export const clearVehicleQueueError = slice.clearError;

export default slice.reducer;