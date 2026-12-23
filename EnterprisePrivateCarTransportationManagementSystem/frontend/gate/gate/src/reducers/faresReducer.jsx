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

export const loadFares = createAsyncThunk(
    "fares/loadFares",
    async (_, { rejectWithValue }) => {
        try {
            const directions = ["MANDALAY_TO_PYIN_OO_LWIN", "PYIN_OO_LWIN_TO_MANDALAY"];
            const results = await Promise.all(directions.map((direction) => axiosClient.get(`/fares/direction/${direction}`)));
            return results.flatMap((result) => normalizeList(result.data));
        } catch (error) {
            return rejectWithValue(apiError(error));
        }
    }
);

const slice = createLoadSlice("fares", loadFares, "fares");
export const clearFaresError = slice.clearError;
export default slice.reducer;
