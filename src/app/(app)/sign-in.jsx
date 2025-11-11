import { Link, useRouter } from "expo-router";
import {
  SafeAreaView,
  Text,
  TextInput,
  TouchableOpacity,
  View,
  Alert,
  Modal,
  ActivityIndicator,
} from "react-native";
import React from "react";
import { Ionicons } from "@expo/vector-icons";
import GoogleSignIn from "../components/GoogleSignIn";
import { auth } from "../../../FirebaseConfig";
import {
  signInWithEmailAndPassword,
  sendPasswordResetEmail,
} from "firebase/auth";

export default function SignIn() {
  const [emailAddress, setEmailAddress] = React.useState("");
  const [password, setPassword] = React.useState("");
  const [showPassword, setShowPassword] = React.useState(false);
  const [loading, setLoading] = React.useState(false);

  // Forgot Password Modal States
  const [showForgotModal, setShowForgotModal] = React.useState(false);
  const [resetEmail, setResetEmail] = React.useState("");
  const [sendingReset, setSendingReset] = React.useState(false);

  // Handle the submission of the sign-in form
  const onSignInPress = async () => {
    setLoading(true);

    try {
      const userCredential = await signInWithEmailAndPassword(
        auth,
        emailAddress,
        password
      );
      const user = userCredential.user;

      if (!user.emailVerified) {
        alert("Please verify your email before signing in.");
        await auth.signOut();
        return;
      }
    } catch (err) {
      console.error(JSON.stringify(err, null, 2));
      Alert.alert("Error", "Invalid email or password. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  // Handle forgot password
  const onForgotPasswordPress = async () => {
    if (!resetEmail || !resetEmail.includes("@")) {
      Alert.alert("Invalid Email", "Please enter a valid email address.");
      return;
    }

    setSendingReset(true);
    try {
      await sendPasswordResetEmail(auth, resetEmail);
      Alert.alert(
        "Email Sent!",
        "Password reset link has been sent to your email. Please check your inbox (and spam folder).",
        [
          {
            text: "OK",
            onPress: () => {
              setShowForgotModal(false);
              setResetEmail("");
            },
          },
        ]
      );
    } catch (err) {
      console.error("Password reset error:", err);
      let errorMessage = "Failed to send reset email. Please try again.";

      if (err.code === "auth/user-not-found") {
        errorMessage = "No account found with this email address.";
      } else if (err.code === "auth/invalid-email") {
        errorMessage = "Please enter a valid email address.";
      } else if (err.code === "auth/too-many-requests") {
        errorMessage = "Too many requests. Please try again later.";
      }

      Alert.alert("Error", errorMessage);
    } finally {
      setSendingReset(false);
    }
  };

  return (
    <SafeAreaView className="flex-1 bg-white">
      <View className="flex-1 px-6 justify-center">
        {/* Header */}
        <View className="mb-8">
          <Text className="text-3xl font-bold text-gray-900 mb-2">
            Welcome back
          </Text>
          <Text className="text-gray-600 text-base">
            Sign in to your account
          </Text>
        </View>

        {/* Form */}
        <View className="gap-6">
          {/* Email Input */}
          <View>
            <Text className="text-sm font-medium text-gray-700 mb-2">
              Email
            </Text>
            <TextInput
              autoCapitalize="none"
              value={emailAddress}
              placeholder="Enter your email"
              onChangeText={setEmailAddress}
              className="w-full px-4 py-3 border border-gray-300 rounded-lg bg-gray-50 text-gray-900 focus:border-blue-500 focus:bg-white"
              keyboardType="email-address"
              autoComplete="email"
              placeholderTextColor={"#525050d4"}
            />
          </View>

          {/* Password Input */}
          <View>
            <View className="flex-row justify-between items-center mb-2">
              <Text className="text-sm font-medium text-gray-700">
                Password
              </Text>
              <TouchableOpacity onPress={() => setShowForgotModal(true)}>
                <Text className="text-sm text-blue-600 font-medium">
                  Forgot Password?
                </Text>
              </TouchableOpacity>
            </View>
            <View className="relative">
              <TextInput
                value={password}
                placeholder="Enter your password"
                secureTextEntry={!showPassword}
                onChangeText={setPassword}
                className="w-full px-4 py-3 pr-12 border border-gray-300 rounded-lg bg-gray-50 text-gray-900 focus:border-blue-500 focus:bg-white"
                autoComplete="password"
                placeholderTextColor={"#525050d4"}
              />
              <TouchableOpacity
                onPress={() => setShowPassword(!showPassword)}
                className="absolute right-3 top-3"
              >
                <Ionicons
                  name={showPassword ? "eye-off" : "eye"}
                  size={20}
                  color="#6B7280"
                />
              </TouchableOpacity>
            </View>
          </View>

          {/* Sign In Button */}
          <TouchableOpacity
            onPress={onSignInPress}
            disabled={loading || !emailAddress || !password}
            className={`w-full py-3 rounded-lg mt-6 ${
              loading || !emailAddress || !password
                ? "bg-gray-300"
                : "bg-blue-600 active:bg-blue-700"
            }`}
          >
            <Text className="text-white text-center font-semibold text-base">
              {loading ? "Signing in..." : "Sign In"}
            </Text>
          </TouchableOpacity>

          {/* Divider */}
          <View className="flex-row items-center my-6">
            <View className="flex-1 h-px bg-gray-300" />
            <Text className="px-4 text-gray-500 text-sm">or</Text>
            <View className="flex-1 h-px bg-gray-300" />
          </View>

          {/* Google Sign In Button */}
          {/* <GoogleSignIn /> */}
        </View>

        {/* Footer */}
        <View className="mt-8 flex-row justify-center">
          <Text className="text-gray-600 text-base">
            Don't have an account?{" "}
          </Text>
          <Link href="/sign-up" asChild>
            <TouchableOpacity>
              <Text className="text-blue-600 font-medium text-base">
                Sign up
              </Text>
            </TouchableOpacity>
          </Link>
        </View>
      </View>

      {/* Forgot Password Modal */}
      <Modal
        visible={showForgotModal}
        transparent={true}
        animationType="fade"
        onRequestClose={() => setShowForgotModal(false)}
      >
        <View className="flex-1 bg-black/50 justify-center items-center px-6">
          <View className="bg-white rounded-2xl p-6 w-full max-w-md">
            {/* Modal Header */}
            <View className="flex-row justify-between items-center mb-4">
              <Text className="text-xl font-bold text-gray-900">
                Reset Password
              </Text>
              <TouchableOpacity
                onPress={() => {
                  setShowForgotModal(false);
                  setResetEmail("");
                }}
              >
                <Ionicons name="close" size={24} color="#6B7280" />
              </TouchableOpacity>
            </View>

            {/* Description */}
            <Text className="text-gray-600 text-sm mb-6">
              Enter your email address and we'll send you a link to reset your
              password.
            </Text>

            {/* Email Input */}
            <View className="mb-6">
              <Text className="text-sm font-medium text-gray-700 mb-2">
                Email Address
              </Text>
              <TextInput
                autoCapitalize="none"
                value={resetEmail}
                placeholder="Enter your email"
                onChangeText={setResetEmail}
                className="w-full px-4 py-3 border border-gray-300 rounded-lg bg-gray-50 text-gray-900"
                keyboardType="email-address"
                autoComplete="email"
              />
            </View>

            {/* Buttons */}
            <View className="gap-4">
              <TouchableOpacity
                onPress={onForgotPasswordPress}
                disabled={sendingReset || !resetEmail}
                className={`w-full py-3 rounded-lg ${
                  sendingReset || !resetEmail
                    ? "bg-gray-300"
                    : "bg-blue-600 active:bg-blue-700"
                }`}
              >
                {sendingReset ? (
                  <ActivityIndicator color="white" />
                ) : (
                  <Text className="text-white text-center font-semibold text-base">
                    Send Reset Link
                  </Text>
                )}
              </TouchableOpacity>

              <TouchableOpacity
                onPress={() => {
                  setShowForgotModal(false);
                  setResetEmail("");
                }}
                className="w-full py-3 rounded-lg border border-gray-300"
              >
                <Text className="text-gray-700 text-center font-medium text-base">
                  Cancel
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}
