import axiosClient from "./axioClient";

const getCurrentFare = async (direction, travelDate) => {

    const response = await axiosClient.get("/fares/current", {
        params: {
            direction,
            travelDate,
        },
    });

    return response.data;
};

const getFaresByDirection = async (direction) => {

    const response = await axiosClient.get(
        `/fares/direction/${direction}`
    );

    return response.data;
};

const calculateFare = async (params) => {
    const queryParams = new URLSearchParams();

    queryParams.append("direction", params.direction);
    queryParams.append("travelDate", params.travelDate);
    queryParams.append("passengerCount", params.passengerCount);
    queryParams.append("fareType", params.fareType);

    console.log("FINAL FARE QUERY:", queryParams.toString());

    const response = await axiosClient.get(
        `/fares/calculate?${queryParams.toString()}`
    );

    return response.data;
};

const fareApi = {
    getCurrentFare,
    getFaresByDirection,
    calculateFare,
};

export default fareApi;