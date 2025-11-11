import {
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  Alert,
  RefreshControl,
} from "react-native";
import React, { useState, useEffect } from "react";
import { SafeAreaView } from "react-native-safe-area-context";
import { Link, router } from "expo-router";
import {
  collection,
  query,
  where,
  onSnapshot,
  doc,
  updateDoc,
  serverTimestamp,
  getDocs,
} from "firebase/firestore";
import { db } from "../../../../../FirebaseConfig";
import { useAuthStore } from "../../../../zustand/authStore";
import { Ionicons } from "@expo/vector-icons";
import { useNotification } from "../../../../context/NotificationContext";
import { useBottomSheet } from "../../../../context/BottomSheetContext"; // Add this import
import Toast from "react-native-toast-message";

const index = () => {
  const { error, expoPushToken, notification } = useNotification();
  const { openBottomSheet, closeBottomSheet } = useBottomSheet(); // Add this
  const user = useAuthStore((state) => state.user);
  const [bookings, setBookings] = useState([]);
  const [filteredBookings, setFilteredBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [activeFilter, setActiveFilter] = useState("all"); // 'all', 'confirmed', 'in_progress', 'completed', 'cancelled'

  // console.log("User:", user);

  useEffect(() => {
    if (notification) {
      Toast.show({
        type: "success",
        text1: notification.request.content.title,
        text2: notification.request.content.body,
        visibilityTime: 3000,
        autoHide: true,
      });
    }
  }, [notification]);

  // Fetch bookings for the nurse
  useEffect(() => {
    if (!user?.uid) return;

    const bookingsQuery = query(
      collection(db, "bookings"),
      where("nurseId", "==", user.uid)
    );

    const unsubscribe = onSnapshot(
      bookingsQuery,
      (snapshot) => {
        const bookingsData = snapshot.docs
          .map((doc) => ({
            id: doc.id,
            ...doc.data(),
          }))
          // Sort by createdAt in JavaScript instead of Firestore
          .sort((a, b) => {
            const dateA = a.createdAt?.toDate?.() || new Date(a.createdAt || 0);
            const dateB = b.createdAt?.toDate?.() || new Date(b.createdAt || 0);
            return dateB - dateA; // Descending order (newest first)
          });

        setBookings(bookingsData);
        setLoading(false);
      },
      (error) => {
        console.error("Error fetching bookings:", error);
        setLoading(false);
      }
    );

    return () => unsubscribe();
  }, [user?.uid]);

  // Filter bookings based on active filter
  useEffect(() => {
    if (activeFilter === "all") {
      setFilteredBookings(bookings);
    } else {
      const filtered = bookings.filter(
        (booking) => booking.status === activeFilter
      );
      setFilteredBookings(filtered);
    }
  }, [bookings, activeFilter]);

  const onRefresh = () => {
    setRefreshing(true);
    setTimeout(() => {
      setRefreshing(false);
    }, 1000);
  };

  const formatDate = (timestamp) => {
    if (!timestamp) return "";
    const date = timestamp.toDate ? timestamp.toDate() : new Date(timestamp);
    return date.toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  };

  const formatTime = (timeSlot) => {
    const timeMap = {
      morning_9_10: "9:00 AM - 10:00 AM",
      morning_10_11: "10:00 AM - 11:00 AM",
      morning_11_12: "11:00 AM - 12:00 PM",
      afternoon_12_1: "12:00 PM - 1:00 PM",
      afternoon_1_2: "1:00 PM - 2:00 PM",
      afternoon_2_3: "2:00 PM - 3:00 PM",
      afternoon_3_4: "3:00 PM - 4:00 PM",
      evening_4_5: "4:00 PM - 5:00 PM",
      evening_5_6: "5:00 PM - 6:00 PM",
      evening_6_7: "6:00 PM - 7:00 PM",
      evening_7_8: "7:00 PM - 8:00 PM",
    };
    return timeMap[timeSlot] || timeSlot;
  };

  const updateBookingStatus = async (bookingId, newStatus) => {
    try {
      const bookingRef = doc(db, "bookings", bookingId);

      if (newStatus === "completed") {
        // When completing a booking, also update the related wallet transaction status
        // to ensure it's counted in earnings
        await updateDoc(bookingRef, {
          status: newStatus,
          updatedAt: serverTimestamp(),
          completedAt: serverTimestamp(), // Track when the service was completed
        });

        // Optional: Update the wallet transaction status to ensure it's properly tracked
        // This is mainly for audit purposes as the transaction was already created during booking
        const transactionsRef = collection(db, "walletTransactions");
        const transactionQuery = query(
          transactionsRef,
          where("referenceId", "==", bookingId),
          where("type", "==", "credit")
        );

        const transactionSnapshot = await getDocs(transactionQuery);
        if (!transactionSnapshot.empty) {
          transactionSnapshot.forEach(async (transDoc) => {
            await updateDoc(transDoc.ref, {
              status: "completed", // Ensure it's marked as completed for earnings calculation
              completedAt: serverTimestamp(),
            });
          });
        }
      } else {
        // For other status updates (in_progress, cancelled)
        await updateDoc(bookingRef, {
          status: newStatus,
          updatedAt: serverTimestamp(),
        });

        // If booking is cancelled, you might want to handle refunds
        if (newStatus === "cancelled") {
          // Add cancellation timestamp and reason
          await updateDoc(bookingRef, {
            cancelledAt: serverTimestamp(),
            // You can add a reason field if needed
          });
        }
      }

      // Alert.alert(
      //   "Success",
      //   `Booking ${newStatus.replace("_", " ")} successfully`
      // );

      Toast.show({
        type: "success",
        text1: "Booking Status",
        text2: `Booking ${newStatus.replace("_", " ")} successfully`,
        visibilityTime: 3000,
        autoHide: true,
      });
    } catch (error) {
      console.error("Error updating booking status:", error);
      Alert.alert("Error", "Failed to update booking status");
    }
  };

  const handleStatusUpdate = (booking, newStatus) => {
    let title = "";
    let message = "";

    switch (newStatus) {
      case "in_progress":
        title = "Start Service";
        message = `Mark this booking as in progress?`;
        break;
      case "completed":
        title = "Complete Service";
        message = `Mark this booking as completed?`;
        break;
      case "cancelled":
        title = "Cancel Booking";
        message = `Are you sure you want to cancel this booking?`;
        break;
    }

    Alert.alert(title, message, [
      { text: "No", style: "cancel" },
      {
        text: "Yes",
        onPress: () => updateBookingStatus(booking.id, newStatus),
      },
    ]);
  };

  // Add this function to handle rating view
  const handleViewRating = (booking) => {
    openBottomSheet(
      <RatingBottomSheet
        booking={booking}
        onClose={() => closeBottomSheet()}
      />,
      ["75%"],
      "RATING_BOTTOM_SHEET"
    );
  };

  // Add this function to render star rating
  const renderStars = (rating, size = 16) => {
    const stars = [];
    for (let i = 1; i <= 5; i++) {
      stars.push(
        <Ionicons
          key={i}
          name={i <= rating ? "star" : "star-outline"}
          size={size}
          color={i <= rating ? "#FFB800" : "#D1D5DB"}
        />
      );
    }
    return <View className="flex-row">{stars}</View>;
  };

  const renderBookingCard = (booking) => (
    <View
      key={booking.id}
      className="bg-white border border-gray-200 rounded-xl mx-4 mb-4 p-4"
    >
      {/* Header with Status */}
      <View className="flex-row justify-between items-center mb-3">
        <View className="flex-row items-center">
          <View className="bg-black px-3 py-1 rounded-full">
            <Text className="text-white text-xs font-medium">
              {booking.status?.replace("_", " ").toUpperCase()}
            </Text>
          </View>
        </View>
        <Text className="text-gray-500 text-sm">#{booking.id.slice(-6)}</Text>
      </View>

      {/* Patient Info */}
      <View className="mb-4">
        <Text className="text-black text-lg font-bold">
          {booking.patientName}
        </Text>
        <Text className="text-gray-600 text-sm">
          {booking.patientAge} years • {booking.patientGender}
        </Text>
        {booking.status === "confirmed" && (
          <Text className="text-gray-600 text-sm">
            {booking?.patientPhoneNumber}
          </Text>
        )}
      </View>

      {/* Date and Time */}
      <View className="flex-row items-center mb-3">
        <Ionicons name="calendar-outline" size={16} color="#6B7280" />
        <Text className="ml-2 text-gray-600 text-sm">
          {formatDate(booking.createdAt)} • {formatTime(booking.timeSlot)}
        </Text>
      </View>

      {/* Address */}
      <View className="flex-row items-start mb-3">
        <Ionicons name="location-outline" size={16} color="#6B7280" />
        <Text className="ml-2 text-gray-600 text-sm flex-1">
          {booking.serviceAddress?.street}, {booking.serviceAddress?.city}
          {booking.serviceAddress?.pincode &&
            `, ${booking.serviceAddress.pincode}`}
        </Text>
      </View>

      {/* Medical Conditions */}
      {booking.medicalConditions && booking.medicalConditions.length > 0 && (
        <View className="flex-row items-start mb-3">
          <Ionicons name="medical-outline" size={16} color="#6B7280" />
          <Text className="ml-2 text-gray-600 text-sm flex-1">
            Conditions: {booking.medicalConditions.join(", ")}
          </Text>
        </View>
      )}

      {/* Special Requirements */}
      {booking.specialRequirements && (
        <View className="flex-row items-start mb-4">
          <Ionicons
            name="information-circle-outline"
            size={16}
            color="#6B7280"
          />
          <Text className="ml-2 text-gray-600 text-sm flex-1">
            Requirements: {booking.specialRequirements}
          </Text>
        </View>
      )}

      {/* Rating Display for Completed Bookings */}
      {booking.status === "completed" && booking.isRated && (
        <View className="bg-yellow-50 border border-yellow-200 rounded-lg p-3 mb-4">
          <View className="flex-row items-center justify-between mb-2">
            <View className="flex-row items-center">
              {renderStars(booking.rating)}
              <Text className="ml-2 text-gray-700 font-medium">
                {booking.rating}/5
              </Text>
            </View>
            <Text className="text-gray-500 text-xs">
              {formatDate(booking.ratedAt)}
            </Text>
          </View>
          {booking.review && (
            <Text className="text-gray-600 text-sm" numberOfLines={2}>
              "{booking.review}"
            </Text>
          )}
        </View>
      )}

      {/* Amount */}
      <View className="bg-gray-50 p-3 rounded-lg mb-4">
        <Text className="text-black font-bold text-lg">
          ₹{booking.totalAmount}
        </Text>
        <Text className="text-gray-500 text-xs">
          {booking.duration}hr @ ₹{booking.hourlyRate}/hr
        </Text>
      </View>

      {/* Action Buttons */}
      <View className="flex-row gap-4">
        {booking.status === "confirmed" && (
          <>
            <TouchableOpacity
              onPress={() => handleStatusUpdate(booking, "in_progress")}
              className="bg-black px-4 py-3 rounded-lg flex-1"
            >
              <Text className="text-white text-center font-medium">
                Start Service
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={() => handleStatusUpdate(booking, "cancelled")}
              className="bg-white border-2 border-gray-300 px-4 py-3 rounded-lg flex-1"
            >
              <Text className="text-gray-600 text-center font-medium">
                Cancel
              </Text>
            </TouchableOpacity>
          </>
        )}

        {booking.status === "in_progress" && (
          <TouchableOpacity
            onPress={() => handleStatusUpdate(booking, "completed")}
            className="bg-black px-4 py-3 rounded-lg flex-1"
          >
            <Text className="text-white text-center font-medium">
              Complete Service
            </Text>
          </TouchableOpacity>
        )}

        {/* Updated buttons for completed bookings */}
        {booking.status === "completed" && booking.isRated && (
          <TouchableOpacity
            onPress={() => handleViewRating(booking)}
            className="bg-white border-2 border-gray-300 px-4 py-3 rounded-lg flex-1"
          >
            <Text className="text-gray-600 text-center font-medium">
              View Review
            </Text>
          </TouchableOpacity>
        )}

        {booking.status === "completed" && !booking.isRated && (
          <View className="bg-gray-100 px-4 py-3 rounded-lg flex-1">
            <Text className="text-gray-400 text-center font-medium">
              No Review Yet
            </Text>
          </View>
        )}
      </View>
    </View>
  );

  const renderEmptyState = () => (
    <View className="flex-1 justify-center items-center px-6 py-12">
      <Ionicons name="calendar-outline" size={64} color="#D1D5DB" />
      <Text className="text-black text-xl font-bold mt-4 text-center">
        No {activeFilter === "all" ? "" : activeFilter.replace("_", " ")}{" "}
        Bookings
      </Text>
      <Text className="text-gray-500 text-center mt-2">
        {activeFilter === "all"
          ? "Your nursing bookings will appear here once patients book your services."
          : `No ${activeFilter.replace("_", " ")} bookings found.`}
      </Text>
    </View>
  );

  const getBookingStats = () => {
    const stats = bookings.reduce(
      (acc, booking) => {
        acc.total++;
        if (booking.status === "confirmed") acc.upcoming++;
        if (booking.status === "completed") acc.completed++;
        if (booking.status === "in_progress") acc.inProgress++;
        if (booking.status === "cancelled") acc.cancelled++;
        return acc;
      },
      { total: 0, upcoming: 0, completed: 0, inProgress: 0, cancelled: 0 }
    );

    return stats;
  };

  const stats = getBookingStats();

  const filterOptions = [
    { key: "all", label: "All", count: stats.total },
    { key: "confirmed", label: "Upcoming", count: stats.upcoming },
    { key: "in_progress", label: "In Progress", count: stats.inProgress },
    { key: "completed", label: "Completed", count: stats.completed },
  ];

  if (loading) {
    return (
      <SafeAreaView className="flex-1 bg-white">
        <View className="flex-1 justify-center items-center">
          <Text className="text-gray-600">Loading bookings...</Text>
        </View>
      </SafeAreaView>
    );
  }

  if (error) {
    return <Text>ERROR: {error?.message}</Text>;
  }

  return (
    <SafeAreaView className="flex-1 bg-white">
      {/* Header */}
      <View className="px-4 py-4 border-b border-gray-100">
        <Text className="text-black text-2xl font-bold">My Bookings</Text>
        <Text className="text-gray-600 mt-1">
          Manage your nursing appointments
        </Text>
      </View>

      {/* Filter Tabs */}
      <View className="px-4 py-4">
        <ScrollView horizontal showsHorizontalScrollIndicator={false}>
          <View className="flex-row space-x-3 gap-4">
            {filterOptions.map((option) => (
              <TouchableOpacity
                key={option.key}
                onPress={() => setActiveFilter(option.key)}
                className={`px-4 py-2 rounded-full border-2 min-w-20 flex-row items-center gap-2 ${
                  activeFilter === option.key
                    ? "bg-black border-black"
                    : "bg-white border-gray-300"
                }`}
              >
                <Text
                  className={`text-center font-sm ${
                    activeFilter === option.key ? "text-white" : "text-gray-600"
                  }`}
                >
                  {option.label}
                </Text>
                <Text
                  className={`text-center text-sm  ${
                    activeFilter === option.key ? "text-white" : "text-gray-500"
                  }`}
                >
                  ({option.count})
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </ScrollView>
      </View>

      {filteredBookings.length === 0 ? (
        renderEmptyState()
      ) : (
        <ScrollView
          // className="flex-1"
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
          }
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{ paddingBottom: 16 }}
        >
          {filteredBookings.map(renderBookingCard)}
          <View className="h-[100px]" />
        </ScrollView>
      )}
    </SafeAreaView>
  );
};

// RatingBottomSheet Component
const RatingBottomSheet = ({ booking, onClose }) => {
  const formatDate = (timestamp) => {
    if (!timestamp) return "";
    const date = timestamp.toDate ? timestamp.toDate() : new Date(timestamp);
    return date.toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  };

  const renderStars = (rating, size = 24) => {
    const stars = [];
    for (let i = 1; i <= 5; i++) {
      stars.push(
        <Ionicons
          key={i}
          name={i <= rating ? "star" : "star-outline"}
          size={size}
          color={i <= rating ? "#FFB800" : "#D1D5DB"}
        />
      );
    }
    return <View className="flex-row">{stars}</View>;
  };

  return (
    <View className="bg-white rounded-t-3xl p-6">
      {/* Header */}
      <View className="flex-row justify-between items-center mb-6">
        <Text className="text-xl font-bold text-black">Patient Review</Text>
        <TouchableOpacity onPress={onClose}>
          <Ionicons name="close" size={24} color="#6B7280" />
        </TouchableOpacity>
      </View>

      {/* Patient Info */}
      <View className="bg-gray-50 rounded-xl p-4 mb-6">
        <Text className="text-lg font-bold text-black mb-1">
          {booking.patientName}
        </Text>
        <Text className="text-gray-600 text-sm">
          {booking.patientAge} years • {booking.patientGender}
        </Text>
        <Text className="text-gray-500 text-sm mt-1">
          Booking #{booking.id.slice(-6)}
        </Text>
      </View>

      {/* Rating Section */}
      <View className="items-center mb-6">
        <Text className="text-gray-600 text-sm mb-2">Service Rating</Text>
        {renderStars(booking.rating)}
        <Text className="text-3xl font-bold text-black mt-2">
          {booking.rating}/5
        </Text>
        <Text className="text-gray-500 text-sm mt-1">
          Rated on {formatDate(booking.ratedAt)}
        </Text>
      </View>

      {/* Review Section */}
      {booking.review && (
        <View className="mb-6">
          <Text className="text-gray-600 text-sm mb-3 font-medium">
            Patient Feedback
          </Text>
          <View className="bg-gray-50 rounded-xl p-4">
            <Text className="text-gray-700 text-base leading-6">
              "{booking.review}"
            </Text>
          </View>
        </View>
      )}

      {/* Service Details */}
      <View className="border-t border-gray-200 pt-4">
        <Text className="text-gray-600 text-sm mb-3 font-medium">
          Service Details
        </Text>
        <View className="flex-row justify-between items-center mb-2">
          <Text className="text-gray-600">Amount Paid</Text>
          <Text className="font-bold text-black">₹{booking.totalAmount}</Text>
        </View>
        <View className="flex-row justify-between items-center mb-2">
          <Text className="text-gray-600">Duration</Text>
          <Text className="text-gray-700">{booking.duration} hour(s)</Text>
        </View>
        <View className="flex-row justify-between items-center">
          <Text className="text-gray-600">Service Date</Text>
          <Text className="text-gray-700">
            {formatDate(booking.completedAt)}
          </Text>
        </View>
      </View>
    </View>
  );
};

export default index;
