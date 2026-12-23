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

export const loadDrivers = createAsyncThunk(
    "drivers/loadDrivers",
    async (_, { rejectWithValue }) => {
        try {
            const response = await axiosClient.get("/drivers/all");

            console.log("DRIVER API RESPONSE:", response.data);

            if (Array.isArray(response.data)) {
                response.data.forEach((driver) => {
                    console.log("Driver ID:", driver.driverId);
                    console.log("Vehicle:", driver.vehicle);
                    console.log(
                        "Vehicle Number:",
                        driver.vehicle?.vehicleNumber
                    );
                });
            }

            return normalizeList(response.data);
        } catch (error) {
            return rejectWithValue(apiError(error));
        }
    }
);

const slice = createLoadSlice("drivers", loadDrivers, "drivers");

export const clearDriversError = slice.clearError;

export default slice.reducer;

export const selectDriversState = (state) =>
    state.gate.drivers;

export const selectDrivers = (state) =>
    state.gate.drivers.drivers;