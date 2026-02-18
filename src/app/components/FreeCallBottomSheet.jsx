import React from "react";
import { View, Text, TouchableOpacity, StyleSheet } from "react-native";

const FreeCallBottomSheet = ({ closeBottomSheet }) => {
  return (
    <View style={styles.container}>
      <View style={styles.content}>
        <Text style={styles.title}>Free Consultation Alert</Text>
        <Text style={styles.message}>
          Thank you for providing a free consultation to this patient for their
          first call. While this call won't be compensated, it will
          significantly boost your visibility and ranking on our platform.
          Please note that all future calls from this patient will be paid
          consultations.
        </Text>
      </View>

      <TouchableOpacity
        style={styles.button}
        onPress={closeBottomSheet}
        activeOpacity={0.8}
      >
        <Text style={styles.buttonText}>Okay</Text>
      </TouchableOpacity>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    paddingHorizontal: 20,
    paddingTop: 24,
    paddingBottom: 32,
    backgroundColor: "#fff",
  },
  content: {
    flex: 1,
    justifyContent: "center",
  },
  title: {
    fontSize: 22,
    fontWeight: "700",
    color: "#1a1a1a",
    marginBottom: 16,
    textAlign: "center",
  },
  message: {
    fontSize: 15,
    lineHeight: 22,
    color: "#4a4a4a",
    textAlign: "center",
    paddingHorizontal: 8,
  },
  button: {
    backgroundColor: "#ff8c42",
    paddingVertical: 16,
    borderRadius: 12,
    alignItems: "center",
    shadowColor: "#ff8c42",
    shadowOffset: {
      width: 0,
      height: 4,
    },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 6,
    marginTop: 20,
  },
  buttonText: {
    color: "#fff",
    fontSize: 17,
    fontWeight: "600",
    letterSpacing: 0.5,
  },
});

export default FreeCallBottomSheet;
