import React, { useCallback, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Linking,
  Alert,
  ScrollView,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { auth, db } from "../../../FirebaseConfig";
import { useAuthStore } from "../../zustand/authStore";
import { doc, serverTimestamp, updateDoc } from "firebase/firestore";

const AccountDisabledScreen = () => {
  const user = useAuthStore((state) => state.user);
  const removeUser = useAuthStore((state) => state.removeUser);

  const userId = user?.uid;
  const [signingOut, setSigningOut] = useState(false);

  const handleSignOut = useCallback(async () => {
    const currentUserId = userId || auth?.currentUser?.uid;
    setSigningOut(true);

    try {
      if (currentUserId && !!user.isAvailable) {
        // Update the isAvailable flag to false before signing out
        const userRef = doc(db, "users", currentUserId);
        await updateDoc(userRef, {
          isAvailable: false,
          isOnCall: false,
          lastOnline: serverTimestamp(),
        });
        console.log("✅ User availability set to false before sign out");
      }

      // Now sign out
      await auth.signOut();
      removeUser();
    } catch (error) {
      console.error("Error signing out:", error);
    } finally {
      setSigningOut(false);
    }
  }, [userId]);

  const handleContactEmail = () => {
    const email = "qibocare@gmail.com";
    const subject = "Account Disabled - Assistance Required";
    const body =
      "Hello Qibo Care team,\n\nMy account has been disabled and I would like to request assistance.\n\nThank you.";

    const mailtoUrl = `mailto:${email}?subject=${encodeURIComponent(
      subject
    )}&body=${encodeURIComponent(body)}`;

    Linking.openURL(mailtoUrl).catch(() => {
      Alert.alert(
        "Error",
        "Could not open email client. Please email us directly at qibocare@gmail.com"
      );
    });
  };

  const confirmLogout = () => {
    Alert.alert("Confirm Logout", "Are you sure you want to logout?", [
      {
        text: "Cancel",
        style: "cancel",
      },
      {
        text: "Logout",
        style: "destructive",
        onPress: handleLogout,
      },
    ]);
  };

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <View style={styles.content}>
        {/* Header Icon */}
        <View style={styles.iconContainer}>
          <Ionicons name="lock-closed" size={80} color="#FE0134" />
        </View>

        {/* Main Message */}
        <Text style={styles.title}>Account Temporarily Disabled</Text>

        <Text style={styles.message}>
          Your account has been temporarily disabled. This may be due to
          security reasons, policy violations, or required maintenance.
        </Text>

        {/* Instructions */}
        <View style={styles.infoContainer}>
          <Text style={styles.infoText}>
            Please try checking back later. If you believe this is an error,
            feel free to contact our support team.
          </Text>
        </View>

        {/* Contact Information */}
        <TouchableOpacity
          style={styles.contactButton}
          onPress={handleContactEmail}
        >
          <Ionicons name="mail" size={20} color="#000" />
          <Text style={styles.contactButtonText}>Contact Support</Text>
        </TouchableOpacity>

        {/* Logout Button */}
        <TouchableOpacity style={styles.logoutButton} onPress={handleSignOut}>
          <Text style={styles.logoutButtonText}>
            {" "}
            {signingOut ? "Logging Out..." : "Logout"}
          </Text>
        </TouchableOpacity>

        {/* Additional Help Text */}
        <Text style={styles.helpText}>
          We apologize for any inconvenience. Our team will review your account
          and restore access as soon as possible.
        </Text>
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flexGrow: 1,
    backgroundColor: "#F8F9FA",
  },
  content: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    padding: 24,
    paddingTop: 60,
  },
  iconContainer: {
    backgroundColor: "#FFF",
    padding: 20,
    borderRadius: 60,
    marginBottom: 30,
    shadowColor: "#000",
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.1,
    shadowRadius: 3.84,
    elevation: 5,
  },
  title: {
    fontSize: 24,
    fontWeight: "bold",
    textAlign: "center",
    color: "#2D3436",
    marginBottom: 16,
  },
  message: {
    fontSize: 16,
    textAlign: "center",
    color: "#636E72",
    lineHeight: 22,
    marginBottom: 24,
  },
  infoContainer: {
    backgroundColor: "#E3F2FD",
    padding: 16,
    borderRadius: 12,
    marginBottom: 24,
    width: "100%",
  },
  infoText: {
    fontSize: 14,
    textAlign: "center",
    color: "#1976D2",
    lineHeight: 20,
  },
  contactButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#FFF",
    padding: 16,
    borderRadius: 12,
    marginBottom: 24,
    width: "100%",
    borderWidth: 1,
    borderColor: "#4ECDC4",
    shadowColor: "#000",
    shadowOffset: {
      width: 0,
      height: 1,
    },
    shadowOpacity: 0.1,
    shadowRadius: 2.22,
    elevation: 3,
  },
  contactButtonText: {
    fontSize: 16,
    fontWeight: "600",
    color: "#000",
    marginLeft: 12,
    textAlign: "center",
  },
  logoutButton: {
    backgroundColor: "#ef4444",
    paddingVertical: 16,
    paddingHorizontal: 32,
    borderRadius: 12,
    width: "100%",
    alignItems: "center",
    shadowColor: "#000",
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
    elevation: 5,
    marginBottom: 24,
  },
  logoutButtonText: {
    fontSize: 18,
    fontWeight: "bold",
    color: "#FFF",
  },
  helpText: {
    fontSize: 14,
    textAlign: "center",
    color: "#636E72",
    lineHeight: 20,
    fontStyle: "italic",
  },
});

export default AccountDisabledScreen;
