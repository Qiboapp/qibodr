import React, { useEffect, useState, useCallback, useMemo } from "react";
import {
  View,
  Text,
  Image,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  Linking,
  Alert,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useAuthStore } from "../../../../zustand/authStore";
import { auth, db } from "../../../../../FirebaseConfig";
import { Link, router, useFocusEffect } from "expo-router";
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
import { deleteAccount } from "../../../../utils/accountService";
import {
  EmailAuthProvider,
  reauthenticateWithCredential,
} from "firebase/auth";

const Profile = () => {
  const user = useAuthStore((state) => state.user);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [consultations, setConsultations] = useState([]);
  const [indexError, setIndexError] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const removeUser = useAuthStore((state) => state.removeUser);
  const [signingOut, setSigningOut] = useState(false);
  const [deletingAccount, setDeletingAccount] = useState(false);

  // Memoize user ID to prevent unnecessary re-renders
  const userId = user?.uid;

  const processConsultations = useCallback(
    async (querySnapshot, userData) => {
      const consultationsData = [];
      let totalEarnings = 0;
      let monthlyEarnings = 0;

      const currentMonth = new Date().getMonth();
      const currentYear = new Date().getFullYear();

      querySnapshot.forEach((doc) => {
        const consultation = { id: doc.id, ...doc.data() };
        consultationsData.push(consultation);

        // Calculate earnings
        if (
          consultation.status === "completed" &&
          consultation.finalAmountCharged
        ) {
          totalEarnings += consultation.finalAmountCharged;

          // Check if consultation was this month
          if (consultation.endedAt) {
            const endDate = consultation.endedAt.toDate();
            if (
              endDate.getMonth() === currentMonth &&
              endDate.getFullYear() === currentYear
            ) {
              monthlyEarnings += consultation.finalAmountCharged;
            }
          }
        }
      });

      // Sort consultations by date if we didn't get them pre-sorted
      if (indexError) {
        consultationsData.sort((a, b) => {
          const dateA = a.createdAt?.toDate() || new Date(0);
          const dateB = b.createdAt?.toDate() || new Date(0);
          return dateB - dateA;
        });
      }

      // Calculate weekly consultations
      const weeklyConsultations = [0, 0, 0, 0, 0, 0, 0]; // Sunday to Saturday
      const oneWeekAgo = new Date();
      oneWeekAgo.setDate(oneWeekAgo.getDate() - 7);

      consultationsData.forEach((consultation) => {
        if (consultation.endedAt) {
          const endDate = consultation.endedAt.toDate();
          if (endDate > oneWeekAgo && consultation.status === "completed") {
            const dayOfWeek = endDate.getDay(); // 0 = Sunday, 6 = Saturday
            weeklyConsultations[dayOfWeek]++;
          }
        }
      });

      // Calculate rating (you might want to fetch this from a reviews collection)
      const rating = userData.averageRating || 3.5;
      const reviewCount =
        userData.reviewCount ||
        consultationsData.filter((c) => c.isRated === true).length;

      const newStats = {
        totalEarnings,
        monthlyEarnings,
        totalConsultations: consultationsData.filter(
          (c) => c.status === "completed"
        ).length,
        monthlyConsultations: consultationsData.filter((c) => {
          if (c.endedAt && c.status === "completed") {
            const endDate = c.endedAt.toDate();
            return (
              endDate.getMonth() === currentMonth &&
              endDate.getFullYear() === currentYear
            );
          }
          return false;
        }).length,
        rating,
        reviewCount,
        weeklyConsultations,
        availabilityStatus: userData.availabilityStatus || "Available",
      };

      setStats(newStats);
      setConsultations(consultationsData);
    },
    [indexError]
  );

  const fetchUserStats = useCallback(
    async (isRefreshing = false) => {
      if (!userId) return;

      try {
        if (!isRefreshing) {
          setLoading(true);
        }
        setIndexError(false);

        // Fetch user's detailed data
        const userDocRef = doc(db, "users", userId);
        const userDoc = await getDoc(userDocRef);
        const userData = userDoc.exists() ? userDoc.data() : {};

        // First try the efficient query with ordering
        try {
          // Fetch consultation data with efficient query
          const consultationsRef = collection(db, "consultations");
          const q = query(
            consultationsRef,
            where("doctorId", "==", userId),
            orderBy("createdAt", "desc"),
            limit(100)
          );

          const querySnapshot = await getDocs(q);
          await processConsultations(querySnapshot, userData);
        } catch (error) {
          if (error.code === "failed-precondition") {
            console.log("Index not available, using alternative query");
            setIndexError(true);

            // Fallback: Query without ordering (less efficient but works without index)
            const consultationsRef = collection(db, "consultations");
            const q = query(
              consultationsRef,
              where("doctorId", "==", userId),
              limit(100)
            );

            const querySnapshot = await getDocs(q);
            await processConsultations(querySnapshot, userData);
          } else {
            throw error;
          }
        }
      } catch (error) {
        console.error("Error fetching user stats:", error);
      } finally {
        setLoading(false);
        if (isRefreshing) {
          setRefreshing(false);
        }
      }
    },
    [userId, processConsultations]
  );

  // Use useFocusEffect instead of useEffect for better performance
  // This will only run when the screen comes into focus
  useFocusEffect(
    useCallback(() => {
      if (userId) {
        fetchUserStats();
      }
    }, [userId, fetchUserStats])
  );

  const handleRefresh = useCallback(async () => {
    setRefreshing(true);
    await fetchUserStats(true);
  }, [fetchUserStats]);

  const formatCurrency = useCallback((amount) => {
    return `₹${amount?.toLocaleString("en-IN") || "0"}`;
  }, []);

  const renderStatCard = useCallback(
    (title, value, icon, subtitle = null, color = "#015FFF") => (
      <View style={styles.statCard} key={title}>
        <View style={styles.statHeader}>
          <View
            style={[styles.iconContainer, { backgroundColor: color + "20" }]}
          >
            <Ionicons name={icon} size={20} color={color} />
          </View>
          <Text style={styles.statTitle}>{title}</Text>
        </View>
        <Text style={styles.statValue}>{value}</Text>
        {subtitle && <Text style={styles.statSubtitle}>{subtitle}</Text>}
      </View>
    ),
    []
  );

  const renderWeeklyChart = useCallback(
    () => (
      <View style={styles.chartContainer}>
        <Text style={styles.chartTitle}>Weekly Consultations</Text>
        <View style={styles.chart}>
          {stats?.weeklyConsultations?.map((value, index) => (
            <View key={index} style={styles.chartBar}>
              <View
                style={[
                  styles.bar,
                  {
                    height:
                      (value / Math.max(...stats.weeklyConsultations, 1)) * 60,
                    backgroundColor:
                      index === new Date().getDay() ? "#015FFF" : "#e5e5e5",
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
    ),
    [stats?.weeklyConsultations]
  );

  const handleSignOut = useCallback(async () => {
    const currentUserId = userId || auth?.currentUser?.uid;
    setSigningOut(true);

    try {
      if (currentUserId && !!user.isAvailable) {
        try {
          // Update the isAvailable flag to false before signing out
          const userRef = doc(db, "users", currentUserId);
          await updateDoc(userRef, {
            isAvailable: false,
            isOnCall: false,
            lastOnline: serverTimestamp(),
          });
          console.log("✅ User availability set to false before sign out");
        } catch (updateError) {
          // Ignore error if document doesn't exist (e.g., after account deletion)
          if (updateError.code !== 'not-found') {
            console.error("Error updating user availability:", updateError);
          }
        }
      }

      // Now sign out
      await auth.signOut();
      await removeUser();
    } catch (error) {
      console.error("Error signing out:", error);
    } finally {
      setSigningOut(false);
    }
  }, [userId]);

  const handleDeleteAccount = useCallback(async () => {
    // First confirmation
    Alert.alert(
      "Delete Account",
      "Are you sure you want to delete your account? This action cannot be undone.",
      [
        {
          text: "Cancel",
          style: "cancel",
        },
        {
          text: "Continue",
          style: "destructive",
          onPress: () => {
            // Second confirmation (final warning)
            Alert.alert(
              "⚠️ Final Warning",
              "This will permanently delete:\n\n• Your account and profile\n• All your data\n• Your consultation history\n• Your Stream Chat account\n\nThis action is IRREVERSIBLE. Are you absolutely sure?",
              [
                {
                  text: "Cancel",
                  style: "cancel",
                },
                {
                  text: "Delete Permanently",
                  style: "destructive",
                  onPress: async () => {
                    setDeletingAccount(true);
                    try {
                      // Call Cloud Function to delete account
                      console.log("🗑️ Initiating account deletion...");
                      const result = await deleteAccount();

                      console.log("✅ Account deleted successfully:", result);

                      // Clear local state
                      await auth.signOut();
                      await removeUser();

                      // router.replace("/")

                      // Show success message
                      Alert.alert(
                        "Account Deleted",
                        "Your account has been permanently deleted.",
                        [
                          {
                            text: "OK",
                            // onPress: () => {
                            //   // Navigate to welcome screen
                            //   router.replace("/");
                            // },
                          },
                        ]
                      );
                    } catch (error) {
                      console.error("❌ Error deleting account:", error);

                      // Show error message
                      Alert.alert(
                        "Deletion Failed",
                        error.message || "Failed to delete account. Please try again or contact support.",
                        [{ text: "OK" }]
                      );
                    } finally {

                      setDeletingAccount(false);
                    }
                  },
                },
              ]
            );
          },
        },
      ]
    );
  }, [removeUser]);

  // Early return for loading state
  if (!userId) {
    return (
      <SafeAreaView className="flex-1 bg-white">
        <View
          style={[
            styles.container,
            { justifyContent: "center", alignItems: "center" },
          ]}
        >
          <Text>No user data available</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView className="flex-1 bg-white">
      <View style={styles.header}>
        <Text className="text-3xl font-bold text-gray-500">Profile</Text>
        <TouchableOpacity
          onPress={() => router.push("/edit-profile")}
          style={styles.settingsButton}
        >
          <Ionicons name="settings-outline" size={24} color="#666" />
        </TouchableOpacity>
      </View>

      {loading ? (
        <View
          style={[
            styles.container,
            { justifyContent: "center", alignItems: "center" },
          ]}
        >
          <ActivityIndicator size="large" color="#015FFF" />
          <Text style={{ marginTop: 16 }}>Loading profile data...</Text>
        </View>
      ) : (
        <ScrollView
          style={styles.container}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={handleRefresh} />
          }
        >
          {/* Profile Section */}
          <View style={styles.profileSection}>
            {user?.profilePhoto ? (
              <View style={styles.profileImageContainer}>
                <Image
                  source={{ uri: user?.profilePhoto }}
                  style={styles.profileImage}
                />
                <View
                  style={[
                    styles.statusIndicator,
                    { backgroundColor: "#22c55e" },
                  ]}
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
                  <Text
                    style={{ fontSize: 30, fontWeight: 800, color: "#000" }}
                  >
                    {user?.name?.[0]?.toUpperCase() || "U"}
                  </Text>
                </View>
                <View
                  style={[
                    styles.statusIndicator,
                    { backgroundColor: "#22c55e" },
                  ]}
                />
              </View>
            )}

            <View style={styles.profileInfo}>
              <Text style={styles.userName}>{user?.name || "User"}</Text>
              <Text style={styles.userEmail}>{user?.email}</Text>
              <Text style={styles.specialization}>{user?.specialization}</Text>
              <Text style={styles.hospital}>{user?.currentHospitalName}</Text>
            </View>

            <View style={styles.experienceContainer}>
              <Text style={styles.experienceText}>
                {user?.experienceYears || 0}y {user?.experienceMonths || 0}m
                Experience
              </Text>
              <View style={styles.ratingContainer}>
                <Ionicons name="star" size={16} color="#015FFF" />
                <Text style={styles.ratingText}>{stats?.rating || 0}</Text>
                <Text style={styles.reviewCount}>
                  ({stats?.reviewCount || 0} reviews)
                </Text>
              </View>
            </View>
          </View>

          {/* Stats Grid */}
          {stats && (
            <View style={styles.statsGrid}>
              <View style={styles.statsRow}>
                {renderStatCard(
                  "Total Earnings",
                  formatCurrency(user.walletBalance),
                  "wallet-outline",
                  "All time",
                  "#015FFF"
                )}
                {renderStatCard(
                  "This Month",
                  formatCurrency(stats.monthlyEarnings),
                  "trending-up-outline",
                  "Monthly earnings",
                  "#009900"
                )}
              </View>

              <View style={styles.statsRow}>
                {renderStatCard(
                  "Consultations",
                  stats.totalConsultations.toString(),
                  "people-outline",
                  "Total patients",
                  "#f97316"
                )}
                {renderStatCard(
                  "This Month",
                  stats.monthlyConsultations.toString(),
                  "calendar-outline",
                  "Monthly consultations",
                  "#6b7280"
                )}
              </View>
            </View>
          )}

          {/* Weekly Chart */}
          {stats && renderWeeklyChart()}

          {/* Quick Actions */}
          <View style={styles.quickActions}>
            <Text style={styles.sectionTitle}>Quick Actions</Text>

            <Link href={"/edit-profile"} prefetch asChild>
              <TouchableOpacity style={styles.actionItem}>
                <View style={styles.actionIcon}>
                  <Ionicons name="person-outline" size={20} color="#015FFF" />
                </View>
                <View style={styles.actionContent}>
                  <Text style={styles.actionTitle}>Edit Profile</Text>
                  <Text style={styles.actionSubtitle}>
                    Update your information
                  </Text>
                </View>
                <Ionicons name="chevron-forward" size={20} color="#ccc" />
              </TouchableOpacity>
            </Link>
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

          {/* Delete Account Button */}
          <View style={styles.deleteAccountContainer}>
            <TouchableOpacity
              style={styles.deleteAccountButton}
              onPress={handleDeleteAccount}
              disabled={deletingAccount}
            >
              <Ionicons name="trash-outline" size={20} color="#dc2626" />
              <Text style={styles.deleteAccountText}>
                {deletingAccount ? "Deleting Account..." : "Delete Account"}
              </Text>
            </TouchableOpacity>
            <Text style={styles.deleteAccountWarning}>
              ⚠️ This action is permanent and cannot be undone
            </Text>
          </View>

          <View className="h-[100px]" />
        </ScrollView>
      )}
    </SafeAreaView>
  );
};

// Keep the same styles object as before
const styles = {
  container: {
    flex: 1,
    backgroundColor: "#ffffff",
  },
  header: {
    paddingHorizontal: 20,
    paddingBottom: 10,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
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
    color: "#015FFF",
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
    backgroundColor: "#015FFF" + "10",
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
    paddingBottom: 20,
    marginTop: 20,
  },
  logoutButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#1f1f1fff",
    paddingVertical: 16,
    paddingHorizontal: 24,
    borderRadius: 12,
    // borderWidth: 1,
    // borderColor: "#fecaca",
  },
  logoutText: {
    fontSize: 16,
    fontWeight: "600",
    color: "#fff",
    marginLeft: 8,
  },
  deleteAccountContainer: {
    paddingHorizontal: 20,
    paddingBottom: 40,
    marginTop: 20,
  },
  deleteAccountButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#fef2f2",
    paddingVertical: 16,
    paddingHorizontal: 24,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: "#dc2626",
  },
  deleteAccountText: {
    fontSize: 16,
    fontWeight: "700",
    color: "#dc2626",
    marginLeft: 8,
  },
  deleteAccountWarning: {
    fontSize: 12,
    color: "#dc2626",
    textAlign: "center",
    marginTop: 8,
    fontWeight: "500",
  },
};

export default Profile;
