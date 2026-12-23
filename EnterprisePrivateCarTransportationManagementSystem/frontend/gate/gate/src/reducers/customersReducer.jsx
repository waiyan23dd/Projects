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

export const loadCustomers = createAsyncThunk(
    "customers/loadCustomers",
    async (_, { rejectWithValue }) => {
        try {
            const { data } = await axiosClient.get("/users/role/CUSTOMER");
            return normalizeList(data);
        } catch (error) {
            return rejectWithValue(apiError(error));
        }
    }
);

const slice = createLoadSlice("customers", loadCustomers, "customers");
export const clearCustomersError = slice.clearError;
export default slice.reducer;
