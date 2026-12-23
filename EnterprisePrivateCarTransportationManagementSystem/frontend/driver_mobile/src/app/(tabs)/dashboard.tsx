import { Ionicons } from "@expo/vector-icons";
import * as SecureStore from "expo-secure-store";
import { useCallback, useEffect, useState } from "react";

import {
    ActivityIndicator,
    Alert,
    FlatList,
    Modal,
    RefreshControl,
    SafeAreaView,
    ScrollView,
    StatusBar,
    StyleSheet,
    Text,
    TouchableOpacity,
    View
} from "react-native";

import api from "../../api/axiosClient.js";

type TripStatus =
    | "PENDING"
    | "IN_PROGRESS"
    | "COMPLETED"
    | "CANCELLED";

type Route = {
    routeId: number;
    departureLocation?: string;
    destination?: string;
};

type Trip = {
    tripId: number;
    scheduledDepartureTime?: string;
    actualDepartureTime?: string;
    actualArrivalTime?: string;
    travelDate?: string;
    departureTime?: string;
    pickupLocation?: string;
    destination?: string;
    passengerCount?: number;
    tripStatus: TripStatus;
    route?: Route;
};

type Booking = {
    bookingId: number;
    bookingNumber?: string;
    customerName?: string;
    contactName?: string;
    contactPhone?: string;
    pickupAddress?: string;
    dropoffAddress?: string;
    passengerCount: number;
    bookingStatus?: string;
    specialRequest?: string;
};

type TripDetails = {
    tripId: number;
    tripStatus?: TripStatus;
    scheduledDepartureTime?: string;
    actualDepartureTime?: string;
    actualArrivalTime?: string;
    passengerCount?: number;
    route?: Route;
    bookings?: Booking[];
    notes?: string;
};

