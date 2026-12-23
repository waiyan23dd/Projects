import { StyleSheet, Text, View } from "react-native";

export default function HistoryScreen() {
    return (
        <View style={styles.container}>
            <Text style={styles.title}>Trip History</Text>
            <Text style={styles.subtitle}>View your completed trips here.</Text>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: "#F5F7FA",
        padding: 20,
        justifyContent: "center",
        alignItems: "center"
    },
    title: {
        fontSize: 24,
        fontWeight: "bold",
        color: "#1E293B"
    },
    subtitle: {
        fontSize: 14,
        color: "#64748B",
        marginTop: 8
    }
});