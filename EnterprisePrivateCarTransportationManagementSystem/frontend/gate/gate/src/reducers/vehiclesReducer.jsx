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

export const loadVehicles = createAsyncThunk(
    "vehicles/loadVehicles",
    async (_, { rejectWithValue }) => {
        try {
            const { data } = await axiosClient.get("/vehicles/all");
            return normalizeList(data);
        } catch (error) {
            return rejectWithValue(apiError(error));
        }
    }
);

const slice = createLoadSlice("vehicles", loadVehicles, "vehicles");
export const clearVehiclesError = slice.clearError;
export default slice.reducer;
