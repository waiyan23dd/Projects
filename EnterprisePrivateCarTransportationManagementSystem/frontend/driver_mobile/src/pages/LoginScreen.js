import { useState } from "react";

import {
    Alert,
    StyleSheet,
    Text,
    View
} from "react-native";

import { Ionicons } from "@expo/vector-icons";

import CustomButton from "../components/CustomButton";

import {
    TextInput
} from "react-native";

const LoginScreen = ({ navigation }) => {

    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");

    const handleLogin = () => {

        if (!email || !password) {
            Alert.alert("Error", "Please enter your login information");
            return;
        }

        navigation.replace("MainTabs");

    };

    return (
        <View style={styles.container}>

            <View style={styles.logoContainer}>

                <View style={styles.logo}>
                    <Ionicons
                        name="car-sport"
                        size={45}
                        color="#fff"
                    />
                </View>

                <Text style={styles.brand}>
                    DRIVE MANAGEMENT
                </Text>

                <Text style={styles.subtitle}>
                    Driver Mobile Application
                </Text>

            </View>

            <Text style={styles.title}>
                Welcome Back
            </Text>

            <Text style={styles.description}>
                Sign in to manage your assigned trips.
            </Text>

            <Text style={styles.label}>Email Address</Text>

            <TextInput
                style={styles.input}
                placeholder="Enter your email"
                value={email}
                onChangeText={setEmail}
                keyboardType="email-address"
                autoCapitalize="none"
            />

            <Text style={styles.label}>Password</Text>

            <TextInput
                style={styles.input}
                placeholder="Enter your password"
                value={password}
                onChangeText={setPassword}
                secureTextEntry
            />

            <CustomButton
                title="Sign In"
                onPress={handleLogin}
            />

            <Text style={styles.footer}>
                Enterprise Small-Car Transportation System
            </Text>

        </View>
    );
};

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: "#F5F7FA",
        justifyContent: "center",
        padding: 25
    },
    logoContainer: {
        alignItems: "center",
        marginBottom: 45
    },
    logo: {
        backgroundColor: "#198754",
        width: 85,
        height: 85,
        borderRadius: 25,
        justifyContent: "center",
        alignItems: "center",
        marginBottom: 15
    },
    brand: {
        fontSize: 18,
        fontWeight: "bold",
        color: "#198754"
    },
    subtitle: {
        color: "#64748B",
        marginTop: 5
    },
    title: {
        fontSize: 28,
        fontWeight: "bold",
        color: "#1E293B"
    },
    description: {
        color: "#64748B",
        marginTop: 8,
        marginBottom: 25
    },
    label: {
        fontWeight: "600",
        marginBottom: 8,
        color: "#334155"
    },
    input: {
        backgroundColor: "#fff",
        padding: 16,
        borderRadius: 12,
        marginBottom: 18,
        borderWidth: 1,
        borderColor: "#E2E8F0"
    },
    footer: {
        textAlign: "center",
        color: "#94A3B8",
        fontSize: 11,
        marginTop: 30
    }
});

export default LoginScreen;