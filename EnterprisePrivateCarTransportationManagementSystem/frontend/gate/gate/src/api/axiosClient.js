import axios from "axios";

const axiosClient = axios.create({
    baseURL: import.meta.env.VITE_API_BASE_URL || "http://localhost:8080/api",
    timeout: 20000
});

axiosClient.interceptors.request.use((config) => {
    const token = localStorage.getItem("gateAccessToken");

    if (token) {
        config.headers.Authorization = `Bearer ${token}`;
    }

    return config;
});

axiosClient.interceptors.response.use(
    (response) => response,
    (error) => {
        if (error.response?.status === 401) {
            const currentPath = window.location.pathname;

            if (currentPath !== "/login") {
                localStorage.removeItem("gateAccessToken");
                localStorage.removeItem("gateUser");

                window.location.replace("/login");
            }
        }

        return Promise.reject(error);
    }
);

export default axiosClient;