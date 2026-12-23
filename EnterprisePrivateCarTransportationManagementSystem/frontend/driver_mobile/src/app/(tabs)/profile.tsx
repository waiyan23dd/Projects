import { Ionicons } from "@expo/vector-icons";
import { router, useFocusEffect } from "expo-router";
import * as SecureStore from "expo-secure-store";
import { useCallback, useState } from "react";

import {
    ActivityIndicator,
    Alert,
    RefreshControl,
    SafeAreaView,
    ScrollView,
    StyleSheet,
    Text,
    TouchableOpacity,
    View
} from "react-native";

import api from "../../api/axiosClient";

type DriverProfile = {
    driverId: number;
    userId: number;
    username: string;
    fullName: string;
    email: string;
    phone: string;
    address: string;
    role: string;
};

export default function ProfileScreen() {

    const [profile, setProfile] = useState<DriverProfile | null>(null);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);

    const fetchProfile = async () => {
        try {
            const token = await SecureStore.getItemAsync("accessToken");

            if (!token) {
                router.replace("/login");
                return;
            }

            const response = await api.get("/driver/profile", {
                headers: {
                    Authorization: `Bearer ${token}`
                }
            });

            setProfile(response.data);

        } catch (error: any) {

            console.log(
                "Profile error:",
                error.response?.data || error.message
            );

            if (error.response?.status === 401) {
                await SecureStore.deleteItemAsync("accessToken");
                router.replace("/login");
                return;
            }

            Alert.alert(
                "Error",
                error.response?.data?.message || "Unable to load profile."
            );

        } finally {
            setLoading(false);
            setRefreshing(false);
        }
    };

    useFocusEffect(
        useCallback(() => {
            fetchProfile();
        }, [])
    );

    const onRefresh = async () => {
        setRefreshing(true);
        await fetchProfile();
    };

    const handleLogout = () => {
        Alert.alert(
            "Logout",
            "Are you sure you want to logout?",
            [
                {
                    text: "Cancel",
                    style: "cancel"
                },
                {
                    text: "Logout",
                    style: "destructive",
                    onPress: async () => {
                        await SecureStore.deleteItemAsync("accessToken");
                        await SecureStore.deleteItemAsync("refreshToken");
                        await SecureStore.deleteItemAsync("userId");
                        await SecureStore.deleteItemAsync("userRole");

                        router.replace("/login");
                    }
                }
            ]
        );
    };

    if (loading) {
        return (
            <View style={styles.loadingContainer}>
                <ActivityIndicator size="large" color="#198754" />
                <Text style={styles.loadingText}>Loading profile...</Text>
            </View>
        );
    }

    if (!profile) {
        return (
            <View style={styles.loadingContainer}>
                <Ionicons
                    name="person-circle-outline"
                    size={65}
                    color="#94A3B8"
                />

                <Text style={styles.errorText}>
                    Profile information unavailable.
                </Text>

                <TouchableOpacity
                    style={styles.retryButton}
                    onPress={fetchProfile}
                >
                    <Text style={styles.retryText}>Try Again</Text>
                </TouchableOpacity>
            </View>
        );
    }

    return (
        <SafeAreaView style={styles.container}>
            <ScrollView
                showsVerticalScrollIndicator={false}
                refreshControl={
                    <RefreshControl
                        refreshing={refreshing}
                        onRefresh={onRefresh}
                        colors={["#198754"]}
                    />
                }
            >
                <View style={styles.header}>
                    <Text style={styles.headerTitle}>My Profile</Text>
                    <Text style={styles.headerSubtitle}>
                        Manage your driver account
                    </Text>
                </View>

                <View style={styles.profileCard}>
                    <View style={styles.avatar}>
                        <Ionicons
                            name="person"
                            size={45}
                            color="#198754"
                        />
                    </View>

                    <Text style={styles.name}>
                        {profile.fullName || profile.username}
                    </Text>

                    <Text style={styles.role}>
                        {profile.role}
                    </Text>

                    <View style={styles.badge}>
                        <View style={styles.statusDot} />
                        <Text style={styles.badgeText}>
                            Driver Account
                        </Text>
                    </View>
                </View>

                <View style={styles.section}>
                    <Text style={styles.sectionTitle}>
                        Personal Information
                    </Text>

                    <ProfileItem
                        icon="person-outline"
                        label="Username"
                        value={profile.username}
                    />

                    <ProfileItem
                        icon="mail-outline"
                        label="Email Address"
                        value={profile.email}
                    />

                    <ProfileItem
                        icon="call-outline"
                        label="Phone Number"
                        value={profile.phone}
                    />

                    <ProfileItem
                        icon="location-outline"
                        label="Address"
                        value={profile.address}
                    />
                </View>

                <View style={styles.section}>
                    <Text style={styles.sectionTitle}>
                        Account Information
                    </Text>

                    <ProfileItem
                        icon="card-outline"
                        label="Driver ID"
                        value={String(profile.driverId)}
                    />

                    <ProfileItem
                        icon="shield-checkmark-outline"
                        label="Account Role"
                        value={profile.role}
                    />
                </View>

                <View style={styles.section}>
                    <Text style={styles.sectionTitle}>
                        Account Settings
                    </Text>

                    <TouchableOpacity
                        style={styles.settingItem}
                        onPress={() => router.push("/change-password")}
                    >
                        <View style={styles.settingIcon}>
                            <Ionicons
                                name="lock-closed-outline"
                                size={21}
                                color="#198754"
                            />
                        </View>

                        <View style={styles.settingContent}>
                            <Text style={styles.settingTitle}>
                                Change Password
                            </Text>

                            <Text style={styles.settingSubtitle}>
                                Update your account password
                            </Text>
                        </View>

                        <Ionicons
                            name="chevron-forward"
                            size={20}
                            color="#94A3B8"
                        />
                    </TouchableOpacity>
                </View>

                <TouchableOpacity
                    style={styles.logoutButton}
                    onPress={handleLogout}
                >
                    <Ionicons
                        name="log-out-outline"
                        size={21}
                        color="#FFFFFF"
                    />

                    <Text style={styles.logoutText}>
                        Logout
                    </Text>
                </TouchableOpacity>

                <Text style={styles.footer}>
                    Enterprise Private-Car Transportation
                </Text>
            </ScrollView>
        </SafeAreaView>
    );
}

