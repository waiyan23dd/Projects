import { router } from "expo-router";
import { useEffect } from "react";
import { StyleSheet, Text, View } from "react-native";

export default function HomeScreen() {

    useEffect(() => {
        const timer = setTimeout(() => {
            router.replace("/login");
        }, 2000);

        return () => clearTimeout(timer);
    }, []);

    return (
        <View style={styles.container}>
            <Text style={styles.title}>Driver Mobile App</Text>

            <Text style={styles.subtitle}>
                Enterprise Private-Car Transportation
            </Text>

            <Text style={styles.message}>Welcome, Driver!</Text>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        justifyContent: "center",
        alignItems: "center",
        backgroundColor: "#f8f9fa",
        padding: 20,
    },
    title: {
        fontSize: 26,
        fontWeight: "bold",
        color: "#198754",
    },
    subtitle: {
        fontSize: 14,
        color: "#666",
        marginTop: 10,
        textAlign: "center",
    },
    message: {
        fontSize: 20,
        marginTop: 30,
        fontWeight: "600",
    },
});