import axios from "axios";

const axiosClient = axios.create({
    baseURL: "http://localhost:8080/api",
    // headers: {
    //     "Content-Type": "application/json",
    // },
    timeout: 15000,
});

// Attach JWT token to requests
axiosClient.interceptors.request.use(
    (config) => {

        const token =
            localStorage.getItem("accessToken") ||
            sessionStorage.getItem("accessToken");

        if (token) {
            config.headers.Authorization = `Bearer ${token}`;
        }

        return config;
    },
    (error) => {
        return Promise.reject(error);
    }
);

// Handle response errors
axiosClient.interceptors.response.use(
    (response) => response,

    (error) => {

        if (error.response?.status === 401) {

            // Clear authentication information
            localStorage.removeItem("accessToken");
            localStorage.removeItem("refreshToken");
            localStorage.removeItem("userId");
            localStorage.removeItem("role");

            sessionStorage.removeItem("accessToken");
            sessionStorage.removeItem("refreshToken");
            sessionStorage.removeItem("userId");
            sessionStorage.removeItem("role");
        }

        return Promise.reject(error);
    }
);

export default axiosClient;