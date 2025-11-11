import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  RefreshControl,
} from "react-native";
import React, { useState, useEffect } from "react";
import { SafeAreaView } from "react-native-safe-area-context";
import {
  collection,
  query,
  where,
  getDocs,
  orderBy,
  startOf,
  endOf,
  doc,
  updateDoc,
} from "firebase/firestore";
import { useAuthStore } from "../../../../zustand/authStore";
import { db } from "../../../../../FirebaseConfig";
import { Link } from "expo-router";
import Toast from "react-native-toast-message";

const Earning = () => {
  const user = useAuthStore((state) => state?.user);
  const [loading, setLoading] = useState(true);
  const [requesting, setRequesting] = useState(false);
  const [selectedPeriod, setSelectedPeriod] = useState("month"); // 'today', 'month', 'all'

  // Earnings data
  const [totalEarnings, setTotalEarnings] = useState(0);
  const [currentPeriodEarnings, setCurrentPeriodEarnings] = useState(0);
  const [totalBookings, setTotalBookings] = useState(0);
  const [currentPeriodBookings, setCurrentPeriodBookings] = useState(0);
  const [walletBalance, setWalletBalance] = useState(0);
  const [recentTransactions, setRecentTransactions] = useState([]);

  // Get date ranges for filtering
  const getDateRange = (period) => {
    const now = new Date();
    let startDate, endDate;

    switch (period) {
      case "today":
        startDate = new Date(now.getFullYear(), now.getMonth(), now.getDate());
        endDate = new Date(
          now.getFullYear(),
          now.getMonth(),
          now.getDate() + 1
        );
        break;
      case "month":
        startDate = new Date(now.getFullYear(), now.getMonth(), 1);
        endDate = new Date(
          now.getFullYear(),
          now.getMonth() + 1,
          0,
          23,
          59,
          59
        );
        break;
      default:
        return { startDate: null, endDate: null };
    }

    return { startDate, endDate };
  };

  // Calculate wallet balance from transactions
  const calculateWalletBalance = async (userId) => {
    try {
      const transactionsRef = collection(db, "walletTransactions");
      const q = query(transactionsRef, where("userId", "==", userId));
      const querySnapshot = await getDocs(q);

      let balance = 0;
      querySnapshot.forEach((doc) => {
        const transaction = doc.data();
        if (transaction.status === "completed") {
          if (transaction.type === "credit") {
            balance += transaction.amount;
          } else if (transaction.type === "debit") {
            balance -= transaction.amount;
          }
        }
      });

      return balance;
    } catch (error) {
      console.error("Error calculating wallet balance:", error);
      return 0;
    }
  };

  // Fetch earnings data
  const fetchEarningsData = async () => {
    if (!user?.uid) return;

    try {
      setLoading(true);

      // Get wallet balance
      const balance = await calculateWalletBalance(user.uid);
      setWalletBalance(balance);

      // Get all transactions for this user (simplified query to avoid index requirement)
      const transactionsRef = collection(db, "walletTransactions");
      const userTransactionsQuery = query(
        transactionsRef,
        where("userId", "==", user.uid)
      );

      const allTransactionsSnapshot = await getDocs(userTransactionsQuery);
      let allEarnings = 0;
      const transactionsList = [];

      // Filter and process transactions in memory
      allTransactionsSnapshot.forEach((doc) => {
        const transaction = doc.data();

        // Only count completed credit transactions as earnings
        if (
          transaction.type === "credit" &&
          transaction.status === "completed"
        ) {
          allEarnings += transaction.amount;
          transactionsList.push({ id: doc.id, ...transaction });
        }
      });

      // Sort transactions by timestamp (most recent first)
      transactionsList.sort((a, b) => {
        const timeA = a.timestamp?.toMillis() || 0;
        const timeB = b.timestamp?.toMillis() || 0;
        return timeB - timeA;
      });

      setTotalEarnings(allEarnings);
      setRecentTransactions(transactionsList.slice(0, 10)); // Latest 10 transactions

      // Get period-specific earnings
      const { startDate, endDate } = getDateRange(selectedPeriod);
      let periodEarnings = 0;

      if (startDate && endDate) {
        transactionsList.forEach((transaction) => {
          const transactionDate = transaction.timestamp?.toDate();

          if (
            transactionDate &&
            transactionDate >= startDate &&
            transactionDate <= endDate
          ) {
            periodEarnings += transaction.amount;
          }
        });
      } else {
        periodEarnings = allEarnings; // For 'all' period
      }

      setCurrentPeriodEarnings(periodEarnings);

      // Get booking data (simplified query)
      const bookingsRef = collection(db, "bookings");
      const nurseBookingsQuery = query(
        bookingsRef,
        where("nurseId", "==", user.uid)
      );

      const bookingsSnapshot = await getDocs(nurseBookingsQuery);
      let totalBookingCount = 0;
      let periodBookings = 0;

      // Filter bookings in memory
      bookingsSnapshot.forEach((doc) => {
        const booking = doc.data();

        // Only count completed bookings
        if (booking.status === "completed") {
          totalBookingCount++;

          // Check if booking is in current period
          const { startDate, endDate } = getDateRange(selectedPeriod);
          if (startDate && endDate) {
            const bookingDate =
              booking.updatedAt?.toDate() || booking.createdAt?.toDate();
            if (
              bookingDate &&
              bookingDate >= startDate &&
              bookingDate <= endDate
            ) {
              periodBookings++;
            }
          } else {
            periodBookings = totalBookingCount; // For 'all' period
          }
        }
      });

      setTotalBookings(totalBookingCount);
      setCurrentPeriodBookings(periodBookings);
    } catch (error) {
      console.error("Error fetching earnings data:", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchEarningsData();
  }, [user?.uid, selectedPeriod]);

  const formatCurrency = (amount) => `₹${amount.toFixed(2)}`;

  const formatDate = (timestamp) => {
    if (!timestamp) return "N/A";
    return timestamp.toDate().toLocaleDateString("en-IN", {
      day: "numeric",
      month: "short",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  const getPeriodLabel = () => {
    switch (selectedPeriod) {
      case "today":
        return "Today";
      case "month":
        return "This Month";
      case "all":
        return "All Time";
      default:
        return "This Month";
    }
  };

  const handleWithdrawRequest = async () => {
    if (!user?.uid) return;
    if (user?.walletBalance < 1000) {
      alert("Minimum wallet balance Rs.1000");
      return;
    }
    setRequesting(true);
    try {
      const userRef = doc(db, "users", user.uid);
      await updateDoc(userRef, {
        requestToWithdraw: true,
      });
      Toast.show({
        type: "success",
        text1: "Sent Withdrawal Request",
        text2: "Your Payment will be executed shortly",
        visibilityTime: 3000,
        autoHide: true,
      });
    } catch (err) {
      console.error("Error setting withdraw request:", err);
      Toast.show({
        type: "error",
        text1: "Failed to send Withdrawal Request",
        text2: "Something went wrong!",
        visibilityTime: 3000,
        autoHide: true,
      });
    } finally {
      setRequesting(false);
    }
  };

  return (
    <SafeAreaView className="flex-1 bg-white">
      <ScrollView
        className="flex-1"
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={loading} onRefresh={fetchEarningsData} />
        }
      >
        {/* Header */}
        <View className="px-6 py-4 border-b border-gray-100">
          <Text className="text-2xl font-bold text-black">Earnings</Text>
          <Text className="text-gray-600 mt-1">
            Track your nursing service revenue
          </Text>
        </View>

        {/* Period Selector */}
        <View className="px-6 py-4">
          <View className="flex-row bg-gray-100 rounded-lg p-1">
            {["today", "month", "all"].map((period) => (
              <TouchableOpacity
                key={period}
                onPress={() => setSelectedPeriod(period)}
                className={`flex-1 py-2 rounded-md ${
                  selectedPeriod === period ? "bg-black" : "bg-transparent"
                }`}
              >
                <Text
                  className={`text-center font-medium ${
                    selectedPeriod === period ? "text-white" : "text-gray-600"
                  }`}
                >
                  {period === "today"
                    ? "Today"
                    : period === "month"
                    ? "Month"
                    : "All Time"}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        <>
          <View className="px-6 pb-6">
            {/* Current Wallet Balance */}
            <View className="bg-black p-6 rounded-2xl mb-4">
              <Text className="text-white opacity-80 text-sm font-medium">
                Current Balance
              </Text>
              <Text className="text-white text-3xl font-bold mt-1">
                {formatCurrency(user?.walletBalance)}
              </Text>
              <Text className="text-white opacity-60 text-xs mt-2">
                Available in wallet
              </Text>
            </View>

            {/* Period Stats */}
            <View className="flex-row mb-4">
              <View className="flex-1 bg-gray-50 p-4 rounded-xl mr-2">
                <Text className="text-gray-600 text-sm font-medium">
                  {getPeriodLabel()} Earnings
                </Text>
                <Text className="text-black text-xl font-bold mt-1">
                  {formatCurrency(currentPeriodEarnings)}
                </Text>
              </View>
              <View className="flex-1 bg-gray-50 p-4 rounded-xl ml-2">
                <Text className="text-gray-600 text-sm font-medium">
                  {getPeriodLabel()} Bookings
                </Text>
                <Text className="text-black text-xl font-bold mt-1">
                  {currentPeriodBookings}
                </Text>
              </View>
            </View>

            {/* Total Stats */}
            <View className="flex-row mb-6">
              <View className="flex-1 border border-gray-200 p-4 rounded-xl mr-2">
                <Text className="text-gray-600 text-sm font-medium">
                  Total Earnings
                </Text>
                <Text className="text-black text-lg font-bold mt-1">
                  {formatCurrency(totalEarnings)}
                </Text>
              </View>
              <View className="flex-1 border border-gray-200 p-4 rounded-xl ml-2">
                <Text className="text-gray-600 text-sm font-medium">
                  Total Bookings
                </Text>
                <Text className="text-black text-lg font-bold mt-1">
                  {totalBookings}
                </Text>
              </View>
            </View>

            {/* Average Per Booking */}
            {totalBookings > 0 && (
              <View className="bg-white border border-gray-200 p-4 rounded-xl mb-6">
                <Text className="text-gray-600 text-sm font-medium">
                  Average per Booking
                </Text>
                <Text className="text-black text-lg font-bold mt-1">
                  {formatCurrency(totalEarnings / totalBookings)}
                </Text>
              </View>
            )}
          </View>

          <View className="px-6 pb-6">
            <View className="flex-row justify-between items-center mb-4">
              <Text className="text-lg font-bold text-black">
                Recent Transactions
              </Text>
              <TouchableOpacity>
                <Text className="text-gray-600 text-sm">View All</Text>
              </TouchableOpacity>
            </View>

            {recentTransactions.length === 0 ? (
              <View className="bg-gray-50 p-6 rounded-xl items-center">
                <Text className="text-gray-500 text-center">
                  No transactions yet
                </Text>
                <Text className="text-gray-400 text-sm text-center mt-1">
                  Complete bookings to see earnings
                </Text>
              </View>
            ) : (
              <View className="space-y-3">
                {recentTransactions.map((transaction, index) => (
                  <View
                    key={transaction.id}
                    className="bg-white border border-gray-100 p-4 rounded-xl"
                  >
                    <View className="flex-row justify-between items-start">
                      <View className="flex-1">
                        <Text className="text-black font-medium text-sm">
                          {transaction.reason || "Booking Payment"}
                        </Text>
                        <Text className="text-gray-500 text-xs mt-1">
                          {formatDate(transaction.timestamp)}
                        </Text>
                      </View>
                      <View className="items-end">
                        <Text className="text-black font-bold">
                          +{formatCurrency(transaction.amount)}
                        </Text>
                        <View className="bg-green-100 px-2 py-1 rounded-full mt-1">
                          <Text className="text-green-800 text-xs font-medium">
                            {transaction.status}
                          </Text>
                        </View>
                      </View>
                    </View>
                  </View>
                ))}
              </View>
            )}
          </View>

          <TouchableOpacity
            disabled={user?.requestToWithdraw || requesting}
            onPress={handleWithdrawRequest}
            className={` border-2 border-gray-300 p-4 rounded-xl items-center mx-6 ${
              user?.requestToWithdraw ? "bg-gray-200" : "bg-black"
            }`}
          >
            {!requesting ? (
              <Text
                style={{
                  color: user?.requestToWithdraw ? "#5250508e" : "#fff",
                  fontWeight: "500",
                }}
              >
                {user?.requestToWithdraw
                  ? "Requested for Withdrawal"
                  : "Withdraw to Bank"}
              </Text>
            ) : (
              <ActivityIndicator size={"small"} color={"#fff"} />
            )}
          </TouchableOpacity>

          {/* <Link href="/withdrawalScreen" className="mx-4">
            <TouchableOpacity
              disabled
              className="bg-black border-2 border-gray-300 p-4 rounded-xl w-full"
            >
              <Text className="text-white font-medium text-center text-xl">
                Withdraw to Bank
              </Text>
            </TouchableOpacity>
          </Link> */}
        </>

        <View className="h-[100px]" />
      </ScrollView>
    </SafeAreaView>
  );
};

export default Earning;
