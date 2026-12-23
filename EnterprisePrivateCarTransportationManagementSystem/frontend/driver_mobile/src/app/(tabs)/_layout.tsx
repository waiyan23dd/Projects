import { Ionicons } from "@expo/vector-icons";
import { Tabs } from "expo-router";

export default function TabLayout() {
    return (
        <Tabs
            screenOptions={{
                headerShown: false,
                tabBarActiveTintColor: "#198754",
                tabBarInactiveTintColor: "#64748B",
                tabBarStyle: {
                    height: 65,
                    paddingBottom: 8,
                    paddingTop: 8,
                    backgroundColor: "#FFFFFF",
                    borderTopWidth: 1,
                    borderTopColor: "#E2E8F0",
                    elevation: 10
                },
                tabBarLabelStyle: {
                    fontSize: 11,
                    fontWeight: "600"
                }
            }}
        >
            <Tabs.Screen
                name="dashboard"
                options={{
                    title: "Home",
                    tabBarIcon: ({ color, size }) => (
                        <Ionicons name="home-outline" size={size} color={String(color)} />
                    )
                }}
            />

            <Tabs.Screen
                name="trips"
                options={{
                    title: "My Trips",
                    tabBarIcon: ({ color, size }) => (
                        <Ionicons name="car-outline" size={size} color={String(color)} />
                    )
                }}
            />

            <Tabs.Screen
                name="history"
                options={{
                    title: "History",
                    tabBarIcon: ({ color, size }) => (
                        <Ionicons name="time-outline" size={size} color={String(color)} />
                    )
                }}
            />

            <Tabs.Screen
                name="profile"
                options={{
                    title: "Profile",
                    tabBarIcon: ({ color, size }) => (
                        <Ionicons name="person-outline" size={size} color={String(color)} />
                    )
                }}
            />
        </Tabs>
    );
}