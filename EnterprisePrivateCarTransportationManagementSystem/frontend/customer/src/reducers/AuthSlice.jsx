import { createSlice, createAsyncThunk } from "@reduxjs/toolkit";
import axiosClient from "../api/axioClient";

// ==============================
// REGISTER CUSTOMER
// ==============================

export const registerUser = createAsyncThunk(
    "auth/register",
    async (userData, { rejectWithValue }) => {
        try {
            const response = await axiosClient.post(
                "/auth/register",
                userData
            );

            return response.data;

        } catch (error) {
            return rejectWithValue(
                error.response?.data?.msg ||
                error.response?.data?.message ||
                "Registration failed"
            );
        }
    }
);

// ==============================
// VERIFY OTP
// ==============================

export const verifyOtp = createAsyncThunk(
    "auth/verifyOtp",
    async (otpData, { rejectWithValue }) => {
        try {
            const response = await axiosClient.post(
                "/otp/verify",
                otpData
            );

            return response.data;

        } catch (error) {
            return rejectWithValue(
                error.response?.data?.msg ||
                error.response?.data?.message ||
                "OTP verification failed"
            );
        }
    }
);

// ==============================
// RESEND OTP
// ==============================

export const resendOtp = createAsyncThunk(
    "auth/resendOtp",
    async (email, { rejectWithValue }) => {
        try {
            const response = await axiosClient.post(
                "/otp/resend",
                { email }
            );

            return response.data;

        } catch (error) {
            return rejectWithValue(
                error.response?.data?.msg ||
                error.response?.data?.message ||
                "Failed to resend OTP"
            );
        }
    }
);

// ==============================
// LOGIN
// CUSTOMER / DRIVER / GATE
// ==============================

export const loginUser = createAsyncThunk(
    "auth/login",
    async (loginData, { rejectWithValue }) => {
        try {
            const response = await axiosClient.post(
                "/auth/login",
                loginData
            );

            const result = response.data;

            if (result.token) {
                localStorage.setItem("accessToken", result.token);
                localStorage.setItem("userId", result.userId);
                localStorage.setItem("role", result.role);
            }

            return result;

        } catch (error) {
            return rejectWithValue(
                error.response?.data ||
                "Login failed"
            );
        }
    }
);

// ==============================
// LOGOUT
// ==============================

export const logoutUser = createAsyncThunk(
    "auth/logout",
    async () => {
        localStorage.removeItem("accessToken");
        localStorage.removeItem("refreshToken");
        localStorage.removeItem("userId");
        localStorage.removeItem("role");
    }
);

// ==============================
// AUTH SLICE
// ==============================

const AuthSlice = createSlice({

    name: "auth",

    initialState: {
        user: null,
        accessToken: localStorage.getItem("accessToken") || null,
        loading: false,
        error: null,
        message: null,
        isAuthenticated: !!localStorage.getItem("accessToken"),
    },

    reducers: {

        clearAuthError: (state) => {
            state.error = null;
        },

        clearAuthMessage: (state) => {
            state.message = null;
        },

    },

    extraReducers: (builder) => {

        builder

            // ==============================
            // REGISTER
            // ==============================

            .addCase(registerUser.pending, (state) => {
                state.loading = true;
                state.error = null;
                state.message = null;
            })

            .addCase(registerUser.fulfilled, (state, action) => {
                state.loading = false;
                state.message =
                    action.payload.msg ||
                    action.payload.message ||
                    "Registration successful";
            })

            .addCase(registerUser.rejected, (state, action) => {
                state.loading = false;
                state.error = action.payload;
            })

            // ==============================
            // VERIFY OTP
            // ==============================

            .addCase(verifyOtp.pending, (state) => {
                state.loading = true;
                state.error = null;
            })

            .addCase(verifyOtp.fulfilled, (state, action) => {
                state.loading = false;
                state.message =
                    action.payload.msg ||
                    action.payload.message ||
                    "Email verified successfully";
            })

            .addCase(verifyOtp.rejected, (state, action) => {
                state.loading = false;
                state.error = action.payload;
            })

            // ==============================
            // RESEND OTP
            // ==============================

            .addCase(resendOtp.pending, (state) => {
                state.loading = true;
                state.error = null;
            })

            .addCase(resendOtp.fulfilled, (state, action) => {
                state.loading = false;
                state.message =
                    action.payload.msg ||
                    action.payload.message ||
                    "OTP sent successfully";
            })

            .addCase(resendOtp.rejected, (state, action) => {
                state.loading = false;
                state.error = action.payload;
            })

            // ==============================
            // LOGIN
            // ==============================

            .addCase(loginUser.pending, (state) => {
                state.loading = true;
                state.error = null;
            })

            .addCase(loginUser.fulfilled, (state, action) => {
                state.loading = false;

                state.user = {
                    userId: action.payload.userId,
                    role: action.payload.role,
                };

                state.accessToken = action.payload.token;
                state.isAuthenticated = !!action.payload.token;

                state.message =
                    action.payload.msg || "Login successful";
            })

            .addCase(loginUser.rejected, (state, action) => {
                state.loading = false;
                state.error = action.payload;
            })

            // ==============================
            // LOGOUT
            // ==============================

            .addCase(logoutUser.fulfilled, (state) => {
                state.user = null;
                state.accessToken = null;
                state.isAuthenticated = false;
                state.message = null;
                state.error = null;
            });

    },

});

export const {
    clearAuthError,
    clearAuthMessage
} = AuthSlice.actions;

export default AuthSlice.reducer;