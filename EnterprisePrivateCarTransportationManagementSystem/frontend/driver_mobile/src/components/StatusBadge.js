import { StyleSheet, Text, View } from "react-native";

const StatusBadge = ({ status }) => {

    const statusColors = {
        SCHEDULED: {
            background: "#FEF3C7",
            text: "#B45309"
        },
        IN_PROGRESS: {
            background: "#DBEAFE",
            text: "#1D4ED8"
        },
        COMPLETED: {
            background: "#DCFCE7",
            text: "#15803D"
        },
        CANCELLED: {
            background: "#FEE2E2",
            text: "#DC2626"
        }
    };

    const colors = statusColors[status] || statusColors.SCHEDULED;

    return (
        <View style={[
            styles.badge,
            { backgroundColor: colors.background }
        ]}>
            <Text style={[
                styles.text,
                { color: colors.text }
            ]}>
                {status.replace("_", " ")}
            </Text>
        </View>
    );
};

const styles = StyleSheet.create({
    badge: {
        paddingHorizontal: 12,
        paddingVertical: 7,
        borderRadius: 20
    },
    text: {
        fontSize: 11,
        fontWeight: "bold"
    }
});

export default StatusBadge;