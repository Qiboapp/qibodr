import React, { useEffect, useState } from "react";
import {
  View,
  Text,
  Image,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  Linking,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useAuthStore } from "../../../../zustand/authStore";
import { auth, db } from "../../../../../FirebaseConfig";
import { router } from "expo-router";
import {
  doc,
  getDoc,
  collection,
  query,
  where,
  getDocs,
  orderBy,
  limit,
  updateDoc,
  serverTimestamp,
} from "firebase/firestore";
import { RefreshControl } from "react-native-gesture-handler";
import { SafeAreaView } from "react-native-safe-area-context";

const Profile = () => {
  const user = useAuthStore((state) => state.user);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [bookings, setBookings] = useState([]);
  const [indexError, setIndexError] = useState(false);
  const removeUser = useAuthStore((state) => state.removeUser);
  const [signingOut, setSigningOut] = useState(false);

  // console.log("USER:", user);

  const fetchUserStats = async () => {
    if (!user?.uid) return;

    try {
      setLoading(true);
      setIndexError(false);

      // Fetch user's detailed data
      const userDocRef = doc(db, "users", user.uid);
      const userDoc = await getDoc(userDocRef);
      const userData = userDoc.exists() ? userDoc.data() : {};

      // First try the efficient query with ordering
      try {
        // Fetch booking data with efficient query
        const bookingsRef = collection(db, "bookings");
        const q = query(
          bookingsRef,
          where("nurseId", "==", user.uid),
          orderBy("createdAt", "desc"),
          limit(100)
        );

        const querySnapshot = await getDocs(q);
        await processBookings(querySnapshot, userData);
      } catch (error) {
        if (error.code === "failed-precondition") {
          console.log("Index not available, using alternative query");
          setIndexError(true);

          // Fallback: Query without ordering (less efficient but works without index)
          const bookingsRef = collection(db, "bookings");
          const q = query(
            bookingsRef,
            where("nurseId", "==", user.uid),
            limit(100)
          );

          const querySnapshot = await getDocs(q);
          await processBookings(querySnapshot, userData);
        } else {
          throw error;
        }
      }
    } catch (error) {
      console.error("Error fetching user stats:", error);
    } finally {
      setLoading(false);
    }
  };

  const processBookings = async (querySnapshot, userData) => {
    const bookingsData = [];
    let totalEarnings = 0;
    let monthlyEarnings = 0;

    const currentMonth = new Date().getMonth();
    const currentYear = new Date().getFullYear();

    querySnapshot.forEach((doc) => {
      const booking = { id: doc.id, ...doc.data() };
      bookingsData.push(booking);

      // Calculate earnings from completed bookings only
      if (booking.status === "completed" && booking.totalAmount) {
        totalEarnings += booking.totalAmount;

        // Check if booking was completed this month
        if (booking.updatedAt || booking.completedAt) {
          const completedDate = (
            booking.completedAt || booking.updatedAt
          ).toDate();
          if (
            completedDate.getMonth() === currentMonth &&
            completedDate.getFullYear() === currentYear
          ) {
            monthlyEarnings += booking.totalAmount;
          }
        }
      }
    });

    // Sort bookings by date if we didn't get them pre-sorted
    if (indexError) {
      bookingsData.sort((a, b) => {
        const dateA = a.createdAt?.toDate() || new Date(0);
        const dateB = b.createdAt?.toDate() || new Date(0);
        return dateB - dateA;
      });
    }

    // Calculate weekly bookings
    const weeklyBookings = [0, 0, 0, 0, 0, 0, 0]; // Sunday to Saturday
    const oneWeekAgo = new Date();
    oneWeekAgo.setDate(oneWeekAgo.getDate() - 7);

    bookingsData.forEach((booking) => {
      if (booking.completedAt || booking.updatedAt) {
        const completedDate = (
          booking.completedAt || booking.updatedAt
        ).toDate();
        if (completedDate > oneWeekAgo && booking.status === "completed") {
          const dayOfWeek = completedDate.getDay(); // 0 = Sunday, 6 = Saturday
          weeklyBookings[dayOfWeek]++;
        }
      }
    });

    // Calculate rating (you might want to fetch this from a reviews collection)
    const rating = userData?.averageRating;
    const reviewCount = bookingsData?.filter((b) => b?.isRated === true).length;

    setStats({
      totalEarnings,
      monthlyEarnings,
      totalBookings: bookingsData.filter((b) => b.status === "completed")
        .length,
      monthlyBookings: bookingsData.filter((b) => {
        if ((b.completedAt || b.updatedAt) && b.status === "completed") {
          const completedDate = (b.completedAt || b.updatedAt).toDate();
          return (
            completedDate.getMonth() === currentMonth &&
            completedDate.getFullYear() === currentYear
          );
        }
        return false;
      }).length,
      rating,
      reviewCount,
      weeklyBookings,
      availabilityStatus: userData.availabilityStatus || "Available",
    });

    setBookings(bookingsData);
  };

  useEffect(() => {
    fetchUserStats();
  }, [user?.uid]);

  const formatCurrency = (amount) => {
    return `₹${amount?.toLocaleString("en-IN") || "0"}`;
  };

  const renderStatCard = (
    title,
    value,
    icon,
    subtitle = null,
    color = "#000000"
  ) => (
    <View style={styles.statCard}>
      <View style={styles.statHeader}>
        <View style={[styles.iconContainer, { backgroundColor: color + "20" }]}>
          <Ionicons name={icon} size={20} color={color} />
        </View>
        <Text style={styles.statTitle}>{title}</Text>
      </View>
      <Text style={styles.statValue}>{value}</Text>
      {subtitle && <Text style={styles.statSubtitle}>{subtitle}</Text>}
    </View>
  );

  const renderWeeklyChart = () => (
    <View style={styles.chartContainer}>
      <Text style={styles.chartTitle}>Weekly Bookings</Text>
      <View style={styles.chart}>
        {stats?.weeklyBookings?.map((value, index) => (
          <View key={index} style={styles.chartBar}>
            <View
              style={[
                styles.bar,
                {
                  height: (value / Math.max(...stats.weeklyBookings, 1)) * 60,
                  backgroundColor:
                    index === new Date().getDay() ? "#000000" : "#e5e5e5",
                },
              ]}
            />
            <Text style={styles.barLabel}>
              {["S", "M", "T", "W", "T", "F", "S"][index]}
            </Text>
          </View>
        ))}
      </View>
    </View>
  );

  const handleSignOut = async () => {
    setSigningOut(true);

    try {
      // Get the current user ID
      // const userId = user?.uid || auth?.currentUser?.uid;

      // if (userId) {
      //   // Update the isAvailable flag to false before signing out
      //   const userRef = doc(db, "users", userId);
      //   await updateDoc(userRef, {
      //     isAvailable: false,
      //     lastOnline: serverTimestamp(), // Optional: add a timestamp for when they went offline
      //   });
      //   console.log("✅ User availability set to false before sign out");
      // }
      // Now sign out
      await auth.signOut();
      removeUser();
      console.log("✅ Signed out successfully");
    } catch (error) {
      console.error("Error signing out:", error);
    } finally {
      setSigningOut(false);
    }
  };

  if (loading) {
    return (
      <View
        style={[
          styles.container,
          { justifyContent: "center", alignItems: "center" },
        ]}
      >
        <ActivityIndicator size="large" color="#000000" />
        <Text style={{ marginTop: 16, color: "#6b7280" }}>
          Loading profile data...
        </Text>
      </View>
    );
  }

  return (
    <SafeAreaView className="flex-1 bg-white">
      <View style={styles.header}>
        <Text className="text-2xl font-bold text-black">Profile</Text>
        <TouchableOpacity
          onPress={() => {
            console.log(JSON.stringify(user, null, 2));
            // router.push("/edit-profile")
          }}
          style={styles.settingsButton}
        >
          <Ionicons name="settings-outline" size={24} color="#6b7280" />
        </TouchableOpacity>
      </View>

      <ScrollView
        style={styles.container}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={loading} onRefresh={fetchUserStats} />
        }
      >
        {/* Header */}

        {/* Index Warning (if needed) */}
        {indexError && (
          <View style={styles.indexWarning}>
            <Ionicons name="warning" size={16} color="#92400e" />
            <Text style={styles.indexWarningText}>
              Database index missing. Performance may be slower.
            </Text>
            <TouchableOpacity
              style={styles.indexButton}
              onPress={handleCreateIndex}
            >
              <Text style={styles.indexButtonText}>Fix</Text>
            </TouchableOpacity>
          </View>
        )}

        {/* Profile Section */}
        <View style={styles.profileSection}>
          {user?.profilePhoto ? (
            <View style={styles.profileImageContainer}>
              <Image
                source={{
                  uri: user?.profilePhoto,
                }}
                style={styles.profileImage}
              />
              <View
                style={[styles.statusIndicator, { backgroundColor: "#22c55e" }]}
              />
            </View>
          ) : (
            <View style={styles.profileImageContainer}>
              <View
                style={[
                  { justifyContent: "center", alignItems: "center" },
                  styles.profileImage,
                ]}
              >
                <Text style={{ fontSize: 30, fontWeight: 800, color: "#000" }}>
                  {user?.name[0]?.toUpperCase()}
                </Text>
              </View>
              <View
                style={[styles.statusIndicator, { backgroundColor: "#22c55e" }]}
              />
            </View>
          )}

          <View style={styles.profileInfo}>
            <Text style={styles.userName}>{user.name}</Text>
            <Text style={styles.userEmail}>{user.email}</Text>
            <Text style={styles.specialization}>
              {user.specialization
                ?.replace(/_/g, " ")
                .replace(/\b\w/g, (l) => l.toUpperCase()) || "Registered Nurse"}
            </Text>
            <Text style={styles.hospital}>
              {user.currentHospitalName || "Home Healthcare"}
            </Text>
          </View>

          <View style={styles.experienceContainer}>
            <Text style={styles.experienceText}>
              {user.experienceYears || 2}y {user.experienceMonths || 6}m
              Experience
            </Text>
            <View style={styles.ratingContainer}>
              <Ionicons name="star" size={16} color="#000000" />
              <Text style={styles.ratingText}>
                {stats?.rating?.toFixed(1) || "4.8"}
              </Text>
              <Text style={styles.reviewCount}>
                ({stats?.reviewCount || 0} reviews)
              </Text>
            </View>
          </View>
        </View>

        {/* Stats Grid */}
        <View style={styles.statsGrid}>
          <View style={styles.statsRow}>
            {renderStatCard(
              "Total Earnings",
              formatCurrency(stats?.totalEarnings),
              "wallet-outline",
              "All time",
              "#000000"
            )}
            {renderStatCard(
              "This Month",
              formatCurrency(stats?.monthlyEarnings),
              "trending-up-outline",
              "Monthly earnings",
              "#6b7280"
            )}
          </View>

          <View style={styles.statsRow}>
            {renderStatCard(
              "Total Bookings",
              (stats?.totalBookings || 0).toString(),
              "people-outline",
              "Completed services",
              "#000000"
            )}
            {renderStatCard(
              "This Month",
              (stats?.monthlyBookings || 0).toString(),
              "calendar-outline",
              "Monthly bookings",
              "#6b7280"
            )}
          </View>
        </View>

        {/* Weekly Chart */}
        {stats && renderWeeklyChart()}

        {/* Quick Actions */}
        <View style={styles.quickActions}>
          <Text style={styles.sectionTitle}>Quick Actions</Text>

          {/* <TouchableOpacity
          style={styles.actionItem}
          onPress={() => router.push('/earnings')}
        >
          <View style={styles.actionIcon}>
            <Ionicons name="card-outline" size={20} color="#000000" />
          </View>
          <View style={styles.actionContent}>
            <Text style={styles.actionTitle}>Earnings Report</Text>
            <Text style={styles.actionSubtitle}>Detailed financial report</Text>
          </View>
          <Ionicons name="chevron-forward" size={20} color="#ccc" />
        </TouchableOpacity> */}

          <TouchableOpacity
            onPress={() => router.push("/edit-profile")}
            style={styles.actionItem}
          >
            <View style={styles.actionIcon}>
              <Ionicons name="person-outline" size={20} color="#000000" />
            </View>
            <View style={styles.actionContent}>
              <Text style={styles.actionTitle}>Edit Profile</Text>
              <Text style={styles.actionSubtitle}>Update your information</Text>
            </View>
            <Ionicons name="chevron-forward" size={20} color="#ccc" />
          </TouchableOpacity>

          {/* <TouchableOpacity
          style={styles.actionItem}
          onPress={() => router.push('/availability')}
        >
          <View style={styles.actionIcon}>
            <Ionicons name="time-outline" size={20} color="#000000" />
          </View>
          <View style={styles.actionContent}>
            <Text style={styles.actionTitle}>Manage Availability</Text>
            <Text style={styles.actionSubtitle}>Set your working hours</Text>
          </View>
          <Ionicons name="chevron-forward" size={20} color="#ccc" />
        </TouchableOpacity> */}

          <TouchableOpacity
            style={styles.actionItem}
            onPress={() => router.push("/")}
          >
            <View style={styles.actionIcon}>
              <Ionicons name="star-outline" size={20} color="#000000" />
            </View>
            <View style={styles.actionContent}>
              <Text style={styles.actionTitle}>Reviews & Ratings</Text>
              <Text style={styles.actionSubtitle}>View patient feedback</Text>
            </View>
            <Ionicons name="chevron-forward" size={20} color="#ccc" />
          </TouchableOpacity>
        </View>

        {/* Logout Button */}
        <View style={styles.logoutContainer}>
          <TouchableOpacity
            style={styles.logoutButton}
            onPress={handleSignOut}
            disabled={signingOut}
          >
            <Ionicons name="log-out-outline" size={20} color="#ef4444" />
            <Text style={styles.logoutText}>
              {signingOut ? "Logging Out..." : "Logout"}
            </Text>
          </TouchableOpacity>
        </View>

        <View className="h-[100px]" />
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = {
  container: {
    flex: 1,
    backgroundColor: "#ffffff",
  },
  header: {
    paddingTop: 10,
    paddingHorizontal: 20,
    // paddingBottom: 20,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  indexWarning: {
    backgroundColor: "#fffbeb",
    borderColor: "#f59e0b",
    borderWidth: 1,
    borderRadius: 8,
    padding: 12,
    marginHorizontal: 20,
    marginBottom: 16,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    flexWrap: "wrap",
  },
  indexWarningText: {
    color: "#92400e",
    flex: 1,
    marginHorizontal: 8,
    fontSize: 12,
  },
  indexButton: {
    backgroundColor: "#f59e0b",
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 4,
  },
  indexButtonText: {
    color: "#ffffff",
    fontSize: 12,
    fontWeight: "500",
  },
  settingsButton: {
    padding: 8,
  },
  profileSection: {
    paddingHorizontal: 20,
    alignItems: "center",
    marginBottom: 30,
  },
  profileImageContainer: {
    position: "relative",
    marginBottom: 16,
  },
  profileImage: {
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: "#f3f4f6",
  },
  statusIndicator: {
    position: "absolute",
    bottom: 5,
    right: 5,
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 3,
    borderColor: "#ffffff",
  },
  profileInfo: {
    alignItems: "center",
    marginBottom: 16,
  },
  userName: {
    fontSize: 24,
    fontWeight: "700",
    color: "#111827",
    marginBottom: 4,
  },
  userEmail: {
    fontSize: 14,
    color: "#6b7280",
    marginBottom: 8,
  },
  specialization: {
    fontSize: 16,
    fontWeight: "600",
    color: "#000000",
    marginBottom: 4,
  },
  hospital: {
    fontSize: 14,
    color: "#374151",
  },
  experienceContainer: {
    alignItems: "center",
  },
  experienceText: {
    fontSize: 14,
    color: "#6b7280",
    marginBottom: 8,
  },
  ratingContainer: {
    flexDirection: "row",
    alignItems: "center",
  },
  ratingText: {
    fontSize: 16,
    fontWeight: "600",
    color: "#111827",
    marginLeft: 4,
    marginRight: 8,
  },
  reviewCount: {
    fontSize: 14,
    color: "#6b7280",
  },
  statsGrid: {
    paddingHorizontal: 20,
    marginBottom: 30,
  },
  statsRow: {
    flexDirection: "row",
    marginBottom: 16,
    gap: 16,
  },
  statCard: {
    flex: 1,
    backgroundColor: "#f9fafb",
    padding: 16,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#e5e7eb",
  },
  statHeader: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 12,
  },
  iconContainer: {
    width: 32,
    height: 32,
    borderRadius: 8,
    alignItems: "center",
    justifyContent: "center",
    marginRight: 8,
  },
  statTitle: {
    fontSize: 12,
    color: "#6b7280",
    fontWeight: "500",
    flex: 1,
  },
  statValue: {
    fontSize: 20,
    fontWeight: "700",
    color: "#111827",
    marginBottom: 4,
  },
  statSubtitle: {
    fontSize: 11,
    color: "#9ca3af",
  },
  chartContainer: {
    paddingHorizontal: 20,
    marginBottom: 30,
  },
  chartTitle: {
    fontSize: 18,
    fontWeight: "600",
    color: "#111827",
    marginBottom: 16,
  },
  chart: {
    flexDirection: "row",
    alignItems: "flex-end",
    justifyContent: "space-between",
    height: 80,
    paddingHorizontal: 10,
  },
  chartBar: {
    alignItems: "center",
    flex: 1,
  },
  bar: {
    width: 20,
    backgroundColor: "#e5e5e5",
    borderRadius: 2,
    marginBottom: 8,
  },
  barLabel: {
    fontSize: 12,
    color: "#6b7280",
  },
  quickActions: {
    paddingHorizontal: 20,
    marginBottom: 40,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: "600",
    color: "#111827",
    marginBottom: 16,
  },
  actionItem: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: "#f3f4f6",
  },
  actionIcon: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: "#00000010",
    alignItems: "center",
    justifyContent: "center",
    marginRight: 16,
  },
  actionContent: {
    flex: 1,
  },
  actionTitle: {
    fontSize: 16,
    fontWeight: "600",
    color: "#111827",
    marginBottom: 2,
  },
  actionSubtitle: {
    fontSize: 14,
    color: "#6b7280",
  },
  logoutContainer: {
    paddingHorizontal: 20,
    paddingBottom: 40,
    marginTop: 20,
  },
  logoutButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#fef2f2",
    paddingVertical: 16,
    paddingHorizontal: 24,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#fecaca",
  },
  logoutText: {
    fontSize: 16,
    fontWeight: "600",
    color: "#ef4444",
    marginLeft: 8,
  },
};

export default Profile;
