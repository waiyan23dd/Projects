
import {
    ActivityIndicator,
    StyleSheet,
    Text,
    TouchableOpacity
} from "react-native";

const CustomButton = ({
    title,
    onPress,
    color = "#198754",
    loading = false
}) => {

    return (
        <TouchableOpacity
            style={[styles.button, { backgroundColor: color }]}
            onPress={onPress}
            disabled={loading}
        >
            {loading ? (
                <ActivityIndicator color="#fff" />
            ) : (
                <Text style={styles.text}>{title}</Text>
            )}
        </TouchableOpacity>
    );
};

const styles = StyleSheet.create({
    button: {
        padding: 16,
        borderRadius: 12,
        alignItems: "center",
        marginVertical: 8
    },
    text: {
        color: "#fff",
        fontSize: 15,
        fontWeight: "bold"
    }
});

export default CustomButton;