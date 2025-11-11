import React, { useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Dimensions,
  StatusBar,
  Animated,
  Image,
  ScrollView,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { useRouter } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";

const { width, height } = Dimensions.get("window");

const RoleSelectionScreen = () => {
  const router = useRouter();
  const [selectedRole, setSelectedRole] = useState(null);

  const handleRoleSelect = (role) => {
    setSelectedRole(role);
    // Add a slight delay for visual feedback
    setTimeout(() => {
      router.push(`/sign-up?role=${role}`);
    }, 200);
  };

  const roles = [
    {
      id: "doctor",
      title: "Doctor",
      subtitle: "Provide online consultations",
      description:
        "Connect with patients remotely and provide medical consultations through secure video calls.",
      icon: "medical",
      gradient: ["#667eea", "#764ba2"],
      features: [
        "Video Consultations",
        "Patient Management",
        "Prescription Tools",
        "Flexible Schedule",
      ],
    },
    {
      id: "nurse",
      title: "Nurse",
      subtitle: "Offer home care services",
      description:
        "Provide professional nursing care at patients' homes within your service area.",
      icon: "heart",
      gradient: ["#f093fb", "#f5576c"],
      features: [
        "Home Care Services",
        "Flexible Radius",
        "Patient Monitoring",
        "Professional Support",
      ],
    },
  ];

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="light-content" />

      <ScrollView showsVerticalScrollIndicator={false} styles={{ flex: 1 }}>
        {/* Header */}
        <View style={styles.header}>
          <View style={styles.headerContent}>
            <View style={styles.logoContainer}>
              {/* <View style={styles.logo}>
                                <Ionicons name="medical" size={32} color="#fff" />
                            </View> */}
              <Text style={styles.appName}>Qibo Partner</Text>
            </View>

            <View style={styles.headerText}>
              <Text style={styles.title}>Choose Your Role</Text>
              <Text style={styles.subtitle}>
                Join our healthcare platform and start making a difference
              </Text>
            </View>
          </View>
        </View>

        {/* Role Cards */}
        <View style={styles.rolesContainer}>
          {roles.map((role, index) => (
            <TouchableOpacity
              key={role.id}
              style={styles.roleCardContainer}
              onPress={() => handleRoleSelect(role.id)}
              activeOpacity={0.9}
            >
              <LinearGradient
                colors={role.gradient}
                style={[
                  styles.roleCard,
                  selectedRole === role.id && styles.selectedCard,
                ]}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
              >
                <View style={styles.cardHeader}>
                  <View style={styles.iconContainer}>
                    <Ionicons name={role.icon} size={32} color="#fff" />
                  </View>
                  <View style={styles.cardTitleContainer}>
                    <Text style={styles.cardTitle}>{role.title}</Text>
                    <Text style={styles.cardSubtitle}>{role.subtitle}</Text>
                  </View>
                  <View style={styles.arrowContainer}>
                    <Ionicons
                      name="chevron-forward"
                      size={24}
                      color="rgba(255,255,255,0.8)"
                    />
                  </View>
                </View>

                <Text style={styles.cardDescription}>{role.description}</Text>

                <View style={styles.featuresContainer}>
                  {role.features.map((feature, idx) => (
                    <View key={idx} style={styles.featureItem}>
                      <Ionicons
                        name="checkmark-circle"
                        size={16}
                        color="#fff"
                      />
                      <Text style={styles.featureText}>{feature}</Text>
                    </View>
                  ))}
                </View>

                {selectedRole === role.id && (
                  <View style={styles.selectedOverlay}>
                    <Ionicons name="checkmark-circle" size={24} color="#fff" />
                  </View>
                )}
              </LinearGradient>
            </TouchableOpacity>
          ))}
        </View>

        {/* Bottom Section */}
        <View style={styles.bottomSection}>
          <View style={styles.benefitsContainer}>
            <Text style={styles.benefitsTitle}>Why join us?</Text>
            <View style={styles.benefitsList}>
              <View style={styles.benefitItem}>
                <Ionicons name="shield-checkmark" size={20} color="#667eea" />
                <Text style={styles.benefitText}>
                  Secure & Verified Platform
                </Text>
              </View>
              <View style={styles.benefitItem}>
                <Ionicons name="trending-up" size={20} color="#667eea" />
                <Text style={styles.benefitText}>Grow Your Practice</Text>
              </View>
              <View style={styles.benefitItem}>
                <Ionicons name="people" size={20} color="#667eea" />
                <Text style={styles.benefitText}>Connect with Patients</Text>
              </View>
            </View>
          </View>

          <TouchableOpacity
            style={styles.signInContainer}
            onPress={() => router.push("/sign-in")}
          >
            <Text style={styles.signInText}>
              Already have an account?{" "}
              <Text style={styles.signInLink}>Sign In</Text>
            </Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#1a1a2e",
  },
  header: {
    paddingTop: 20,
    paddingHorizontal: 24,
    paddingBottom: 32,
  },
  headerContent: {
    alignItems: "center",
  },
  logoContainer: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 24,
  },
  logo: {
    width: 48,
    height: 48,
    backgroundColor: "rgba(255,255,255,0.1)",
    borderRadius: 24,
    alignItems: "center",
    justifyContent: "center",
    marginRight: 12,
  },
  appName: {
    fontSize: 24,
    fontWeight: "700",
    color: "#fff",
  },
  headerText: {
    alignItems: "center",
  },
  title: {
    fontSize: 32,
    fontWeight: "800",
    color: "#fff",
    marginBottom: 8,
    textAlign: "center",
  },
  subtitle: {
    fontSize: 16,
    color: "rgba(255,255,255,0.8)",
    textAlign: "center",
    lineHeight: 24,
    maxWidth: width * 0.8,
  },
  rolesContainer: {
    flex: 1,
    paddingHorizontal: 24,
    justifyContent: "center",
  },
  roleCardContainer: {
    marginBottom: 20,
  },
  roleCard: {
    borderRadius: 20,
    padding: 24,
    elevation: 8,
    shadowColor: "#000",
    shadowOffset: {
      width: 0,
      height: 4,
    },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    position: "relative",
    overflow: "hidden",
  },
  selectedCard: {
    transform: [{ scale: 1.02 }],
  },
  cardHeader: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 16,
  },
  iconContainer: {
    width: 56,
    height: 56,
    backgroundColor: "rgba(255,255,255,0.2)",
    borderRadius: 28,
    alignItems: "center",
    justifyContent: "center",
    marginRight: 16,
  },
  cardTitleContainer: {
    flex: 1,
  },
  cardTitle: {
    fontSize: 24,
    fontWeight: "700",
    color: "#fff",
    marginBottom: 4,
  },
  cardSubtitle: {
    fontSize: 14,
    color: "rgba(255,255,255,0.8)",
  },
  arrowContainer: {
    padding: 4,
  },
  cardDescription: {
    fontSize: 15,
    color: "rgba(255,255,255,0.9)",
    lineHeight: 22,
    marginBottom: 20,
  },
  featuresContainer: {
    gap: 10,
  },
  featureItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  featureText: {
    fontSize: 14,
    color: "rgba(255,255,255,0.9)",
    fontWeight: "500",
  },
  selectedOverlay: {
    position: "absolute",
    top: 16,
    right: 16,
    width: 32,
    height: 32,
    backgroundColor: "rgba(255,255,255,0.2)",
    borderRadius: 16,
    alignItems: "center",
    justifyContent: "center",
  },
  bottomSection: {
    paddingHorizontal: 24,
    paddingBottom: 32,
  },
  benefitsContainer: {
    backgroundColor: "rgba(255,255,255,0.05)",
    borderRadius: 16,
    padding: 20,
    marginBottom: 24,
  },
  benefitsTitle: {
    fontSize: 18,
    fontWeight: "600",
    color: "#fff",
    marginBottom: 16,
    textAlign: "center",
  },
  benefitsList: {
    gap: 12,
  },
  benefitItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  benefitText: {
    fontSize: 14,
    color: "rgba(255,255,255,0.8)",
    fontWeight: "500",
  },
  signInContainer: {
    alignItems: "center",
    paddingVertical: 16,
  },
  signInText: {
    fontSize: 16,
    color: "rgba(255,255,255,0.7)",
  },
  signInLink: {
    color: "#667eea",
    fontWeight: "600",
  },
});

export default RoleSelectionScreen;
