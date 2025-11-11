import * as React from "react";
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  Text,
  TextInput,
  TouchableOpacity,
  View,
  StatusBar,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { Link, useRouter, useLocalSearchParams } from "expo-router";
import {
  createUserWithEmailAndPassword,
  sendEmailVerification,
} from "firebase/auth";
import { auth, db } from "../../../FirebaseConfig";
import { doc, serverTimestamp, setDoc } from "firebase/firestore";
import { SafeAreaView } from "react-native-safe-area-context";

export default function SignUpScreen() {
  const router = useRouter();
  const { role } = useLocalSearchParams(); // Get role from URL params

  const [emailAddress, setEmailAddress] = React.useState("");
  const [password, setPassword] = React.useState("");
  const [confirmPassword, setConfirmPassword] = React.useState("");
  const [showPassword, setShowPassword] = React.useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = React.useState(false);
  const [loading, setLoading] = React.useState(false);

  const validateEmail = (email) => {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
  };

  const validatePassword = (password) => {
    return password.length >= 6; // Firebase minimum requirement
  };

  const onSignUpPress = async () => {
    if (!emailAddress || !password || !confirmPassword) {
      alert("Please fill all fields.");
      return;
    }

    if (!validateEmail(emailAddress)) {
      alert("Please enter a valid email address.");
      return;
    }

    if (!validatePassword(password)) {
      alert("Password must be at least 6 characters long.");
      return;
    }

    if (password !== confirmPassword) {
      alert("Passwords do not match.");
      return;
    }

    if (!role || !["doctor", "nurse"].includes(role)) {
      alert("Invalid role selected.");
      return;
    }

    setLoading(true);
    try {
      const userCredential = await createUserWithEmailAndPassword(
        auth,
        emailAddress.trim(),
        password
      );

      const user = userCredential.user;

      await sendEmailVerification(user);

      // Store user profile in Firestore with role
      await setDoc(doc(db, "users", user.uid), {
        uid: user.uid,
        email: emailAddress.trim().toLowerCase(),
        role: role, // Store the selected role
        isProfileComplete: false, // Profile is not complete yet
        emailVerified: user.emailVerified,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      // The layout will handle routing based on role and profile completion
      await auth.signOut();
      alert("Account created! Please check your email to verify your account.");
      router.replace("/sign-in");
    } catch (err) {
      console.error("Error signing up: ", err);
      let errorMessage = "Failed to create account.";

      if (err.code === "auth/email-already-in-use") {
        errorMessage =
          "This email is already registered. Please use a different email or sign in.";
      } else if (err.code === "auth/weak-password") {
        errorMessage =
          "Password is too weak. Please choose a stronger password.";
      } else if (err.code === "auth/invalid-email") {
        errorMessage = "Please enter a valid email address.";
      }

      alert(errorMessage);
    } finally {
      setLoading(false);
    }
  };

  const getRoleInfo = () => {
    if (role === "doctor") {
      return {
        title: "Join as a Doctor",
        subtitle: "Provide online consultations and grow your practice",
        icon: "medical",
        color: "#667eea",
      };
    } else if (role === "nurse") {
      return {
        title: "Join as a Nurse",
        subtitle: "Offer professional home care services",
        icon: "heart",
        color: "#f5576c",
      };
    }
    return {
      title: "Create Account",
      subtitle: "Sign up to get started",
      icon: "person-add",
      color: "#6B7280",
    };
  };

  const roleInfo = getRoleInfo();

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: "#fff" }}>
      <StatusBar barStyle="dark-content" backgroundColor="#fff" />

      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        style={{ flex: 1 }}
      >
        <ScrollView
          contentContainerStyle={{ flexGrow: 1 }}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <View style={{ flex: 1, paddingHorizontal: 24 }}>
            {/* Back Button */}
            <View style={{ paddingTop: 16, paddingBottom: 32 }}>
              <TouchableOpacity
                onPress={() => router.back()}
                style={{
                  width: 40,
                  height: 40,
                  borderRadius: 20,
                  backgroundColor: "#F3F4F6",
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                <Ionicons name="chevron-back" size={24} color="#374151" />
              </TouchableOpacity>
            </View>

            {/* Header */}
            <View style={{ marginBottom: 40 }}>
              <View
                style={{
                  flexDirection: "row",
                  alignItems: "center",
                  marginBottom: 16,
                }}
              >
                <View
                  style={{
                    width: 48,
                    height: 48,
                    borderRadius: 24,
                    backgroundColor: `${roleInfo.color}15`,
                    alignItems: "center",
                    justifyContent: "center",
                    marginRight: 12,
                  }}
                >
                  <Ionicons
                    name={roleInfo.icon}
                    size={24}
                    color={roleInfo.color}
                  />
                </View>
                <View>
                  <Text
                    style={{
                      fontSize: 28,
                      fontWeight: "700",
                      color: "#111827",
                      marginBottom: 4,
                    }}
                  >
                    {roleInfo.title}
                  </Text>
                </View>
              </View>
              <Text
                style={{
                  fontSize: 16,
                  color: "#6B7280",
                  lineHeight: 24,
                }}
              >
                {roleInfo.subtitle}
              </Text>
            </View>

            {/* Form */}
            <View style={{ flex: 1 }}>
              {/* Email */}
              <View style={{ marginBottom: 20 }}>
                <Text
                  style={{
                    fontSize: 14,
                    fontWeight: "600",
                    color: "#374151",
                    marginBottom: 8,
                  }}
                >
                  Email Address
                </Text>
                <View
                  style={{
                    position: "relative",
                  }}
                >
                  <TextInput
                    autoCapitalize="none"
                    value={emailAddress}
                    placeholder="Enter your email"
                    onChangeText={setEmailAddress}
                    style={{
                      width: "100%",
                      paddingHorizontal: 16,
                      paddingVertical: 16,
                      borderWidth: 1,
                      borderColor: "#D1D5DB",
                      borderRadius: 12,
                      backgroundColor: "#F9FAFB",
                      fontSize: 16,
                      color: "#111827",
                      paddingLeft: 48,
                    }}
                    keyboardType="email-address"
                    placeholderTextColor="#9CA3AF"
                  />
                  <Ionicons
                    name="mail-outline"
                    size={20}
                    color="#9CA3AF"
                    style={{
                      position: "absolute",
                      left: 16,
                      top: 18,
                    }}
                  />
                </View>
              </View>

              {/* Password */}
              <View style={{ marginBottom: 20 }}>
                <Text
                  style={{
                    fontSize: 14,
                    fontWeight: "600",
                    color: "#374151",
                    marginBottom: 8,
                  }}
                >
                  Password
                </Text>
                <View style={{ position: "relative" }}>
                  <TextInput
                    value={password}
                    placeholder="Create a strong password"
                    secureTextEntry={!showPassword}
                    onChangeText={setPassword}
                    style={{
                      width: "100%",
                      paddingHorizontal: 16,
                      paddingVertical: 16,
                      borderWidth: 1,
                      borderColor: "#D1D5DB",
                      borderRadius: 12,
                      backgroundColor: "#F9FAFB",
                      fontSize: 16,
                      color: "#111827",
                      paddingLeft: 48,
                      paddingRight: 48,
                    }}
                    placeholderTextColor="#9CA3AF"
                  />
                  <Ionicons
                    name="lock-closed-outline"
                    size={20}
                    color="#9CA3AF"
                    style={{
                      position: "absolute",
                      left: 16,
                      top: 18,
                    }}
                  />
                  <TouchableOpacity
                    onPress={() => setShowPassword(!showPassword)}
                    style={{
                      position: "absolute",
                      right: 16,
                      top: 16,
                      padding: 2,
                    }}
                  >
                    <Ionicons
                      name={showPassword ? "eye-off-outline" : "eye-outline"}
                      size={20}
                      color="#6B7280"
                    />
                  </TouchableOpacity>
                </View>
              </View>

              {/* Confirm Password */}
              <View style={{ marginBottom: 32 }}>
                <Text
                  style={{
                    fontSize: 14,
                    fontWeight: "600",
                    color: "#374151",
                    marginBottom: 8,
                  }}
                >
                  Confirm Password
                </Text>
                <View style={{ position: "relative" }}>
                  <TextInput
                    value={confirmPassword}
                    placeholder="Confirm your password"
                    secureTextEntry={!showConfirmPassword}
                    onChangeText={setConfirmPassword}
                    style={{
                      width: "100%",
                      paddingHorizontal: 16,
                      paddingVertical: 16,
                      borderWidth: 1,
                      borderColor: "#D1D5DB",
                      borderRadius: 12,
                      backgroundColor: "#F9FAFB",
                      fontSize: 16,
                      color: "#111827",
                      paddingLeft: 48,
                      paddingRight: 48,
                    }}
                    placeholderTextColor="#9CA3AF"
                  />
                  <Ionicons
                    name="lock-closed-outline"
                    size={20}
                    color="#9CA3AF"
                    style={{
                      position: "absolute",
                      left: 16,
                      top: 18,
                    }}
                  />
                  <TouchableOpacity
                    onPress={() => setShowConfirmPassword(!showConfirmPassword)}
                    style={{
                      position: "absolute",
                      right: 16,
                      top: 16,
                      padding: 2,
                    }}
                  >
                    <Ionicons
                      name={
                        showConfirmPassword ? "eye-off-outline" : "eye-outline"
                      }
                      size={20}
                      color="#6B7280"
                    />
                  </TouchableOpacity>
                </View>
              </View>

              {/* Sign Up Button */}
              <TouchableOpacity
                onPress={onSignUpPress}
                disabled={loading}
                style={{
                  width: "100%",
                  paddingVertical: 16,
                  borderRadius: 12,
                  backgroundColor: loading ? "#9CA3AF" : roleInfo.color,
                  alignItems: "center",
                  justifyContent: "center",
                  shadowColor: roleInfo.color,
                  shadowOffset: {
                    width: 0,
                    height: 4,
                  },
                  shadowOpacity: 0.3,
                  shadowRadius: 8,
                  elevation: 8,
                }}
              >
                {loading ? (
                  <View style={{ flexDirection: "row", alignItems: "center" }}>
                    <View
                      style={{
                        width: 20,
                        height: 20,
                        borderWidth: 2,
                        borderColor: "#ffffff40",
                        borderTopColor: "#ffffff",
                        borderRadius: 10,
                        marginRight: 8,
                      }}
                    />
                    <Text
                      style={{
                        color: "#ffffff",
                        fontSize: 16,
                        fontWeight: "600",
                      }}
                    >
                      Creating Account...
                    </Text>
                  </View>
                ) : (
                  <Text
                    style={{
                      color: "#ffffff",
                      fontSize: 16,
                      fontWeight: "600",
                    }}
                  >
                    Create Account
                  </Text>
                )}
              </TouchableOpacity>

              {/* Terms */}
              <Text
                style={{
                  fontSize: 13,
                  color: "#6B7280",
                  textAlign: "center",
                  marginTop: 16,
                  lineHeight: 18,
                }}
              >
                By creating an account, you agree to our Terms of Service and
                Privacy Policy
              </Text>
            </View>

            {/* Footer */}
            <View
              style={{
                paddingVertical: 24,
                alignItems: "center",
              }}
            >
              <View style={{ flexDirection: "row", alignItems: "center" }}>
                <Text
                  style={{
                    fontSize: 16,
                    color: "#6B7280",
                  }}
                >
                  Already have an account?{" "}
                </Text>
                <Link href="/sign-in" asChild>
                  <TouchableOpacity>
                    <Text
                      style={{
                        fontSize: 16,
                        color: roleInfo.color,
                        fontWeight: "600",
                      }}
                    >
                      Sign In
                    </Text>
                  </TouchableOpacity>
                </Link>
              </View>
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