function ProfileItem({
    icon,
    label,
    value
}: {
    icon: keyof typeof Ionicons.glyphMap;
    label: string;
    value?: string | null;
}) {
    return (
        <View style={styles.infoItem}>
            <View style={styles.infoIcon}>
                <Ionicons
                    name={icon}
                    size={21}
                    color="#198754"
                />
            </View>

            <View style={styles.infoContent}>
                <Text style={styles.infoLabel}>
                    {label}
                </Text>

                <Text style={styles.infoValue}>
                    {value || "Not provided"}
                </Text>
            </View>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: "#F5F7FA"
    },
    loadingContainer: {
        flex: 1,
        justifyContent: "center",
        alignItems: "center",
        backgroundColor: "#F5F7FA"
    },
    loadingText: {
        marginTop: 12,
        color: "#64748B"
    },
    errorText: {
        marginTop: 12,
        color: "#64748B",
        fontSize: 15
    },
    retryButton: {
        backgroundColor: "#198754",
        paddingHorizontal: 25,
        paddingVertical: 12,
        borderRadius: 8,
        marginTop: 15
    },
    retryText: {
        color: "#FFFFFF",
        fontWeight: "600"
    },
    header: {
        padding: 22,
        paddingBottom: 15
    },
    headerTitle: {
        fontSize: 25,
        fontWeight: "bold",
        color: "#1E293B"
    },
    headerSubtitle: {
        fontSize: 14,
        color: "#64748B",
        marginTop: 5
    },
    profileCard: {
        backgroundColor: "#FFFFFF",
        marginHorizontal: 20,
        borderRadius: 16,
        padding: 25,
        alignItems: "center",
        elevation: 2
    },
    avatar: {
        width: 90,
        height: 90,
        borderRadius: 45,
        backgroundColor: "#DCFCE7",
        justifyContent: "center",
        alignItems: "center",
        marginBottom: 12
    },
    name: {
        fontSize: 21,
        fontWeight: "bold",
        color: "#1E293B"
    },
    role: {
        fontSize: 14,
        color: "#64748B",
        marginTop: 5
    },
    badge: {
        flexDirection: "row",
        alignItems: "center",
        backgroundColor: "#DCFCE7",
        paddingHorizontal: 12,
        paddingVertical: 6,
        borderRadius: 20,
        marginTop: 12
    },
    statusDot: {
        width: 7,
        height: 7,
        borderRadius: 4,
        backgroundColor: "#16A34A",
        marginRight: 7
    },
    badgeText: {
        color: "#15803D",
        fontSize: 12,
        fontWeight: "600"
    },
    section: {
        backgroundColor: "#FFFFFF",
        marginHorizontal: 20,
        marginTop: 18,
        padding: 18,
        borderRadius: 14,
        elevation: 1
    },
    sectionTitle: {
        fontSize: 16,
        fontWeight: "bold",
        color: "#1E293B",
        marginBottom: 10
    },
    infoItem: {
        flexDirection: "row",
        alignItems: "center",
        paddingVertical: 13,
        borderBottomWidth: 1,
        borderBottomColor: "#F1F5F9"
    },
    infoIcon: {
        width: 40,
        height: 40,
        borderRadius: 10,
        backgroundColor: "#DCFCE7",
        justifyContent: "center",
        alignItems: "center",
        marginRight: 12
    },
    infoContent: {
        flex: 1
    },
    infoLabel: {
        fontSize: 12,
        color: "#64748B"
    },
    infoValue: {
        fontSize: 14,
        fontWeight: "600",
        color: "#1E293B",
        marginTop: 4
    },
    settingItem: {
        flexDirection: "row",
        alignItems: "center",
        paddingVertical: 12
    },
    settingIcon: {
        width: 40,
        height: 40,
        borderRadius: 10,
        backgroundColor: "#DCFCE7",
        justifyContent: "center",
        alignItems: "center",
        marginRight: 12
    },
    settingContent: {
        flex: 1
    },
    settingTitle: {
        fontSize: 14,
        fontWeight: "600",
        color: "#1E293B"
    },
    settingSubtitle: {
        fontSize: 12,
        color: "#64748B",
        marginTop: 4
    },
    logoutButton: {
        flexDirection: "row",
        backgroundColor: "#DC2626",
        marginHorizontal: 20,
        marginTop: 22,
        padding: 15,
        borderRadius: 10,
        justifyContent: "center",
        alignItems: "center"
    },
    logoutText: {
        color: "#FFFFFF",
        fontSize: 15,
        fontWeight: "bold",
        marginLeft: 9
    },
    footer: {
        textAlign: "center",
        color: "#94A3B8",
        fontSize: 12,
        marginTop: 22,
        marginBottom: 25
    }
});