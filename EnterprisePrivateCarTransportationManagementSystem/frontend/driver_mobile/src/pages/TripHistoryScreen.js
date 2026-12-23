import { useState } from "react";

import {
    Alert,
    ScrollView,
    StyleSheet,
    Text,
    View
} from "react-native";

import { Ionicons } from "@expo/vector-icons";

import StatusBadge from "../components/StatusBadge";

import CustomButton from "../components/CustomButton";

const TripDetailsScreen = ({ route }) => {

    const [trip, setTrip] = useState(route.params.trip);

    const handleStartTrip = () => {

        Alert.alert(
            "Start Trip",
            "Are you sure you want to start this trip?",
            [
                { text: "Cancel", style: "cancel" },
                {
                    text: "Start",
                    onPress: () => {

                        setTrip(previous => ({
                            ...previous,
                            status: "IN_PROGRESS",
                            departureTime: new Date().toLocaleTimeString()
                        }));

                        Alert.alert(
                            "Success",
                            "Trip started successfully."
                        );
                    }
                }
            ]
        );

    };

    const handleCompleteTrip = () => {

        Alert.alert(
            "Complete Trip",
            "Are you sure you want to complete this trip?",
            [
                { text: "Cancel", style: "cancel" },
                {
                    text: "Complete",
                    onPress: () => {

                        setTrip(previous => ({
                            ...previous,
                            status: "COMPLETED",
                            arrivalTime: new Date().toLocaleTimeString()
                        }));

                        Alert.alert(
                            "Success",
                            "Trip completed successfully."
                        );
                    }
                }
            ]
        );

    };

    return (
        <ScrollView style={styles.container}>

            <View style={styles.header}>

                <Text style={styles.tripId}>
                    Trip #{trip.tripId}
                </Text>

                <StatusBadge status={trip.status} />

            </View>

            <View style={styles.card}>

                <Text style={styles.heading}>
                    Passenger Information
                </Text>

                <View style={styles.infoRow}>
                    <Ionicons name="person-outline" size={20} color="#198754" />
                    <Text style={styles.info}>{trip.passengerName}</Text>
                </View>

                <View style={styles.infoRow}>
                    <Ionicons name="call-outline" size={20} color="#198754" />
                    <Text style={styles.info}>{trip.passengerPhone}</Text>
                </View>

                <View style={styles.infoRow}>
                    <Ionicons name="people-outline" size={20} color="#198754" />
                    <Text style={styles.info}>
                        {trip.passengerCount} Passengers
                    </Text>
                </View>

            </View>

            <View style={styles.card}>

                <Text style={styles.heading}>
                    Vehicle Information
                </Text>

                <View style={styles.infoRow}>
                    <Ionicons name="car-outline" size={20} color="#198754" />
                    <Text style={styles.info}>{trip.vehicleNumber}</Text>
                </View>

            </View>

            <View style={styles.card}>

                <Text style={styles.heading}>
                    Trip Information
                </Text>

                <Text style={styles.label}>Departure Date</Text>
                <Text style={styles.value}>{trip.departureDate}</Text>

                <Text style={styles.label}>Scheduled Departure</Text>
                <Text style={styles.value}>
                    {trip.scheduledDepartureTime}
                </Text>

                <Text style={styles.label}>Actual Departure</Text>
                <Text style={styles.value}>
                    {trip.departureTime || "Not started"}
                </Text>

                <Text style={styles.label}>Actual Arrival</Text>
                <Text style={styles.value}>
                    {trip.arrivalTime || "Not completed"}
                </Text>

            </View>

            {trip.status === "SCHEDULED" && (

                <CustomButton
                    title="Start Trip"
                    onPress={handleStartTrip}
                />

            )}

            {trip.status === "IN_PROGRESS" && (

                <CustomButton
                    title="Complete Trip"
                    onPress={handleCompleteTrip}
                />

            )}

            {trip.status === "COMPLETED" && (

                <View style={styles.completed}>
                    <Ionicons
                        name="checkmark-circle"
                        size={25}
                        color="#16A34A"
                    />

                    <Text style={styles.completedText}>
                        Trip Completed Successfully
                    </Text>
                </View>

            )}

        </ScrollView>
    );
};

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: "#F5F7FA",
        padding: 18
    },
    header: {
        flexDirection: "row",
        justifyContent: "space-between",
        alignItems: "center",
        marginVertical: 15
    },
    tripId: {
        fontSize: 23,
        fontWeight: "bold",
        color: "#1E293B"
    },
    card: {
        backgroundColor: "#fff",
        padding: 20,
        borderRadius: 15,
        marginVertical: 10,
        elevation: 2
    },
    heading: {
        fontSize: 17,
        fontWeight: "bold",
        color: "#198754",
        marginBottom: 18
    },
    infoRow: {
        flexDirection: "row",
        alignItems: "center",
        marginBottom: 15
    },
    info: {
        marginLeft: 12,
        color: "#475569",
        fontSize: 14
    },
    label: {
        color: "#64748B",
        fontSize: 12,
        marginTop: 12
    },
    value: {
        fontSize: 15,
        color: "#1E293B",
        fontWeight: "600",
        marginTop: 5
    },
    completed: {
        backgroundColor: "#DCFCE7",
        padding: 18,
        borderRadius: 12,
        flexDirection: "row",
        alignItems: "center",
        marginVertical: 15
    },
    completedText: {
        marginLeft: 10,
        color: "#15803D",
        fontWeight: "bold"
    }
});

export default TripDetailsScreen;