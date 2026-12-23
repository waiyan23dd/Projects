import React from "react";

import {
    View,
    Text,
    StyleSheet
} from "react-native";

import { Ionicons } from "@expo/vector-icons";

const SummaryCard = ({ title, value, icon, color }) => {

    return (
        <View style={styles.card}>

            <View style={[
                styles.iconContainer,
                { backgroundColor: color + "20" }
            ]}>
                <Ionicons
                    name={icon}
                    size={24}
                    color={color}
                />
            </View>

            <Text style={styles.value}>{value}</Text>

            <Text style={styles.title}>{title}</Text>

        </View>
    );
};

const styles = StyleSheet.create({
    card: {
        backgroundColor: "#fff",
        width: "48%",
        padding: 16,
        borderRadius: 15,
        marginBottom: 12,
        elevation: 2
    },
    iconContainer: {
        width: 45,
        height: 45,
        borderRadius: 12,
        alignItems: "center",
        justifyContent: "center"
    },
    value: {
        fontSize: 25,
        fontWeight: "bold",
        color: "#1E293B",
        marginTop: 15
    },
    title: {
        fontSize: 12,
        color: "#64748B",
        marginTop: 5
    }
});

export default SummaryCard;