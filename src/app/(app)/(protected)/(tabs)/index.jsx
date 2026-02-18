import { View, Text, TouchableOpacity, Animated, Easing } from "react-native";
import React, { useState, useEffect, useRef } from "react";
import { SafeAreaView } from "react-native-safe-area-context";
import { Link, router, useLocalSearchParams } from "expo-router";
import { doc, updateDoc, getDoc, onSnapshot } from "firebase/firestore";
import { db } from "../../../../../FirebaseConfig";
import { useAuthStore } from "../../../../zustand/authStore";
import { Ionicons } from "@expo/vector-icons";
import { useNotification } from "../../../../context/NotificationContext";
import { ScrollView } from "react-native";
import PrescriptionScreen from "../prescription";
import { useBottomSheet } from "../../../../context/BottomSheetContext";
import FreeCallBottomSheet from "../../../components/FreeCallBottomSheet";

const index = () => {
  // const { error, expoPushToken, notification } = useNotification();
  const user = useAuthStore((state) => state.user);
  const [isAvailable, setIsAvailable] = useState(user?.isAvailable || false);
  const [isUpdating, setIsUpdating] = useState(false);
  const [isLoading, setIsLoading] = useState(true);

  // console.log("USERID:", user?.uid);

  const { freeCall } = useLocalSearchParams();
  // Animation values
  const pulseAnim = useRef(new Animated.Value(1)).current;
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const toggleAnim = useRef(new Animated.Value(0)).current;

  const { openBottomSheet, closeBottomSheet } = useBottomSheet();

  // Fetch initial availability status and listen for real-time updates
  useEffect(() => {
    if (!user?.uid) {
      setIsLoading(false);
      return;
    }

    const userRef = doc(db, "users", user.uid);
    const unsubscribe = onSnapshot(
      userRef,
      (doc) => {
        if (doc.exists()) {
          const userData = doc.data();
          setIsAvailable(userData.isAvailable || false);
        } else {
          updateDoc(userRef, { isAvailable: false }).catch(console.error);
          setIsAvailable(false);
        }
        setIsLoading(false);
      },
      (error) => {
        console.error("Error fetching user availability:", error);
        setIsLoading(false);
      }
    );

    return () => unsubscribe();
  }, [user?.uid]);

  // Toggle animation
  useEffect(() => {
    Animated.spring(toggleAnim, {
      toValue: isAvailable ? 1 : 0,
      friction: 10,
      useNativeDriver: true,
    }).start();
  }, [isAvailable]);

  // Pulse animation for active state
  useEffect(() => {
    if (isAvailable) {
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 300,
        useNativeDriver: true,
      }).start();

      const pulse = Animated.loop(
        Animated.sequence([
          Animated.timing(pulseAnim, {
            toValue: 1.1,
            duration: 1500,
            easing: Easing.inOut(Easing.ease),
            useNativeDriver: true,
          }),
          Animated.timing(pulseAnim, {
            toValue: 1,
            duration: 1500,
            easing: Easing.inOut(Easing.ease),
            useNativeDriver: true,
          }),
        ])
      );
      pulse.start();
      return () => pulse.stop();
    } else {
      Animated.timing(fadeAnim, {
        toValue: 0,
        duration: 300,
        useNativeDriver: true,
      }).start();
    }
  }, [isAvailable]);

  const updateAvailabilityStatus = async (status) => {
    if (!user?.uid || isUpdating) return;

    setIsUpdating(true);
    try {
      const userRef = doc(db, "users", user.uid);
      await updateDoc(userRef, {
        isAvailable: status,
        isOnCall: false,
        lastUpdated: new Date().toISOString(),
      });
    } catch (error) {
      console.error("Error updating availability:", error);
      setIsAvailable(!status);
    } finally {
      setIsUpdating(false);
    }
  };

  const toggleTranslateX = toggleAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0, 32], // Increased for larger toggle
  });

  const toggleColor = toggleAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ["#d1d5db", "#2463EB"], // Changed to blue
  });

  const trackColor = toggleAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ["rgba(209, 213, 219, 0.5)", "rgba(36, 99, 235, 0.2)"],
  });

  // if (error) {
  //   return (
  //     <SafeAreaView>
  //       <Text>ERROR: {error?.message}</Text>
  //     </SafeAreaView>
  //   );
  // }

  // console.log(JSON.stringify(notification, null, 2))

  const freeCallBottomSheet = () => {
    openBottomSheet(
      <FreeCallBottomSheet closeBottomSheet={closeBottomSheet} />,
      ["40%"],
      "FREE_CALL_BS"
    );
  };

  useEffect(() => {
    if (freeCall === "freeCall") {
      freeCallBottomSheet();
    }
  }, [freeCall]);

  return (
    <SafeAreaView className="flex-1 bg-white">
      <View className="px-6 pt-4 pb-2 flex-row justify-between items-center">
        <View>
          <Text className="text-2xl font-bold text-gray-900">Availability</Text>
          <Text className="text-gray-500 mt-1">
            {isLoading && !user?.isAvailable
              ? "Loading..."
              : isAvailable
              ? "You are available"
              : "Currently offline"}
          </Text>
        </View>

        <TouchableOpacity
          onPress={() => updateAvailabilityStatus(!isAvailable)}
          disabled={isUpdating || isLoading}
          activeOpacity={0.8}
          className="flex-row items-center"
        >
          <Animated.View
            className="w-20 h-10 rounded-full justify-center px-1" // Larger toggle
            style={{ backgroundColor: trackColor }}
          >
            <Animated.View
              className="w-8 h-8 rounded-full bg-white shadow-md" // Larger thumb
              style={{
                transform: [{ translateX: toggleTranslateX }],
                backgroundColor: toggleColor,
              }}
            />
          </Animated.View>
          <Text className="ml-3 text-gray-600 font-medium">
            {isAvailable ? "ON" : "OFF"}
          </Text>
        </TouchableOpacity>
      </View>

      <View style={{ flex: 1 }} className=" justify-center items-center px-6">
        <Animated.View
          className="items-center"
          style={{
            opacity: fadeAnim,
            transform: [{ scale: pulseAnim }],
          }}
        >
          {isAvailable && (
            <>
              <View className="bg-blue-50 p-6 rounded-full mb-6">
                <Ionicons name="call" size={48} color="#2463EB" />
              </View>

              <Text className="text-2xl font-bold text-gray-900 mb-2">
                Ready for calls
              </Text>
              <Text className="text-gray-500 text-center max-w-xs">
                You'll receive notifications when someone wants to connect with
                you
              </Text>

              <View className="flex-row mt-6 space-x-2">
                {[1, 2, 3].map((i) => (
                  <Animated.View
                    key={i}
                    className="w-2 h-2 bg-blue-400 rounded-full"
                    style={{
                      transform: [
                        {
                          scale: pulseAnim.interpolate({
                            inputRange: [1, 1.1],
                            outputRange: [1, 1.3],
                          }),
                        },
                      ],
                    }}
                  />
                ))}
              </View>
            </>
          )}
        </Animated.View>

        {!isAvailable && (
          <View className="items-center">
            <View className="bg-gray-100 p-6 rounded-full mb-6">
              <Ionicons name="call-outline" size={48} color="#6b7280" />
            </View>
            <Text className="text-2xl font-bold text-gray-900 mb-2">
              You're offline
            </Text>
            <Text className="text-gray-500 text-center max-w-xs">
              Turn on availability to receive calls from others
            </Text>
          </View>
        )}
      </View>

      <View className="px-6 pb-8">
        <View className="bg-gray-50 rounded-xl p-5">
          <View className="flex-row items-start mb-3">
            <Ionicons name="information-circle" size={20} color="#6b7280" />
            <Text className="text-gray-700 font-medium ml-2">How it works</Text>
          </View>
          <Text className="text-gray-600 text-sm leading-5">
            When you're available, other users can initiate video calls with
            you. You'll receive a notification when someone wants to connect.
          </Text>
        </View>
      </View>
      <View className="h-[50px]" />
    </SafeAreaView>
  );
};

export default index;
