import { useState } from "react";

import {
    ScrollView,
    StyleSheet,
    Text,
    TouchableOpacity,
    View
} from "react-native";

import TripCard from "../components/TripCard";

import { tripData } from "../data/dummyData";

const MyTripsScreen = ({ navigation }) => {

    const [filter, setFilter] = useState("ALL");

    const filters = [
        "ALL",
        "SCHEDULED",
        "IN_PROGRESS"
    ];

    const filteredTrips = tripData.filter(trip => {

        if (filter === "ALL") {
            return trip.status !== "COMPLETED";
        }

        return trip.status === filter;

    });

    return (
        <ScrollView style={styles.container}>

            <Text style={styles.title}>My Trips</Text>

            <Text style={styles.subtitle}>
                Manage your assigned trips.
            </Text>

            <View style={styles.filterContainer}>

                {filters.map(item => (

                    <TouchableOpacity
                        key={item}
                        style={[
                            styles.filterButton,
                            filter === item && styles.activeFilter
                        ]}
                        onPress={() => setFilter(item)}
                    >

                        <Text style={[
                            styles.filterText,
                            filter === item && styles.activeFilterText
                        ]}>
                            {item.replace("_", " ")}
                        </Text>

                    </TouchableOpacity>

                ))}

            </View>

            {filteredTrips.length === 0 ? (

                <Text style={styles.empty}>
                    No trips available.
                </Text>

            ) : (

                filteredTrips.map(trip => (

                    <TripCard
                        key={trip.tripId}
                        trip={trip}
                        onPress={() => navigation.navigate(
                            "TripDetails",
                            { trip }
                        )}
                    />

                ))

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
    title: {
        fontSize: 25,
        fontWeight: "bold",
        color: "#1E293B",
        marginTop: 15
    },
    subtitle: {
        color: "#64748B",
        marginTop: 5,
        marginBottom: 20
    },
    filterContainer: {
        flexDirection: "row",
        marginBottom: 20
    },
    filterButton: {
        backgroundColor: "#fff",
        paddingHorizontal: 15,
        paddingVertical: 10,
        borderRadius: 20,
        marginRight: 8
    },
    activeFilter: {
        backgroundColor: "#198754"
    },
    filterText: {
        color: "#64748B",
        fontSize: 12,
        fontWeight: "600"
    },
    activeFilterText: {
        color: "#fff"
    },
    empty: {
        textAlign: "center",
        marginTop: 50,
        color: "#64748B"
    }
});

export default MyTripsScreen;