export default function DashboardScreen() {

    const [trips, setTrips] = useState<Trip[]>([]);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);

    const [updatingId, setUpdatingId] = useState<number | null>(null);

    const [selectedTrip, setSelectedTrip] = useState<Trip | null>(null);
    const [tripDetails, setTripDetails] = useState<TripDetails | null>(null);

    const [detailsLoading, setDetailsLoading] = useState(false);

    const fetchTrips = useCallback(async () => {
        try {
            const token = await SecureStore.getItemAsync("accessToken");

            if (!token) {
                Alert.alert("Session Expired", "Please log in again.");
                return;
            }

            const response = await api.get("/driver/trips", {
                headers: {
                    Authorization: `Bearer ${token}`
                }
            });

            const data = response.data?.data ?? response.data;

            const tripList = Array.isArray(data)
                ? data
                : Array.isArray(data?.content)
                    ? data.content
                    : [];

            setTrips(tripList);

        } catch (error: any) {
            console.log("Fetch trips error:", error.message);
            console.log("Server response:", error.response?.data);

            Alert.alert(
                "Error",
                error.response?.data?.message ||
                "Unable to load assigned trips."
            );

        } finally {
            setLoading(false);
            setRefreshing(false);
        }
    }, []);

    useEffect(() => {
        fetchTrips();
    }, [fetchTrips]);

    const getTripDateTime = (trip: Trip | null | undefined) => {
        if (!trip) {
            return null;
        }

        if (trip.scheduledDepartureTime) {
            return trip.scheduledDepartureTime;
        }

        if (trip.travelDate && trip.departureTime) {
            return `${trip.travelDate}T${trip.departureTime}`;
        }

        return null;
    };

    const getTripDate = (trip: Trip) => {
        const dateTime = getTripDateTime(trip);

        if (!dateTime) {
            return trip.travelDate;
        }

        return dateTime.substring(0, 10);
    };

    const getTripTime = (trip: Trip) => {
        const dateTime = getTripDateTime(trip);

        if (!dateTime) {
            return trip.departureTime;
        }

        return dateTime.substring(11, 16);
    };

    const now = new Date();

    const today =
        `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;

    const todayTrips = trips.filter(
        trip => getTripDate(trip) === today
    );

    const pendingTrips = trips.filter(
        trip => trip.tripStatus === "PENDING"
    );

    const inProgressTrips = trips.filter(
        trip => trip.tripStatus === "IN_PROGRESS"
    );

    const completedTrips = trips.filter(
        trip => trip.tripStatus === "COMPLETED"
    );

    const canStartTrip = (status: TripStatus) =>
        status === "PENDING";

    const formatTime = (value?: string | null) => {
        if (!value) {
            return "Not scheduled";
        }

        const time = value.includes("T")
            ? value.split("T")[1]
            : value;

        const [hours, minutes] = time.split(":");

        const hour = Number(hours);

        if (Number.isNaN(hour)) {
            return value;
        }

        const suffix = hour >= 12 ? "PM" : "AM";
        const displayHour = hour % 12 || 12;

        return `${displayHour}:${minutes} ${suffix}`;
    };

    const formatDate = (value?: string | null) => {
        if (!value) {
            return "Not specified";
        }

        const date = value.substring(0, 10);

        const [year, month, day] = date.split("-");

        if (!year || !month || !day) {
            return value;
        }

        return `${day}/${month}/${year}`;
    };

    const openTripDetails = async (trip: Trip) => {
        setSelectedTrip(trip);
        setTripDetails(null);
        setDetailsLoading(true);

        try {
            const token = await SecureStore.getItemAsync("accessToken");

            if (!token) {
                Alert.alert("Session Expired", "Please log in again.");
                return;
            }

            const response = await api.get(
                `/driver/trips/${trip.tripId}`,
                {
                    headers: {
                        Authorization: `Bearer ${token}`
                    }
                }
            );

            const data = response.data?.data ?? response.data;

            setTripDetails({
                ...data,
                bookings: Array.isArray(data?.bookings)
                    ? data.bookings
                    : []
            });

        } catch (error: any) {
            console.log("Trip details error:", error.message);
            console.log("Server response:", error.response?.data);

            Alert.alert(
                "Error",
                error.response?.data?.message ||
                "Unable to load trip details."
            );

        } finally {
            setDetailsLoading(false);
        }
    };

    const updateTripStatus = async (
        tripId: number,
        status: "IN_PROGRESS" | "COMPLETED"
    ) => {
        try {
            setUpdatingId(tripId);

            const token = await SecureStore.getItemAsync("accessToken");

            if (!token) {
                Alert.alert("Session Expired", "Please log in again.");
                return;
            }

            const endpoint =
                status === "IN_PROGRESS"
                    ? `/driver/trips/${tripId}/start`
                    : `/driver/trips/${tripId}/complete`;

            await api.put(
                endpoint,
                {},
                {
                    headers: {
                        Authorization: `Bearer ${token}`
                    }
                }
            );

            Alert.alert(
                "Success",
                status === "IN_PROGRESS"
                    ? "Trip started successfully."
                    : "Trip completed successfully."
            );

            setSelectedTrip(null);
            setTripDetails(null);

            await fetchTrips();

        } catch (error: any) {
            console.log("Update trip error:", error.message);
            console.log("Server response:", error.response?.data);

            Alert.alert(
                "Error",
                error.response?.data?.message ||
                "Unable to update trip status."
            );

        } finally {
            setUpdatingId(null);
        }
    };

    const getStatusStyle = (status: string) => {
        switch (status) {
            case "COMPLETED":
                return {
                    backgroundColor: "#DCFCE7",
                    color: "#15803D",
                    icon: "checkmark-circle" as const
                };

            case "IN_PROGRESS":
                return {
                    backgroundColor: "#DBEAFE",
                    color: "#1D4ED8",
                    icon: "time" as const
                };

            case "CANCELLED":
                return {
                    backgroundColor: "#FEE2E2",
                    color: "#DC2626",
                    icon: "close-circle" as const
                };

            default:
                return {
                    backgroundColor: "#FEF3C7",
                    color: "#B45309",
                    icon: "calendar" as const
                };
        }
    };

    const renderSummaryCard = (
        title: string,
        count: number,
        icon: keyof typeof Ionicons.glyphMap,
        color: string,
        background: string
    ) => (
        <View style={styles.summaryCard}>
            <View
                style={[
                    styles.summaryIcon,
                    { backgroundColor: background }
                ]}
            >
                <Ionicons name={icon} size={21} color={color} />
            </View>

            <Text style={styles.summaryNumber}>
                {count}
            </Text>

            <Text style={styles.summaryLabel}>
                {title}
            </Text>
        </View>
    );

    const renderTrip = ({ item }: { item: Trip }) => {
        const statusStyle = getStatusStyle(item.tripStatus);
        const isUpdating = updatingId === item.tripId;

        const pickupLocation =
            item.route?.departureLocation ||
            item.pickupLocation ||
            "Not specified";

        const destination =
            item.route?.destination ||
            item.destination ||
            "Not specified";

        return (
            <View style={styles.tripCard}>
                <TouchableOpacity
                    activeOpacity={0.8}
                    onPress={() => openTripDetails(item)}
                >
                    <View style={styles.tripHeader}>
                        <View>
                            <Text style={styles.tripLabel}>
                                TRIP ID
                            </Text>

                            <Text style={styles.tripNumber}>
                                #{item.tripId}
                            </Text>
                        </View>

                        <View
                            style={[
                                styles.statusBadge,
                                {
                                    backgroundColor: statusStyle.backgroundColor
                                }
                            ]}
                        >
                            <Ionicons
                                name={statusStyle.icon}
                                size={13}
                                color={statusStyle.color}
                            />

                            <Text
                                style={[
                                    styles.statusText,
                                    { color: statusStyle.color }
                                ]}
                            >
                                {item.tripStatus.replace("_", " ")}
                            </Text>
                        </View>
                    </View>

                    <View style={styles.routeContainer}>
                        <View style={styles.routeIndicator}>
                            <View style={styles.pickupDot} />
                            <View style={styles.routeLine} />
                            <View style={styles.destinationDot} />
                        </View>

                        <View style={styles.routeDetails}>
                            <View style={styles.locationBlock}>
                                <Text style={styles.routeLabel}>
                                    DEPARTURE LOCATION
                                </Text>

                                <Text style={styles.locationText}>
                                    {pickupLocation}
                                </Text>
                            </View>

                            <View style={styles.locationBlock}>
                                <Text style={styles.routeLabel}>
                                    DESTINATION
                                </Text>

                                <Text style={styles.locationText}>
                                    {destination}
                                </Text>
                            </View>
                        </View>
                    </View>

                    <View style={styles.tripInfoContainer}>
                        <View style={styles.tripInfoItem}>
                            <Ionicons
                                name="calendar-outline"
                                size={17}
                                color="#64748B"
                            />

                            <Text style={styles.tripInfoText}>
                                {formatDate(getTripDate(item))}
                            </Text>
                        </View>

                        <View style={styles.tripInfoItem}>
                            <Ionicons
                                name="time-outline"
                                size={17}
                                color="#64748B"
                            />

                            <Text style={styles.tripInfoText}>
                                {formatTime(getTripTime(item))}
                            </Text>
                        </View>
                    </View>

                    <View style={styles.tripInfoContainer}>
                        <View style={styles.tripInfoItem}>
                            <Ionicons
                                name="people-outline"
                                size={17}
                                color="#64748B"
                            />

                            <Text style={styles.tripInfoText}>
                                {item.passengerCount ?? 0} Passengers
                            </Text>
                        </View>
                    </View>

                    <Text style={styles.viewDetailsText}>
                        View trip details
                        <Ionicons name="chevron-forward" size={13} />
                    </Text>
                </TouchableOpacity>

                {canStartTrip(item.tripStatus) && (
                    <TouchableOpacity
                        style={styles.startButton}
                        disabled={isUpdating}
                        onPress={() =>
                            updateTripStatus(item.tripId, "IN_PROGRESS")
                        }
                    >
                        {isUpdating ? (
                            <ActivityIndicator color="#FFFFFF" />
                        ) : (
                            <>
                                <Ionicons
                                    name="play-circle-outline"
                                    size={19}
                                    color="#FFFFFF"
                                />

                                <Text style={styles.actionButtonText}>
                                    Start Trip
                                </Text>
                            </>
                        )}
                    </TouchableOpacity>
                )}

                {item.tripStatus === "IN_PROGRESS" && (
                    <TouchableOpacity
                        style={styles.completeButton}
                        disabled={isUpdating}
                        onPress={() =>
                            updateTripStatus(item.tripId, "COMPLETED")
                        }
                    >
                        {isUpdating ? (
                            <ActivityIndicator color="#FFFFFF" />
                        ) : (
                            <>
                                <Ionicons
                                    name="checkmark-circle-outline"
                                    size={19}
                                    color="#FFFFFF"
                                />

                                <Text style={styles.actionButtonText}>
                                    Complete Trip
                                </Text>
                            </>
                        )}
                    </TouchableOpacity>
                )}
            </View>
        );
    };

    if (loading) {
        return (
            <View style={styles.loadingContainer}>
                <ActivityIndicator
                    size="large"
                    color="#198754"
                />

                <Text style={styles.loadingText}>
                    Loading dashboard...
                </Text>
            </View>
        );
    }

    const detailStatus =
        tripDetails?.tripStatus ||
        selectedTrip?.tripStatus ||
        "PENDING";

    const detailScheduledTime =
        tripDetails?.scheduledDepartureTime ||
        getTripDateTime(selectedTrip);

    const detailPickup =
        tripDetails?.route?.departureLocation ||
        selectedTrip?.route?.departureLocation ||
        selectedTrip?.pickupLocation;

    const detailDestination =
        tripDetails?.route?.destination ||
        selectedTrip?.route?.destination ||
        selectedTrip?.destination;

    const detailPassengerCount =
        tripDetails?.passengerCount ??
        selectedTrip?.passengerCount ??
        0;

    return (
        <SafeAreaView style={styles.container}>
            <StatusBar barStyle="light-content" />

            <FlatList
                data={trips}
                keyExtractor={item => String(item.tripId)}
                renderItem={renderTrip}
                showsVerticalScrollIndicator={false}
                contentContainerStyle={styles.listContent}
                refreshControl={
                    <RefreshControl
                        refreshing={refreshing}
                        onRefresh={() => {
                            setRefreshing(true);
                            fetchTrips();
                        }}
                        colors={["#198754"]}
                    />
                }
                ListHeaderComponent={
                    <View>
                        <View style={styles.header}>
                            <View style={styles.headerTop}>
                                <View>
                                    <Text style={styles.greeting}>
                                        WELCOME BACK
                                    </Text>

                                    <Text style={styles.headerTitle}>
                                        Driver Dashboard
                                    </Text>

                                    <Text style={styles.headerSubtitle}>
                                        Manage your daily trips
                                    </Text>
                                </View>

                                <View style={styles.headerIcon}>
                                    <Ionicons
                                        name="car-sport"
                                        size={28}
                                        color="#FFFFFF"
                                    />
                                </View>
                            </View>

                            <View style={styles.headerBottom}>
                                <Ionicons
                                    name="calendar-outline"
                                    size={17}
                                    color="#FFFFFF"
                                />

                                <Text style={styles.headerDate}>
                                    {now.toLocaleDateString("en-US", {
                                        weekday: "long",
                                        month: "long",
                                        day: "numeric",
                                        year: "numeric"
                                    })}
                                </Text>
                            </View>
                        </View>

                        <View style={styles.content}>
                            <View style={styles.sectionHeader}>
                                <Text style={styles.sectionTitle}>
                                    Today's Overview
                                </Text>
                            </View>

                            <View style={styles.summaryContainer}>
                                {renderSummaryCard(
                                    "Today's Trips",
                                    todayTrips.length,
                                    "calendar-outline",
                                    "#198754",
                                    "#DCFCE7"
                                )}

                                {renderSummaryCard(
                                    "Pending",
                                    pendingTrips.length,
                                    "hourglass-outline",
                                    "#D97706",
                                    "#FEF3C7"
                                )}

                                {renderSummaryCard(
                                    "In Progress",
                                    inProgressTrips.length,
                                    "car-outline",
                                    "#2563EB",
                                    "#DBEAFE"
                                )}

                                {renderSummaryCard(
                                    "Completed",
                                    completedTrips.length,
                                    "checkmark-circle-outline",
                                    "#15803D",
                                    "#DCFCE7"
                                )}
                            </View>

                            <View style={styles.sectionHeader}>
                                <View>
                                    <Text style={styles.sectionTitle}>
                                        My Assigned Trips
                                    </Text>

                                    <Text style={styles.sectionSubtitle}>
                                        View and manage your trips
                                    </Text>
                                </View>

                                <View style={styles.tripCountBadge}>
                                    <Text style={styles.tripCountText}>
                                        {trips.length}
                                    </Text>
                                </View>
                            </View>
                        </View>
                    </View>
                }
                ListEmptyComponent={
                    <View style={styles.emptyContainer}>
                        <View style={styles.emptyIcon}>
                            <Ionicons
                                name="car-outline"
                                size={38}
                                color="#198754"
                            />
                        </View>

                        <Text style={styles.emptyTitle}>
                            No Assigned Trips
                        </Text>

                        <Text style={styles.emptyText}>
                            You don't have any assigned trips yet.
                            New trips will appear here.
                        </Text>
                    </View>
                }
            />

            <Modal
                visible={selectedTrip !== null}
                transparent
                animationType="slide"
                onRequestClose={() => {
                    setSelectedTrip(null);
                    setTripDetails(null);
                }}
            >
                <View style={styles.modalOverlay}>
                    <View style={styles.modalContainer}>
                        <View style={styles.modalHeader}>
                            <View>
                                <Text style={styles.modalTitle}>
                                    Trip Details
                                </Text>

                                <Text style={styles.modalSubtitle}>
                                    Review your trip information
                                </Text>
                            </View>

                            <TouchableOpacity
                                style={styles.closeButton}
                                onPress={() => {
                                    setSelectedTrip(null);
                                    setTripDetails(null);
                                }}
                            >
                                <Ionicons
                                    name="close"
                                    size={23}
                                    color="#475569"
                                />
                            </TouchableOpacity>
                        </View>

                        {selectedTrip && (
                            <ScrollView
                                showsVerticalScrollIndicator={false}
                            >
                                <View style={styles.modalTripId}>
                                    <Text style={styles.modalTripIdText}>
                                        TRIP #{selectedTrip.tripId}
                                    </Text>

                                    <View
                                        style={[
                                            styles.statusBadge,
                                            {
                                                backgroundColor:
                                                    getStatusStyle(detailStatus)
                                                        .backgroundColor
                                            }
                                        ]}
                                    >
                                        <Text
                                            style={[
                                                styles.statusText,
                                                {
                                                    color:
                                                        getStatusStyle(detailStatus)
                                                            .color
                                                }
                                            ]}
                                        >
                                            {detailStatus.replace("_", " ")}
                                        </Text>
                                    </View>
                                </View>

                                {detailsLoading ? (
                                    <ActivityIndicator
                                        size="large"
                                        color="#198754"
                                        style={{ marginVertical: 25 }}
                                    />
                                ) : (
                                    <>
                                        <View style={styles.detailSection}>
                                            <View style={styles.detailRow}>
                                                <Ionicons
                                                    name="calendar-outline"
                                                    size={20}
                                                    color="#198754"
                                                />

                                                <View style={styles.detailTextContainer}>
                                                    <Text style={styles.detailLabel}>
                                                        Scheduled Departure Date
                                                    </Text>

                                                    <Text style={styles.detailValue}>
                                                        {formatDate(detailScheduledTime)}
                                                    </Text>
                                                </View>
                                            </View>

                                            <View style={styles.detailRow}>
                                                <Ionicons
                                                    name="time-outline"
                                                    size={20}
                                                    color="#198754"
                                                />

                                                <View style={styles.detailTextContainer}>
                                                    <Text style={styles.detailLabel}>
                                                        Scheduled Departure Time
                                                    </Text>

                                                    <Text style={styles.detailValue}>
                                                        {formatTime(detailScheduledTime)}
                                                    </Text>
                                                </View>
                                            </View>

                                            <View style={styles.detailRow}>
                                                <Ionicons
                                                    name="log-out-outline"
                                                    size={20}
                                                    color="#198754"
                                                />

                                                <View style={styles.detailTextContainer}>
                                                    <Text style={styles.detailLabel}>
                                                        Actual Departure Time
                                                    </Text>

                                                    <Text style={styles.detailValue}>
                                                        {tripDetails?.actualDepartureTime
                                                            ? tripDetails.actualDepartureTime.replace("T", " ")
                                                            : "Not started yet"}
                                                    </Text>
                                                </View>
                                            </View>

                                            <View style={styles.detailRow}>
                                                <Ionicons
                                                    name="log-in-outline"
                                                    size={20}
                                                    color="#198754"
                                                />

                                                <View style={styles.detailTextContainer}>
                                                    <Text style={styles.detailLabel}>
                                                        Actual Arrival Time
                                                    </Text>

                                                    <Text style={styles.detailValue}>
                                                        {tripDetails?.actualArrivalTime
                                                            ? tripDetails.actualArrivalTime.replace("T", " ")
                                                            : "Not completed yet"}
                                                    </Text>
                                                </View>
                                            </View>

                                            <View style={styles.detailRow}>
                                                <Ionicons
                                                    name="location-outline"
                                                    size={20}
                                                    color="#198754"
                                                />

                                                <View style={styles.detailTextContainer}>
                                                    <Text style={styles.detailLabel}>
                                                        Departure Location
                                                    </Text>

                                                    <Text style={styles.detailValue}>
                                                        {detailPickup || "Not specified"}
                                                    </Text>
                                                </View>
                                            </View>

                                            <View style={styles.detailRow}>
                                                <Ionicons
                                                    name="flag-outline"
                                                    size={20}
                                                    color="#198754"
                                                />

                                                <View style={styles.detailTextContainer}>
                                                    <Text style={styles.detailLabel}>
                                                        Destination
                                                    </Text>

                                                    <Text style={styles.detailValue}>
                                                        {detailDestination || "Not specified"}
                                                    </Text>
                                                </View>
                                            </View>

                                            <View style={styles.detailRow}>
                                                <Ionicons
                                                    name="people-outline"
                                                    size={20}
                                                    color="#198754"
                                                />

                                                <View style={styles.detailTextContainer}>
                                                    <Text style={styles.detailLabel}>
                                                        Total Passengers
                                                    </Text>

                                                    <Text style={styles.detailValue}>
                                                        {detailPassengerCount}
                                                    </Text>
                                                </View>
                                            </View>
                                        </View>

                                        <View style={styles.bookingSection}>
                                            <Text style={styles.bookingSectionTitle}>
                                                Customer Booking Groups
                                            </Text>

                                            {tripDetails?.bookings?.length ? (
                                                tripDetails.bookings.map(
                                                    (booking, index) => (
                                                        <View
                                                            key={booking.bookingId}
                                                            style={styles.bookingCard}
                                                        >
                                                            <View style={styles.bookingHeader}>
                                                                <Text style={styles.bookingNumber}>
                                                                    Booking #{index + 1}
                                                                </Text>

                                                                <View style={styles.passengerBadge}>
                                                                    <Ionicons
                                                                        name="people-outline"
                                                                        size={14}
                                                                        color="#198754"
                                                                    />

                                                                    <Text style={styles.passengerBadgeText}>
                                                                        {booking.passengerCount} Passengers
                                                                    </Text>
                                                                </View>
                                                            </View>

                                                            <Text style={styles.customerName}>
                                                                {booking.contactName ||
                                                                    booking.customerName ||
                                                                    "Customer"}
                                                            </Text>

                                                            <View style={styles.bookingInfoRow}>
                                                                <Ionicons
                                                                    name="call-outline"
                                                                    size={17}
                                                                    color="#64748B"
                                                                />

                                                                <Text style={styles.bookingInfoText}>
                                                                    {booking.contactPhone ||
                                                                        "No phone number"}
                                                                </Text>
                                                            </View>

                                                            <View style={styles.bookingInfoRow}>
                                                                <Ionicons
                                                                    name="location-outline"
                                                                    size={17}
                                                                    color="#198754"
                                                                />

                                                                <View style={{ flex: 1 }}>
                                                                    <Text style={styles.bookingLabel}>
                                                                        PICKUP LOCATION
                                                                    </Text>

                                                                    <Text style={styles.bookingAddress}>
                                                                        {booking.pickupAddress ||
                                                                            "Not specified"}
                                                                    </Text>
                                                                </View>
                                                            </View>

                                                            <View style={styles.bookingInfoRow}>
                                                                <Ionicons
                                                                    name="flag-outline"
                                                                    size={17}
                                                                    color="#EA580C"
                                                                />

                                                                <View style={{ flex: 1 }}>
                                                                    <Text style={styles.bookingLabel}>
                                                                        DROP-OFF LOCATION
                                                                    </Text>

                                                                    <Text style={styles.bookingAddress}>
                                                                        {booking.dropoffAddress ||
                                                                            "Not specified"}
                                                                    </Text>
                                                                </View>
                                                            </View>

                                                            {booking.specialRequest ? (
                                                                <View style={styles.specialRequest}>
                                                                    <Text style={styles.bookingLabel}>
                                                                        SPECIAL REQUEST
                                                                    </Text>

                                                                    <Text style={styles.bookingInfoText}>
                                                                        {booking.specialRequest}
                                                                    </Text>
                                                                </View>
                                                            ) : null}
                                                        </View>
                                                    )
                                                )
                                            ) : (
                                                <Text style={styles.noBookingsText}>
                                                    No booking information available.
                                                </Text>
                                            )}
                                        </View>

                                        {tripDetails?.notes ? (
                                            <View style={styles.specialRequest}>
                                                <Text style={styles.bookingLabel}>
                                                    TRIP NOTES
                                                </Text>

                                                <Text style={styles.bookingInfoText}>
                                                    {tripDetails.notes}
                                                </Text>
                                            </View>
                                        ) : null}
                                    </>
                                )}

                                {canStartTrip(detailStatus) && (
                                    <TouchableOpacity
                                        style={styles.startButton}
                                        disabled={
                                            updatingId === selectedTrip.tripId ||
                                            detailsLoading
                                        }
                                        onPress={() =>
                                            updateTripStatus(
                                                selectedTrip.tripId,
                                                "IN_PROGRESS"
                                            )
                                        }
                                    >
                                        {updatingId === selectedTrip.tripId ? (
                                            <ActivityIndicator color="#FFFFFF" />
                                        ) : (
                                            <>
                                                <Ionicons
                                                    name="play-circle-outline"
                                                    size={20}
                                                    color="#FFFFFF"
                                                />

                                                <Text style={styles.actionButtonText}>
                                                    Start Trip
                                                </Text>
                                            </>
                                        )}
                                    </TouchableOpacity>
                                )}

                                {detailStatus === "IN_PROGRESS" && (
                                    <TouchableOpacity
                                        style={styles.completeButton}
                                        disabled={
                                            updatingId === selectedTrip.tripId ||
                                            detailsLoading
                                        }
                                        onPress={() =>
                                            updateTripStatus(
                                                selectedTrip.tripId,
                                                "COMPLETED"
                                            )
                                        }
                                    >
                                        {updatingId === selectedTrip.tripId ? (
                                            <ActivityIndicator color="#FFFFFF" />
                                        ) : (
                                            <>
                                                <Ionicons
                                                    name="checkmark-circle-outline"
                                                    size={20}
                                                    color="#FFFFFF"
                                                />

                                                <Text style={styles.actionButtonText}>
                                                    Complete Trip
                                                </Text>
                                            </>
                                        )}
                                    </TouchableOpacity>
                                )}
                            </ScrollView>
                        )}
                    </View>
                </View>
            </Modal>
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({

    container: {
        flex: 1,
        backgroundColor: "#F4F7F5"
    },

    loadingContainer: {
        flex: 1,
        justifyContent: "center",
        alignItems: "center",
        backgroundColor: "#F4F7F5"
    },

    loadingText: {
        marginTop: 12,
        color: "#64748B",
        fontSize: 14
    },

    listContent: {
        paddingBottom: 30
    },

    header: {
        backgroundColor: "#126B43",
        paddingHorizontal: 22,
        paddingTop: 25,
        paddingBottom: 28,
        borderBottomLeftRadius: 25,
        borderBottomRightRadius: 25
    },

    headerTop: {
        paddingTop: 40,
        flexDirection: "row",
        justifyContent: "space-between",
        alignItems: "center"
    },

    greeting: {
        fontSize: 11,
        fontWeight: "700",
        letterSpacing: 1.5,
        color: "#BBE7D0"
    },

    headerTitle: {
        fontSize: 25,
        fontWeight: "bold",
        color: "#FFFFFF",
        marginTop: 7
    },

    headerSubtitle: {
        fontSize: 13,
        color: "#D1EBDD",
        marginTop: 5
    },

    headerIcon: {
        width: 53,
        height: 53,
        borderRadius: 17,
        backgroundColor: "rgba(255,255,255,0.15)",
        alignItems: "center",
        justifyContent: "center"
    },

    headerBottom: {
        flexDirection: "row",
        alignItems: "center",
        marginTop: 25,
        backgroundColor: "rgba(255,255,255,0.12)",
        alignSelf: "flex-start",
        paddingHorizontal: 12,
        paddingVertical: 9,
        borderRadius: 10
    },

    headerDate: {
        color: "#FFFFFF",
        fontSize: 12,
        marginLeft: 8
    },

    content: {
        paddingHorizontal: 18
    },

    sectionHeader: {
        flexDirection: "row",
        justifyContent: "space-between",
        alignItems: "center",
        marginTop: 25,
        marginBottom: 15
    },

    sectionTitle: {
        fontSize: 18,
        fontWeight: "bold",
        color: "#172B4D"
    },

    sectionSubtitle: {
        fontSize: 12,
        color: "#94A3B8",
        marginTop: 4
    },

    summaryContainer: {
        flexDirection: "row",
        flexWrap: "wrap",
        gap: 11
    },

    summaryCard: {
        width: "48%",
        flexGrow: 1,
        backgroundColor: "#FFFFFF",
        borderRadius: 15,
        padding: 15,
        elevation: 2
    },

    summaryIcon: {
        width: 37,
        height: 37,
        borderRadius: 11,
        alignItems: "center",
        justifyContent: "center"
    },

    summaryNumber: {
        fontSize: 25,
        fontWeight: "bold",
        color: "#172B4D",
        marginTop: 12
    },

    summaryLabel: {
        fontSize: 12,
        color: "#64748B",
        marginTop: 4
    },

    tripCountBadge: {
        minWidth: 34,
        height: 34,
        borderRadius: 12,
        backgroundColor: "#DCFCE7",
        alignItems: "center",
        justifyContent: "center",
        paddingHorizontal: 9
    },

    tripCountText: {
        fontSize: 14,
        fontWeight: "bold",
        color: "#15803D"
    },

    tripCard: {
        backgroundColor: "#FFFFFF",
        marginHorizontal: 18,
        marginBottom: 14,
        borderRadius: 17,
        padding: 17,
        elevation: 2
    },

    tripHeader: {
        flexDirection: "row",
        justifyContent: "space-between",
        alignItems: "center",
        marginBottom: 20
    },

    tripLabel: {
        fontSize: 10,
        color: "#94A3B8",
        fontWeight: "700",
        letterSpacing: 1
    },

    tripNumber: {
        fontSize: 17,
        fontWeight: "bold",
        color: "#172B4D",
        marginTop: 4
    },

    statusBadge: {
        flexDirection: "row",
        alignItems: "center",
        paddingHorizontal: 10,
        paddingVertical: 7,
        borderRadius: 20,
        gap: 5
    },

    statusText: {
        fontSize: 10,
        fontWeight: "bold"
    },

    routeContainer: {
        flexDirection: "row",
        minHeight: 112
    },

    routeIndicator: {
        width: 18,
        alignItems: "center",
        paddingTop: 4
    },

    pickupDot: {
        width: 11,
        height: 11,
        borderRadius: 6,
        borderWidth: 3,
        borderColor: "#198754",
        backgroundColor: "#FFFFFF"
    },

    routeLine: {
        width: 2,
        height: 65,
        backgroundColor: "#CBD5E1"
    },

    destinationDot: {
        width: 11,
        height: 11,
        borderRadius: 3,
        backgroundColor: "#F59E0B"
    },

    routeDetails: {
        flex: 1,
        marginLeft: 12,
        justifyContent: "space-between",
        paddingBottom: 2
    },

    locationBlock: {
        marginBottom: 15
    },

    routeLabel: {
        fontSize: 10,
        color: "#94A3B8",
        fontWeight: "bold",
        letterSpacing: 0.5
    },

    locationText: {
        fontSize: 14,
        fontWeight: "600",
        color: "#334155",
        marginTop: 5
    },

    tripInfoContainer: {
        flexDirection: "row",
        borderTopWidth: 1,
        borderTopColor: "#F1F5F9",
        paddingTop: 15,
        marginTop: 5,
        justifyContent: "space-between"
    },

    tripInfoItem: {
        flexDirection: "row",
        alignItems: "center",
        gap: 6
    },

    tripInfoText: {
        fontSize: 11,
        color: "#64748B",
        fontWeight: "500"
    },

    viewDetailsText: {
        color: "#198754",
        fontSize: 12,
        fontWeight: "600",
        textAlign: "right",
        marginTop: 12
    },

    startButton: {
        backgroundColor: "#198754",
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "center",
        padding: 14,
        borderRadius: 11,
        marginTop: 17,
        gap: 8
    },

    completeButton: {
        backgroundColor: "#2563EB",
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "center",
        padding: 14,
        borderRadius: 11,
        marginTop: 17,
        gap: 8
    },

    actionButtonText: {
        color: "#FFFFFF",
        fontSize: 14,
        fontWeight: "bold"
    },

    emptyContainer: {
        marginHorizontal: 18,
        backgroundColor: "#FFFFFF",
        borderRadius: 17,
        padding: 30,
        alignItems: "center"
    },

    emptyIcon: {
        width: 75,
        height: 75,
        borderRadius: 25,
        backgroundColor: "#DCFCE7",
        justifyContent: "center",
        alignItems: "center",
        marginBottom: 15
    },

    emptyTitle: {
        fontSize: 17,
        fontWeight: "bold",
        color: "#172B4D"
    },

    emptyText: {
        fontSize: 13,
        color: "#94A3B8",
        textAlign: "center",
        lineHeight: 20,
        marginTop: 8
    },

    modalOverlay: {
        flex: 1,
        backgroundColor: "rgba(15,23,42,0.55)",
        justifyContent: "center",
        padding: 18
    },

    modalContainer: {
        backgroundColor: "#FFFFFF",
        borderRadius: 22,
        padding: 22,
        maxHeight: "85%"
    },

    modalHeader: {
        flexDirection: "row",
        justifyContent: "space-between",
        alignItems: "center",
        marginBottom: 22
    },

    modalTitle: {
        fontSize: 21,
        fontWeight: "bold",
        color: "#172B4D"
    },

    modalSubtitle: {
        fontSize: 12,
        color: "#94A3B8",
        marginTop: 4
    },

    closeButton: {
        width: 37,
        height: 37,
        borderRadius: 12,
        backgroundColor: "#F1F5F9",
        alignItems: "center",
        justifyContent: "center"
    },

    modalTripId: {
        flexDirection: "row",
        justifyContent: "space-between",
        alignItems: "center",
        marginBottom: 15
    },

    modalTripIdText: {
        fontSize: 14,
        fontWeight: "bold",
        color: "#198754"
    },

    detailSection: {
        backgroundColor: "#F8FAFC",
        borderRadius: 15,
        paddingHorizontal: 15
    },

    detailRow: {
        flexDirection: "row",
        alignItems: "center",
        paddingVertical: 16,
        borderBottomWidth: 1,
        borderBottomColor: "#E2E8F0",
        gap: 13
    },

    detailTextContainer: {
        flex: 1
    },

    detailLabel: {
        fontSize: 11,
        color: "#94A3B8"
    },

    detailValue: {
        fontSize: 14,
        fontWeight: "600",
        color: "#334155",
        marginTop: 4
    },

    bookingSection: {
        marginTop: 22,
        marginBottom: 15
    },

    bookingSectionTitle: {
        fontSize: 17,
        fontWeight: "bold",
        color: "#172B4D",
        marginBottom: 13
    },

    bookingCard: {
        backgroundColor: "#FFFFFF",
        borderWidth: 1,
        borderColor: "#E2E8F0",
        borderRadius: 14,
        padding: 15,
        marginBottom: 12
    },

    bookingHeader: {
        flexDirection: "row",
        justifyContent: "space-between",
        alignItems: "center",
        marginBottom: 12
    },

    bookingNumber: {
        fontSize: 12,
        fontWeight: "bold",
        color: "#198754"
    },

    passengerBadge: {
        flexDirection: "row",
        alignItems: "center",
        backgroundColor: "#DCFCE7",
        paddingHorizontal: 9,
        paddingVertical: 6,
        borderRadius: 15,
        gap: 5
    },

    passengerBadgeText: {
        fontSize: 10,
        fontWeight: "600",
        color: "#15803D"
    },

    customerName: {
        fontSize: 15,
        fontWeight: "bold",
        color: "#172B4D",
        marginBottom: 12
    },

    bookingInfoRow: {
        flexDirection: "row",
        alignItems: "flex-start",
        gap: 10,
        marginBottom: 13
    },

    bookingInfoText: {
        fontSize: 12,
        color: "#475569",
        flex: 1
    },

    bookingLabel: {
        fontSize: 10,
        fontWeight: "bold",
        color: "#94A3B8",
        marginBottom: 4
    },

    bookingAddress: {
        fontSize: 13,
        color: "#334155",
        fontWeight: "500",
        lineHeight: 19
    },

    specialRequest: {
        backgroundColor: "#FFF7ED",
        padding: 11,
        borderRadius: 9,
        marginTop: 3
    },

    noBookingsText: {
        fontSize: 13,
        color: "#94A3B8",
        textAlign: "center",
        padding: 20
    }

});