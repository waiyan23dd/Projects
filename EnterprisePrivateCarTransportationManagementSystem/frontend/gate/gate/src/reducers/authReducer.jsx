import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import axiosClient from "../api/axiosClient";

export const loginGate = createAsyncThunk(
    "auth/loginGate",
    async (credentials, { rejectWithValue }) => {
        try {
            const { data } = await axiosClient.post("/auth/login", credentials);
            if (data.role !== "GATE") {
                return rejectWithValue("No permission. Gate staff account required.");
            }
            return data;
        } catch (error) {
            return rejectWithValue(
                error.response?.data?.msg ||
                error.response?.data?.message ||
                "Login failed. Check your email and password."
            );
        }
    }
);

const readSavedAuth = () => {
    try {
        const user = JSON.parse(
            localStorage.getItem("gateUser") || "null"
        );

        const token = localStorage.getItem("gateAccessToken");

        if (token && user && user.role === "GATE") {
            return { user, token };
        }
    } catch (error) {
        console.warn("Invalid saved Gate Staff session.", error);
    }

    localStorage.removeItem("gateUser");
    localStorage.removeItem("gateAccessToken");

    return { user: null, token: null };
};

const savedAuth = readSavedAuth();
const authSlice = createSlice({
    name: "auth",
    initialState: {
        user: savedAuth.user,
        token: savedAuth.token,
        loading: false,
        error: null
    },
    reducers: {
        logout(state) {
            state.user = null;
            state.token = null;
            localStorage.removeItem("gateUser");
            localStorage.removeItem("gateAccessToken");
        },
        clearAuthError(state) { state.error = null; }
    },
    extraReducers(builder) {
        builder
            .addCase(loginGate.pending, (state) => { state.loading = true; state.error = null; })
            .addCase(loginGate.fulfilled, (state, action) => {
                state.loading = false;
                state.user = action.payload;
                state.token = action.payload.token;
                localStorage.setItem("gateUser", JSON.stringify(action.payload));
                localStorage.setItem("gateAccessToken", action.payload.token);
            })
            .addCase(loginGate.rejected, (state, action) => {
                state.loading = false;
                state.error = action.payload || "Something went wrong";
            });
    }
});

export const { logout, clearAuthError } = authSlice.actions;
export default authSlice.reducer;
