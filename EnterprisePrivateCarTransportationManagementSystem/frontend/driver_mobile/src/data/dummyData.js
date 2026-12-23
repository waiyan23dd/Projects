export const driverData = {
    driverId: 1,
    fullName: "Aung Aung",
    email: "driver@gmail.com",
    phoneNumber: "09123456789",
    licenseNumber: "DL-123456",
    status: "AVAILABLE",
    vehicleNumber: "YGN-1234"
};

export const tripData = [
    {
        tripId: 101,
        passengerName: "Mg Mg",
        passengerPhone: "09123456789",
        vehicleNumber: "YGN-1234",
        departureDate: "2026-11-14",
        scheduledDepartureTime: "08:30 AM",
        departureTime: null,
        arrivalTime: null,
        status: "SCHEDULED",
        passengerCount: 3,
        destination: "Mandalay"
    },
    {
        tripId: 102,
        passengerName: "Aung Aung",
        passengerPhone: "09234567890",
        vehicleNumber: "YGN-1234",
        departureDate: "2026-11-14",
        scheduledDepartureTime: "02:00 PM",
        departureTime: null,
        arrivalTime: null,
        status: "SCHEDULED",
        passengerCount: 2,
        destination: "Naypyidaw"
    },
    {
        tripId: 103,
        passengerName: "Kyaw Kyaw",
        passengerPhone: "09345678901",
        vehicleNumber: "YGN-1234",
        departureDate: "2026-11-13",
        scheduledDepartureTime: "09:00 AM",
        departureTime: "09:05 AM",
        arrivalTime: "01:30 PM",
        status: "COMPLETED",
        passengerCount: 4,
        destination: "Bago"
    }
];