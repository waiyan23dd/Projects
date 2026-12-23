import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import * as SecureStore from "expo-secure-store";
import { useState } from "react";

import {
    ActivityIndicator,
    Alert,
    KeyboardAvoidingView,
    Platform,
    ScrollView,
    StyleSheet,
    Text,
    TextInput,
    TouchableOpacity,
    View
} from "react-native";

import api from "../api/axiosClient";

export default function ChangePasswordScreen() {

    const [currentPassword, setCurrentPassword] = useState("");
    const [newPassword, setNewPassword] = useState("");
    const [confirmPassword, setConfirmPassword] = useState("");

    const [showCurrent, setShowCurrent] = useState(false);
    const [showNew, setShowNew] = useState(false);
    const [showConfirm, setShowConfirm] = useState(false);

    const [loading, setLoading] = useState(false);

    const handleChangePassword = async () => {

        if (!currentPassword || !newPassword || !confirmPassword) {
            Alert.alert("Validation Error", "Please fill in all fields.");
            return;
        }

        if (newPassword.length < 8) {
            Alert.alert(
                "Invalid Password",
                "New password must contain at least 8 characters."
            );
            return;
        }

        if (newPassword !== confirmPassword) {
            Alert.alert(
                "Password Mismatch",
                "New password and confirmation do not match."
            );
            return;
        }

        if (currentPassword === newPassword) {
            Alert.alert(
                "Invalid Password",
                "New password must be different from current password."
            );
            return;
        }

        try {
            setLoading(true);

            const token = await SecureStore.getItemAsync("accessToken");

            if (!token) {
                router.replace("/login");
                return;
            }

            const response = await api.put(
                "/driver/change-password",
                {
                    currentPassword,
                    newPassword,
                    confirmPassword
                },
                {
                    headers: {
                        Authorization: `Bearer ${token}`
                    }
                }
            );

            Alert.alert(
                "Success",
                response.data.message || "Password changed successfully.",
                [
                    {
                        text: "OK",
                        onPress: () => router.back()
                    }
                ]
            );

            setCurrentPassword("");
            setNewPassword("");
            setConfirmPassword("");

        } catch (error: any) {

            console.log(
                "Change password error:",
                error.response?.data || error.message
            );

            if (error.response?.status === 401) {
                await SecureStore.deleteItemAsync("accessToken");
                router.replace("/login");
                return;
            }

            Alert.alert(
                "Failed",
                error.response?.data?.message ||
                "Unable to change password. Please try again."
            );

        } finally {
            setLoading(false);
        }
    };

    return (
        <KeyboardAvoidingView
            style={styles.container}
            behavior={Platform.OS === "ios" ? "padding" : undefined}
        >
            <ScrollView
                contentContainerStyle={styles.scrollContent}
                keyboardShouldPersistTaps="handled"
                showsVerticalScrollIndicator={false}
            >
                <View style={styles.header}>
                    <TouchableOpacity
                        style={styles.backButton}
                        onPress={() => router.back()}
                    >
                        <Ionicons
                            name="arrow-back"
                            size={23}
                            color="#1E293B"
                        />
                    </TouchableOpacity>

                    <Text style={styles.headerTitle}>
                        Change Password
                    </Text>

                    <Text style={styles.headerSubtitle}>
                        Keep your account secure with a strong password.
                    </Text>
                </View>

                <View style={styles.iconContainer}>
                    <Ionicons
                        name="lock-closed"
                        size={38}
                        color="#198754"
                    />
                </View>

                <View style={styles.form}>
                    <Text style={styles.label}>Current Password</Text>

                    <View style={styles.inputContainer}>
                        <Ionicons
                            name="lock-closed-outline"
                            size={20}
                            color="#64748B"
                        />

                        <TextInput
                            style={styles.input}
                            placeholder="Enter current password"
                            value={currentPassword}
                            onChangeText={setCurrentPassword}
                            secureTextEntry={!showCurrent}
                            autoCapitalize="none"
                        />

                        <TouchableOpacity
                            onPress={() => setShowCurrent(!showCurrent)}
                        >
                            <Ionicons
                                name={showCurrent ? "eye-off-outline" : "eye-outline"}
                                size={21}
                                color="#64748B"
                            />
                        </TouchableOpacity>
                    </View>

                    <Text style={styles.label}>New Password</Text>

                    <View style={styles.inputContainer}>
                        <Ionicons
                            name="lock-closed-outline"
                            size={20}
                            color="#64748B"
                        />

                        <TextInput
                            style={styles.input}
                            placeholder="Enter new password"
                            value={newPassword}
                            onChangeText={setNewPassword}
                            secureTextEntry={!showNew}
                            autoCapitalize="none"
                        />

                        <TouchableOpacity
                            onPress={() => setShowNew(!showNew)}
                        >
                            <Ionicons
                                name={showNew ? "eye-off-outline" : "eye-outline"}
                                size={21}
                                color="#64748B"
                            />
                        </TouchableOpacity>
                    </View>

                    <Text style={styles.label}>Confirm New Password</Text>

                    <View style={styles.inputContainer}>
                        <Ionicons
                            name="lock-closed-outline"
                            size={20}
                            color="#64748B"
                        />

                        <TextInput
                            style={styles.input}
                            placeholder="Confirm new password"
                            value={confirmPassword}
                            onChangeText={setConfirmPassword}
                            secureTextEntry={!showConfirm}
                            autoCapitalize="none"
                        />

                        <TouchableOpacity
                            onPress={() => setShowConfirm(!showConfirm)}
                        >
                            <Ionicons
                                name={showConfirm ? "eye-off-outline" : "eye-outline"}
                                size={21}
                                color="#64748B"
                            />
                        </TouchableOpacity>
                    </View>

                    <View style={styles.passwordHint}>
                        <Ionicons
                            name="information-circle-outline"
                            size={18}
                            color="#64748B"
                        />

                        <Text style={styles.hintText}>
                            Your new password must contain at least 8 characters.
                        </Text>
                    </View>

                    <TouchableOpacity
                        style={[
                            styles.submitButton,
                            loading && styles.disabledButton
                        ]}
                        onPress={handleChangePassword}
                        disabled={loading}
                    >
                        {loading ? (
                            <ActivityIndicator color="#FFFFFF" />
                        ) : (
                            <>
                                <Ionicons
                                    name="checkmark-circle-outline"
                                    size={21}
                                    color="#FFFFFF"
                                />

                                <Text style={styles.submitText}>
                                    Update Password
                                </Text>
                            </>
                        )}
                    </TouchableOpacity>
                </View>

                <Text style={styles.footer}>
                    Enterprise Private-Car Transportation
                </Text>
            </ScrollView>
        </KeyboardAvoidingView>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: "#F5F7FA"
    },
    scrollContent: {
        flexGrow: 1,
        paddingBottom: 25
    },
    header: {
        paddingHorizontal: 22,
        paddingTop: 25
    },
    backButton: {
        width: 42,
        height: 42,
        borderRadius: 12,
        backgroundColor: "#FFFFFF",
        justifyContent: "center",
        alignItems: "center",
        marginBottom: 22
    },
    headerTitle: {
        fontSize: 25,
        fontWeight: "bold",
        color: "#1E293B"
    },
    headerSubtitle: {
        fontSize: 14,
        color: "#64748B",
        marginTop: 7,
        lineHeight: 21
    },
    iconContainer: {
        width: 85,
        height: 85,
        borderRadius: 25,
        backgroundColor: "#DCFCE7",
        justifyContent: "center",
        alignItems: "center",
        alignSelf: "center",
        marginTop: 30,
        marginBottom: 25
    },
    form: {
        backgroundColor: "#FFFFFF",
        marginHorizontal: 20,
        padding: 20,
        borderRadius: 16,
        elevation: 2
    },
    label: {
        fontSize: 14,
        fontWeight: "600",
        color: "#334155",
        marginBottom: 9,
        marginTop: 17
    },
    inputContainer: {
        flexDirection: "row",
        alignItems: "center",
        borderWidth: 1,
        borderColor: "#E2E8F0",
        borderRadius: 10,
        paddingHorizontal: 13,
        height: 52,
        backgroundColor: "#FFFFFF"
    },
    input: {
        flex: 1,
        marginLeft: 10,
        fontSize: 14,
        color: "#1E293B"
    },
    passwordHint: {
        flexDirection: "row",
        alignItems: "center",
        marginTop: 18
    },
    hintText: {
        flex: 1,
        marginLeft: 7,
        fontSize: 12,
        color: "#64748B",
        lineHeight: 18
    },
    submitButton: {
        flexDirection: "row",
        height: 52,
        backgroundColor: "#198754",
        borderRadius: 10,
        justifyContent: "center",
        alignItems: "center",
        marginTop: 25
    },
    disabledButton: {
        opacity: 0.6
    },
    submitText: {
        color: "#FFFFFF",
        fontSize: 15,
        fontWeight: "bold",
        marginLeft: 9
    },
    footer: {
        textAlign: "center",
        color: "#94A3B8",
        fontSize: 12,
        marginTop: 30
    }
});