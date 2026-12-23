
import {
    StyleSheet,
    Text,
    TouchableOpacity,
    View
} from "react-native";

import { Ionicons } from "@expo/vector-icons";

import StatusBadge from "./StatusBadge";

const TripCard = ({ trip, onPress }) => {

    return (
        <TouchableOpacity
            style={styles.card}
            onPress={onPress}
        >

            <View style={styles.topRow}>

                <Text style={styles.tripId}>
                    Trip #{trip.tripId}
                </Text>

                <StatusBadge status={trip.status} />

            </View>

            <View style={styles.infoRow}>

                <Ionicons
                    name="person-outline"
                    size={18}
                    color="#198754"
                />

                <Text style={styles.info}>
                    {trip.passengerName}
                </Text>

            </View>

            <View style={styles.infoRow}>

                <Ionicons
                    name="car-outline"
                    size={18}
                    color="#198754"
                />

                <Text style={styles.info}>
                    {trip.vehicleNumber}
                </Text>

            </View>

            <View style={styles.infoRow}>

                <Ionicons
                    name="time-outline"
                    size={18}
                    color="#198754"
                />

                <Text style={styles.info}>
                    {trip.scheduledDepartureTime}
                </Text>

            </View>

            <View style={styles.bottomRow}>

                <Text style={styles.date}>
                    {trip.departureDate}
                </Text>

                <Text style={styles.details}>
                    View Details
                    <Ionicons name="chevron-forward" size={14} />
                </Text>

            </View>

        </TouchableOpacity>
    );
};

const styles = StyleSheet.create({
    card: {
        backgroundColor: "#fff",
        padding: 18,
        borderRadius: 15,
        marginBottom: 15,
        elevation: 2
    },
    topRow: {
        flexDirection: "row",
        justifyContent: "space-between",
        alignItems: "center",
        marginBottom: 15
    },
    tripId: {
        fontSize: 17,
        fontWeight: "bold",
        color: "#1E293B"
    },
    infoRow: {
        flexDirection: "row",
        alignItems: "center",
        marginVertical: 6
    },
    info: {
        marginLeft: 10,
        color: "#475569",
        fontSize: 14
    },
    bottomRow: {
        flexDirection: "row",
        justifyContent: "space-between",
        marginTop: 15,
        borderTopWidth: 1,
        borderTopColor: "#F1F5F9",
        paddingTop: 12
    },
    date: {
        color: "#64748B",
        fontSize: 12
    },
    details: {
        color: "#198754",
        fontWeight: "bold",
        fontSize: 12
    }
});

export default TripCard;