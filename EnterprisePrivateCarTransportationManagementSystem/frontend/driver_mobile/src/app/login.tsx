import {
    ActivityIndicator,
    Alert,
    StyleSheet,
    Text,
    TextInput,
    TouchableOpacity,
    View,
} from "react-native";

import { router } from "expo-router";
import * as SecureStore from "expo-secure-store";
import { useEffect, useState } from "react";
import api from "../api/axiosClient";

export default function LoginScreen() {

    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [loading, setLoading] = useState(false);
    useEffect(() => {
        const clearOldTokens = async () => {
            await SecureStore.deleteItemAsync("accessToken");
            await SecureStore.deleteItemAsync("refreshToken");

            console.log("Old tokens cleared");
        };

        clearOldTokens();
    }, []);
    const handleLogin = async () => {

        if (!email.trim() || !password) {
            Alert.alert("Validation Error", "Please enter email and password.");
            return;
        }

        try {
            setLoading(true);

            const response = await api.post("/auth/login", {
                email: email.trim(),
                password: password,
            });

            const data = response.data;

            console.log("Login response:", data);

            if (data.role !== "DRIVER") {
                Alert.alert(
                    "Access Denied",
                    "Only driver accounts can access this application."
                );
                return;
            }

            await SecureStore.setItemAsync("accessToken", data.token);
            await SecureStore.setItemAsync("userId", String(data.userId));
            await SecureStore.setItemAsync("userRole", data.role);

            Alert.alert(
                "Login Successful",
                "Welcome to Driver Mobile App!",
                [
                    {
                        text: "Continue",
                        onPress: () => {
                            router.replace("/(tabs)/dashboard");
                        },
                    },
                ]
            );

        } catch (error: any) {

            console.log("Login error:", error);
            console.log("Server error:", error.response?.data);

            Alert.alert(
                "Login Failed",
                error.response?.data?.msg ||
                "Unable to connect to the server. Please try again."
            );

        } finally {
            setLoading(false);
        }
    };

    return (
        <View style={styles.container}>

            <Text style={styles.title}>Driver Login</Text>

            <Text style={styles.subtitle}>
                Sign in to your driver account
            </Text>

            <Text style={styles.label}>Email Address</Text>

            <TextInput
                style={styles.input}
                placeholder="Enter your email"
                value={email}
                onChangeText={setEmail}
                keyboardType="email-address"
                autoCapitalize="none"
                autoCorrect={false}
            />

            <Text style={styles.label}>Password</Text>

            <TextInput
                style={styles.input}
                placeholder="Enter your password"
                value={password}
                onChangeText={setPassword}
                secureTextEntry
            />

            <TouchableOpacity
                style={[
                    styles.button,
                    loading && styles.disabledButton,
                ]}
                onPress={handleLogin}
                disabled={loading}
            >
                {loading ? (
                    <ActivityIndicator color="#FFFFFF" />
                ) : (
                    <Text style={styles.buttonText}>Login</Text>
                )}
            </TouchableOpacity>

            <Text style={styles.footer}>
                Enterprise Private-Car Transportation
            </Text>

        </View>
    );
}

const styles = StyleSheet.create({

    container: {
        flex: 1,
        justifyContent: "center",
        padding: 25,
        backgroundColor: "#F5F7FA",
    },

    title: {
        fontSize: 29,
        fontWeight: "bold",
        color: "#198754",
        textAlign: "center",
    },

    subtitle: {
        fontSize: 14,
        color: "#64748B",
        textAlign: "center",
        marginTop: 10,
        marginBottom: 35,
    },

    label: {
        fontSize: 14,
        fontWeight: "600",
        color: "#334155",
        marginBottom: 8,
    },

    input: {
        backgroundColor: "#FFFFFF",
        borderWidth: 1,
        borderColor: "#E2E8F0",
        borderRadius: 10,
        padding: 15,
        marginBottom: 20,
        fontSize: 15,
    },

    button: {
        backgroundColor: "#198754",
        padding: 16,
        borderRadius: 10,
        alignItems: "center",
        marginTop: 10,
    },

    disabledButton: {
        opacity: 0.7,
    },

    buttonText: {
        color: "#FFFFFF",
        fontSize: 16,
        fontWeight: "bold",
    },

    footer: {
        textAlign: "center",
        color: "#94A3B8",
        fontSize: 12,
        marginTop: 30,
    },

});