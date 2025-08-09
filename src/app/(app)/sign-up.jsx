import * as React from "react";
import {
  KeyboardAvoidingView,
  Platform,
  SafeAreaView,
  ScrollView,
  Text,
  TextInput,
  TouchableOpacity,
  View,
  Modal,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { Link, useRouter } from "expo-router";
import { createUserWithEmailAndPassword } from "firebase/auth";
import { auth, db } from "../../../FirebaseConfig";
import { doc, serverTimestamp, setDoc } from "firebase/firestore";



export default function SignUpScreen() {
  const router = useRouter();


  const [emailAddress, setEmailAddress] = React.useState("");
  const [password, setPassword] = React.useState("");
  const [showPassword, setShowPassword] = React.useState(false);
  const [loading, setLoading] = React.useState(false);

  const onSignUpPress = async () => {
    if (!emailAddress || !password) {
      alert("Please fill all fields.");
      return;
    }

    setLoading(true);
    try {
      const userCredential = await createUserWithEmailAndPassword(
        auth,
        emailAddress,
        password
      );

      const user = userCredential.user;

      // Store user profile in Firestore with UID as doc ID
      // await setDoc(doc(db, "users", user.uid), {
      //   uid: user.uid,
      //   name: name.trim(),
      //   gender: gender.trim(),
      //   email: emailAddress.trim(),
      //   role: 'user',
      //   createdAt: serverTimestamp(),
      // });

      router.replace("/"); // Redirect after signup
    } catch (err) {
      console.error("Error signing up: ", err);
      alert("Failed to create account.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView className="flex-1 bg-white">
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        style={{ flex: 1 }}
      >
        <ScrollView
          contentContainerStyle={{ flexGrow: 1 }}
          keyboardShouldPersistTaps="handled"
        >
          <View className="flex-1 px-6 justify-center">
            {/* Header */}
            <View className="mb-8">
              <Text className="text-3xl font-bold text-gray-900 mb-2">
                Create account
              </Text>
              <Text className="text-gray-600 text-base">Sign up to get started</Text>
            </View>

            {/* Form */}
            <View className="space-y-4">
              {/* Email */}
              <View>
                <Text className="text-sm font-medium text-gray-700 mb-2">Email</Text>
                <TextInput
                  autoCapitalize="none"
                  value={emailAddress}
                  placeholder="Enter your email"
                  onChangeText={setEmailAddress}
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg bg-gray-50"
                  keyboardType="email-address"
                />
              </View>

              {/* Password */}
              <View>
                <Text className="text-sm font-medium text-gray-700 mb-2">
                  Password
                </Text>
                <View className="relative">
                  <TextInput
                    value={password}
                    placeholder="Create a password"
                    secureTextEntry={!showPassword}
                    onChangeText={setPassword}
                    className="w-full px-4 py-3 pr-12 border border-gray-300 rounded-lg bg-gray-50"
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

              {/* Sign Up Button */}
              <TouchableOpacity
                onPress={onSignUpPress}
                disabled={loading}
                className={`w-full py-3 rounded-lg mt-6 ${loading ? "bg-gray-300" : "bg-blue-600 active:bg-blue-700"
                  }`}
              >
                <Text className="text-white text-center font-semibold text-base">
                  {loading ? "Creating account..." : "Create Account"}
                </Text>
              </TouchableOpacity>
            </View>

            {/* Footer */}
            <View className="mt-8 flex-row justify-center">
              <Text className="text-gray-600 text-base">
                Already have an account?{" "}
              </Text>
              <Link href="/sign-in" asChild>
                <TouchableOpacity>
                  <Text className="text-blue-600 font-medium text-base">
                    Sign in
                  </Text>
                </TouchableOpacity>
              </Link>
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}