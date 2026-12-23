
import {
    Alert,
    StyleSheet,
    Text,
    TouchableOpacity,
    View
} from "react-native";

import { Ionicons } from "@expo/vector-icons";

import { driverData } from "../data/dummyData";

const ProfileScreen = ({ navigation }) => {

    const handleLogout = () => {

        Alert.alert(
            "Logout",
            "Are you sure you want to logout?",
            [
                { text: "Cancel", style: "cancel" },
                {
                    text: "Logout",
                    onPress: () => navigation.getParent()
                        ?.getParent()
                        ?.reset({
                            index: 0,
                            routes: [{ name: "Login" }]
                        })
                }
            ]
        );

    };

    return (
        <View style={styles.container}>

            <View style={styles.profileHeader}>

                <View style={styles.avatar}>
                    <Ionicons
                        name="person"
                        size={45}
                        color="#198754"
                    />
                </View>

                <Text style={styles.name}>
                    {driverData.fullName}
                </Text>

                <Text style={styles.role}>
                    DRIVER
                </Text>

            </View>

            <View style={styles.card}>

                <ProfileItem
                    icon="mail-outline"
                    title="Email"
                    value={driverData.email}
                />

                <ProfileItem
                    icon="call-outline"
                    title="Phone"
                    value={driverData.phoneNumber}
                />

                <ProfileItem
                    icon="card-outline"
                    title="License Number"
                    value={driverData.licenseNumber}
                />

                <ProfileItem
                    icon="car-outline"
                    title="Vehicle Number"
                    value={driverData.vehicleNumber}
                />

                <ProfileItem
                    icon="checkmark-circle-outline"
                    title="Driver Status"
                    value={driverData.status}
                />

            </View>

            <TouchableOpacity
                style={styles.logout}
                onPress={handleLogout}
            >

                <Ionicons
                    name="log-out-outline"
                    size={22}
                    color="#DC2626"
                />

                <Text style={styles.logoutText}>
                    Logout
                </Text>

            </TouchableOpacity>

        </View>
    );
};

const ProfileItem = ({ icon, title, value }) => {

    return (
        <View style={styles.item}>

            <Ionicons
                name={icon}
                size={22}
                color="#198754"
            />

            <View style={styles.itemContent}>

                <Text style={styles.itemTitle}>{title}</Text>

                <Text style={styles.itemValue}>{value}</Text>

            </View>

        </View>
    );
};

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: "#F5F7FA",
        padding: 18
    },
    profileHeader: {
        alignItems: "center",
        marginVertical: 25
    },
    avatar: {
        width: 95,
        height: 95,
        borderRadius: 50,
        backgroundColor: "#DCFCE7",
        alignItems: "center",
        justifyContent: "center"
    },
    name: {
        fontSize: 22,
        fontWeight: "bold",
        color: "#1E293B",
        marginTop: 15
    },
    role: {
        color: "#198754",
        fontWeight: "bold",
        marginTop: 5
    },
    card: {
        backgroundColor: "#fff",
        borderRadius: 15,
        padding: 18
    },
    item: {
        flexDirection: "row",
        alignItems: "center",
        paddingVertical: 15,
        borderBottomWidth: 1,
        borderBottomColor: "#F1F5F9"
    },
    itemContent: {
        marginLeft: 15
    },
    itemTitle: {
        fontSize: 12,
        color: "#64748B"
    },
    itemValue: {
        fontSize: 14,
        color: "#1E293B",
        fontWeight: "600",
        marginTop: 4
    },
    logout: {
        flexDirection: "row",
        backgroundColor: "#FEE2E2",
        padding: 16,
        borderRadius: 12,
        justifyContent: "center",
        alignItems: "center",
        marginTop: 25
    },
    logoutText: {
        color: "#DC2626",
        fontWeight: "bold",
        marginLeft: 10
    }
});

export default ProfileScreen;