import axiosClient from "./axioClient";

const PAYMENT_URL = "/payments";

const submitPayment = async (formData) => {
    const response = await axiosClient.post(
        PAYMENT_URL,
        formData
    );

    return response.data;
};

const getPaymentsByBookingId = async (bookingId) => {
    const response = await axiosClient.get(
        `${PAYMENT_URL}/booking/${bookingId}`
    );

    return response.data;
};
const getMyPayments = async () => {
    const response = await axiosClient.get(
        `${PAYMENT_URL}/my-payments`
    );

    return response.data;
};

const paymentAPI = {
    submitPayment,
    getPaymentsByBookingId,
    getMyPayments,
};

export default paymentAPI;