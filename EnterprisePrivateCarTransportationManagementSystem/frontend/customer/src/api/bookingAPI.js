import axiosClient from "./axioClient";

const createBooking = async (bookingData) => {
    const response = await axiosClient.post(
        "/bookings/create",
        bookingData
    );

    return response.data;
};

const getMyBookings = async () => {
    const response = await axiosClient.get("/bookings/my");
    return response.data;
};

const getBookingById = async (bookingId) => {
    const response = await axiosClient.get(
        `/bookings/${bookingId}`
    );

    return response.data;
};

const cancelBooking = async (bookingId) => {
    const response = await axiosClient.put(
        `/bookings/${bookingId}/cancel`
    );

    return response.data;
};

const bookingApi = {
    createBooking,
    getMyBookings,
    getBookingById,
    cancelBooking,
};

export default bookingApi;