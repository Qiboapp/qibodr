import React, { useState, useEffect, useCallback, useRef } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Image,
  Alert,
  ActivityIndicator,
  FlatList,
} from "react-native";
import { TextInput } from "react-native-paper";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import * as ImagePicker from "expo-image-picker";
import DateTimePicker from "@react-native-community/datetimepicker";
import { doc, updateDoc, serverTimestamp } from "firebase/firestore";
import { ref, uploadBytes, getDownloadURL } from "firebase/storage";
import { db, storage } from "../../../../FirebaseConfig";
import { useAuthStore } from "../../../zustand/authStore";
import { router } from "expo-router";
import AutoCompleteTextInput from "../../components/AutoCompleteTextInput";

const SPECIALIZATIONS = [
  "General Nursing",
  "Critical Care Nursing",
  "Emergency Nursing",
  "Pediatric Nursing",
  "Geriatric Nursing",
  "Psychiatric Nursing",
  "Surgical Nursing",
  "Obstetric Nursing",
  "Oncology Nursing",
  "Cardiac Nursing",
  "Orthopedic Nursing",
  "ICU Nursing",
  "Home Care Nursing",
  "Palliative Care Nursing",
  "Community Health Nursing",
  "Infection Control Nursing",
  "Dialysis Nursing",
  "Operating Room Nursing",
];

const LANGUAGES = [
  "English",
  "Hindi",
  "Bengali",
  "Telugu",
  "Marathi",
  "Tamil",
  "Gujarati",
  "Urdu",
  "Kannada",
  "Malayalam",
  "Punjabi",
  "Assamese",
  "Odia",
];

const ACCOUNT_TYPES = ["Savings", "Current"];

const EditNurseProfileScreen = () => {
  const user = useAuthStore((state) => state.user);
  const setUser = useAuthStore((state) => state.setUser);

  // console.log("USER===", user);

  // Refs to prevent unnecessary re-renders
  const initialDataSet = useRef(false);
  const isUpdating = useRef(false);

  const [loading, setLoading] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [showSpecModal, setShowSpecModal] = useState(false);
  const [showLanguageModal, setShowLanguageModal] = useState(false);
  const [showAccountTypeModal, setShowAccountTypeModal] = useState(false);

  // Initialize form data with proper default values
  const getInitialFormData = useCallback(
    () => ({
      name: user?.name || "",
      phone: user?.phone || "",
      dateOfBirth: user?.dateOfBirth
        ? new Date(user.dateOfBirth)
        : new Date(2000, 0, 1),
      gender: user?.gender || "",
      profilePhoto: user?.profilePhoto || null,
      languages: user?.languages || [],
      specialization: user?.specialization || "",
      licenseNumber: user?.licenseNumber || "",
      experienceYears: user?.experienceYears?.toString() || "",
      experienceMonths: user?.experienceMonths?.toString() || "",
      registrationCouncil: user?.registrationCouncil || "",
      currentHospitalName: user?.currentHospitalName || "",
      education:
        user?.education && user.education.length > 0
          ? user.education
          : [{ degree: "", institute: "", year: "" }],
      hourlyRate: user?.hourlyRate?.toString() || "",
      currency: user?.currency || "INR",
      bankDetails: user?.bankDetails || {
        accountHolderName: "",
        accountNumber: "",
        bankName: "",
        branchName: "",
        ifscCode: "",
        accountType: "",
        upiId: "",
      },
      address: user?.address || {
        street: "",
        city: "",
        state: "",
        pincode: "",
        country: "India",
        coordinates: null,
      },
      serviceRadius: user?.serviceRadius || 10,
      licenseDocument: user?.licenseDocument || null,
      hospitalIdentityDocument: user?.hospitalIdentityDocument || null,
    }),
    [user]
  );

  const [formData, setFormData] = useState(getInitialFormData);

  // Initialize form data only once when user is first loaded
  useEffect(() => {
    if (user && !initialDataSet.current) {
      console.log("Setting initial form data");
      setFormData(getInitialFormData());
      initialDataSet.current = true;
    }
  }, [user, getInitialFormData]);

  // Memoized update functions to prevent unnecessary re-renders
  const updateFormData = useCallback((field, value) => {
    if (isUpdating.current) return;

    setFormData((prev) => {
      if (prev[field] === value) return prev; // Prevent unnecessary updates
      return { ...prev, [field]: value };
    });
  }, []);

  const updateAddress = useCallback((field, value) => {
    if (isUpdating.current) return;

    setFormData((prev) => {
      if (prev.address[field] === value) return prev;
      return {
        ...prev,
        address: { ...prev.address, [field]: value },
      };
    });
  }, []);

  const updateBankDetails = useCallback((field, value) => {
    if (isUpdating.current) return;

    setFormData((prev) => {
      if (prev.bankDetails[field] === value) return prev;
      return {
        ...prev,
        bankDetails: { ...prev.bankDetails, [field]: value },
      };
    });
  }, []);

  const updateEducation = useCallback((index, field, value) => {
    if (isUpdating.current) return;

    setFormData((prev) => {
      const updatedEducation = [...prev.education];
      if (updatedEducation[index][field] === value) return prev;

      updatedEducation[index][field] = value;
      return { ...prev, education: updatedEducation };
    });
  }, []);

  const addEducation = useCallback(() => {
    setFormData((prev) => ({
      ...prev,
      education: [...prev.education, { degree: "", institute: "", year: "" }],
    }));
  }, []);

  const removeEducation = useCallback(
    (index) => {
      if (formData.education.length > 1) {
        setFormData((prev) => {
          const updatedEducation = [...prev.education];
          updatedEducation.splice(index, 1);
          return { ...prev, education: updatedEducation };
        });
      }
    },
    [formData.education.length]
  );

  const toggleLanguage = useCallback((language) => {
    setFormData((prev) => {
      const currentLanguages = [...prev.languages];
      const index = currentLanguages.indexOf(language);

      if (index > -1) {
        currentLanguages.splice(index, 1);
      } else {
        currentLanguages.push(language);
      }

      return { ...prev, languages: currentLanguages };
    });
  }, []);

  const uploadImageToStorage = useCallback(
    async (imageUri, path) => {
      try {
        setUploading(true);
        const response = await fetch(imageUri);
        const blob = await response.blob();
        const storageRef = ref(storage, `nurses/${user.uid}/${path}`);
        await uploadBytes(storageRef, blob);
        const downloadURL = await getDownloadURL(storageRef);
        return downloadURL;
      } catch (error) {
        console.error("Error uploading image:", error);
        throw error;
      } finally {
        setUploading(false);
      }
    },
    [user?.uid]
  );

  const pickImage = useCallback(
    async (type) => {
      try {
        const { status } =
          await ImagePicker.requestMediaLibraryPermissionsAsync();
        if (status !== "granted") {
          Alert.alert(
            "Permission needed",
            "Please grant camera roll permissions"
          );
          return;
        }

        const result = await ImagePicker.launchImageLibraryAsync({
          mediaTypes: ImagePicker.MediaTypeOptions.Images,
          allowsEditing: true,
          aspect: type === "profile" ? [1, 1] : [4, 3],
          quality: 0.8,
        });

        if (!result.canceled) {
          const imageUrl = await uploadImageToStorage(
            result.assets[0].uri,
            type === "profile"
              ? "profile-photo.jpg"
              : type === "license"
              ? "license-document.jpg"
              : "hospital-id.jpg"
          );

          if (type === "profile") {
            updateFormData("profilePhoto", imageUrl);
          } else if (type === "license") {
            updateFormData("licenseDocument", imageUrl);
          } else if (type === "hospital") {
            updateFormData("hospitalIdentityDocument", imageUrl);
          }
        }
      } catch (error) {
        console.error("Error picking image:", error);
        Alert.alert("Error", "Failed to upload image. Please try again.");
      }
    },
    [uploadImageToStorage, updateFormData]
  );

  const submitProfile = useCallback(async () => {
    if (loading || !user?.uid) return;

    setLoading(true);
    isUpdating.current = true;

    try {
      // Prepare profile data
      const profileData = {
        uid: user.uid,
        name: formData.name,
        email: user.email,
        phone: formData.phone,
        role: "nurse",
        gender: formData.gender,
        dateOfBirth: formData.dateOfBirth.toISOString(),
        profilePhoto: formData.profilePhoto,
        specialization: formData.specialization.toLowerCase(),
        licenseNumber: formData.licenseNumber,
        experienceYears: parseInt(formData.experienceYears) || 0,
        experienceMonths: parseInt(formData.experienceMonths) || 0,
        registrationCouncil: formData.registrationCouncil,
        currentHospitalName: formData.currentHospitalName,
        hourlyRate: parseInt(formData.hourlyRate) || 0,
        currency: formData.currency,
        education: formData.education.filter(
          (edu) => edu.degree && edu.institute
        ),
        languages: formData.languages,
        bankDetails: formData.bankDetails,
        address: {
          street: formData.address.street,
          city: formData.address.city,
          state: formData.address.state,
          pincode: formData.address.pincode,
          country: formData.address.country,
          coordinates: formData.address.coordinates,
        },
        serviceRadius: formData.serviceRadius,
        licenseDocument: formData.licenseDocument,
        hospitalIdentityDocument: formData.hospitalIdentityDocument,
        isProfileComplete: true,
        walletBalance: user.walletBalance || 0,
        updatedAt: serverTimestamp(),
        averageRating: user.averageRating || 0,
        totalRatings: user.totalRatings || 0,
        ratingDistribution: user.ratingDistribution || {
          1: 0,
          2: 0,
          3: 0,
          4: 0,
          5: 0,
        },
        lastRatedAt: user.lastRatedAt || null,
        createdAt: user.createdAt || serverTimestamp(),
      };

      // Update Firestore
      await updateDoc(doc(db, "users", user.uid), profileData);

      // Update local state
      setUser({ ...user, ...profileData });

      Alert.alert("Success!", "Your profile has been updated successfully", [
        { text: "OK", onPress: () => router.back() },
      ]);
    } catch (error) {
      console.error("Error updating profile:", error);
      Alert.alert("Error", "Failed to update profile. Please try again.");
    } finally {
      setLoading(false);
      isUpdating.current = false;
    }
  }, [loading, user, formData, setUser]);

  const renderPersonalInfo = () => (
    <View style={styles.section}>
      <Text style={styles.sectionTitle}>Personal Information</Text>

      <View style={styles.photoSection}>
        <TouchableOpacity
          onPress={() => pickImage("profile")}
          style={styles.photoContainer}
          disabled={uploading}
        >
          {formData.profilePhoto ? (
            <Image
              source={{ uri: formData.profilePhoto }}
              style={styles.profilePhoto}
            />
          ) : (
            <View style={styles.photoPlaceholder}>
              {uploading ? (
                <ActivityIndicator size="small" color="#2563EB" />
              ) : (
                <>
                  <Ionicons name="camera-outline" size={32} color="#9CA3AF" />
                  <Text style={styles.photoPlaceholderText}>Update Photo</Text>
                </>
              )}
            </View>
          )}
        </TouchableOpacity>
      </View>

      <View style={styles.formGroup}>
        <TextInput
          label="Full Name *"
          value={formData.name}
          onChangeText={(text) => updateFormData("name", text)}
          mode="outlined"
          style={styles.input}
          theme={inputTheme}
        />

        <TextInput
          label="Phone Number *"
          value={formData.phone}
          onChangeText={(text) => updateFormData("phone", text)}
          mode="outlined"
          keyboardType="phone-pad"
          style={styles.input}
          theme={inputTheme}
        />

        <TouchableOpacity onPress={() => setShowDatePicker(true)}>
          <TextInput
            label="Date of Birth"
            value={formData.dateOfBirth.toLocaleDateString()}
            mode="outlined"
            editable={false}
            style={styles.input}
            theme={inputTheme}
            right={<TextInput.Icon icon="calendar" disabled />}
          />
        </TouchableOpacity>

        {showDatePicker && (
          <DateTimePicker
            value={formData.dateOfBirth}
            mode="date"
            display="default"
            onChange={(event, date) => {
              setShowDatePicker(false);
              if (date) updateFormData("dateOfBirth", date);
            }}
          />
        )}

        <View style={styles.genderSection}>
          <Text style={styles.fieldLabel}>Gender *</Text>
          <View style={styles.genderOptions}>
            {["male", "female", "other"].map((option) => (
              <TouchableOpacity
                key={option}
                style={[
                  styles.genderOption,
                  formData.gender === option && styles.genderOptionSelected,
                ]}
                onPress={() => updateFormData("gender", option)}
              >
                <Text
                  style={[
                    styles.genderOptionText,
                    formData.gender === option &&
                      styles.genderOptionTextSelected,
                  ]}
                >
                  {option.charAt(0).toUpperCase() + option.slice(1)}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        <TouchableOpacity onPress={() => setShowLanguageModal(true)}>
          <TextInput
            label="Languages *"
            value={formData.languages.join(", ")}
            mode="outlined"
            editable={false}
            multiline
            style={styles.input}
            theme={inputTheme}
            right={<TextInput.Icon icon="chevron-down" disabled />}
          />
        </TouchableOpacity>
      </View>
    </View>
  );

  const renderProfessionalInfo = () => (
    <View style={styles.section}>
      <Text style={styles.sectionTitle}>Professional Information</Text>

      <View style={styles.formGroup}>
        <TouchableOpacity onPress={() => setShowSpecModal(true)}>
          <TextInput
            label="Nursing Specialization *"
            value={formData.specialization}
            mode="outlined"
            editable={false}
            style={styles.input}
            theme={inputTheme}
            right={<TextInput.Icon icon="chevron-down" disabled />}
          />
        </TouchableOpacity>

        <TextInput
          label="Nursing License Number *"
          value={formData.licenseNumber}
          onChangeText={(text) => updateFormData("licenseNumber", text)}
          mode="outlined"
          style={styles.input}
          theme={inputTheme}
        />

        <View style={styles.experienceRow}>
          <TextInput
            label="Experience (Years) *"
            value={formData.experienceYears}
            onChangeText={(text) => updateFormData("experienceYears", text)}
            mode="outlined"
            keyboardType="numeric"
            style={[styles.input, styles.halfInput]}
            theme={inputTheme}
          />
          <TextInput
            label="Months"
            value={formData.experienceMonths}
            onChangeText={(text) => updateFormData("experienceMonths", text)}
            mode="outlined"
            keyboardType="numeric"
            style={[styles.input, styles.halfInput]}
            theme={inputTheme}
          />
        </View>

        <TextInput
          label="Registration Council"
          value={formData.registrationCouncil}
          onChangeText={(text) => updateFormData("registrationCouncil", text)}
          mode="outlined"
          style={styles.input}
          theme={inputTheme}
        />

        <TextInput
          label="Current Hospital/Clinic"
          value={formData.currentHospitalName}
          onChangeText={(text) => updateFormData("currentHospitalName", text)}
          mode="outlined"
          style={styles.input}
          theme={inputTheme}
        />

        <View style={styles.educationSection}>
          <Text style={styles.fieldLabel}>Education</Text>
          {formData.education.map((edu, index) => (
            <View key={index} style={styles.educationItem}>
              <TextInput
                label="Degree"
                value={edu.degree}
                onChangeText={(text) => updateEducation(index, "degree", text)}
                mode="outlined"
                style={styles.input}
                theme={inputTheme}
              />
              <TextInput
                label="Institute"
                value={edu.institute}
                onChangeText={(text) =>
                  updateEducation(index, "institute", text)
                }
                mode="outlined"
                style={styles.input}
                theme={inputTheme}
              />
              <TextInput
                label="Year"
                value={edu.year}
                onChangeText={(text) => updateEducation(index, "year", text)}
                mode="outlined"
                keyboardType="numeric"
                style={styles.input}
                theme={inputTheme}
              />
              {formData.education.length > 1 && (
                <TouchableOpacity
                  onPress={() => removeEducation(index)}
                  style={styles.removeEducationButton}
                >
                  <Ionicons name="trash-outline" size={20} color="#EF4444" />
                </TouchableOpacity>
              )}
            </View>
          ))}
          <TouchableOpacity
            onPress={addEducation}
            style={styles.addEducationButton}
          >
            <Ionicons name="add-circle-outline" size={20} color="#2563EB" />
            <Text style={styles.addEducationText}>Add Another Degree</Text>
          </TouchableOpacity>
        </View>

        <TextInput
          label="Hourly Rate (₹) *"
          value={formData.hourlyRate}
          onChangeText={(text) => updateFormData("hourlyRate", text)}
          mode="outlined"
          keyboardType="numeric"
          style={styles.input}
          theme={inputTheme}
          left={<TextInput.Icon icon="cash" />}
        />
      </View>
    </View>
  );

  const renderBankDetails = () => (
    <View style={styles.section}>
      <Text style={styles.sectionTitle}>Bank Details</Text>

      <View style={styles.formGroup}>
        <TextInput
          label="Account Holder Name"
          value={formData.bankDetails.accountHolderName}
          onChangeText={(text) => updateBankDetails("accountHolderName", text)}
          mode="outlined"
          style={styles.input}
          theme={inputTheme}
        />

        <TextInput
          label="Account Number"
          value={formData.bankDetails.accountNumber}
          onChangeText={(text) => updateBankDetails("accountNumber", text)}
          mode="outlined"
          keyboardType="numeric"
          style={styles.input}
          theme={inputTheme}
        />

        <TextInput
          label="Bank Name"
          value={formData.bankDetails.bankName}
          onChangeText={(text) => updateBankDetails("bankName", text)}
          mode="outlined"
          style={styles.input}
          theme={inputTheme}
        />

        <TextInput
          label="Branch Name"
          value={formData.bankDetails.branchName}
          onChangeText={(text) => updateBankDetails("branchName", text)}
          mode="outlined"
          style={styles.input}
          theme={inputTheme}
        />

        <TextInput
          label="IFSC Code"
          value={formData.bankDetails.ifscCode}
          onChangeText={(text) =>
            updateBankDetails("ifscCode", text.toUpperCase())
          }
          mode="outlined"
          autoCapitalize="characters"
          style={styles.input}
          theme={inputTheme}
        />

        <TouchableOpacity onPress={() => setShowAccountTypeModal(true)}>
          <TextInput
            label="Account Type"
            value={formData.bankDetails.accountType}
            mode="outlined"
            editable={false}
            style={styles.input}
            theme={inputTheme}
            right={<TextInput.Icon icon="chevron-down" disabled />}
          />
        </TouchableOpacity>

        <TextInput
          label="UPI ID (Optional)"
          value={formData.bankDetails.upiId}
          onChangeText={(text) => updateBankDetails("upiId", text)}
          mode="outlined"
          keyboardType="email-address"
          style={styles.input}
          theme={inputTheme}
          placeholder="yourname@paytm"
        />
      </View>
    </View>
  );

  const renderAddressInfo = () => (
    <View style={styles.section}>
      <Text style={styles.sectionTitle}>Address Information</Text>

      <View style={styles.formGroup}>
        <AutoCompleteTextInput
          updateAddress={updateAddress}
          value={formData.address.street}
        />

        <View style={styles.experienceRow}>
          <TextInput
            label="City"
            value={formData.address.city}
            onChangeText={(text) => updateAddress("city", text)}
            mode="outlined"
            style={[styles.input, styles.halfInput]}
            theme={inputTheme}
          />
          <TextInput
            label="State"
            value={formData.address.state}
            onChangeText={(text) => updateAddress("state", text)}
            mode="outlined"
            style={[styles.input, styles.halfInput]}
            theme={inputTheme}
          />
        </View>

        <View style={styles.experienceRow}>
          <TextInput
            label="PIN Code"
            value={formData.address.pincode}
            onChangeText={(text) => updateAddress("pincode", text)}
            mode="outlined"
            keyboardType="numeric"
            style={[styles.input, styles.halfInput]}
            theme={inputTheme}
          />
          <TextInput
            label="Country"
            value={formData.address.country}
            onChangeText={(text) => updateAddress("country", text)}
            mode="outlined"
            style={[styles.input, styles.halfInput]}
            theme={inputTheme}
          />
        </View>
      </View>
    </View>
  );

  const SpecializationModal = () =>
    showSpecModal && (
      <View style={styles.modalOverlay}>
        <View style={styles.modalContainer}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>Select Specialization</Text>
            <TouchableOpacity onPress={() => setShowSpecModal(false)}>
              <Ionicons name="close" size={24} color="#6B7280" />
            </TouchableOpacity>
          </View>
          <ScrollView style={styles.modalContent}>
            {SPECIALIZATIONS.map((spec) => (
              <TouchableOpacity
                key={spec}
                style={[
                  styles.modalItem,
                  formData.specialization === spec && styles.modalItemSelected,
                ]}
                onPress={() => {
                  updateFormData("specialization", spec);
                  setShowSpecModal(false);
                }}
              >
                <Text
                  style={[
                    styles.modalItemText,
                    formData.specialization === spec &&
                      styles.modalItemTextSelected,
                  ]}
                >
                  {spec}
                </Text>
                {formData.specialization === spec && (
                  <Ionicons name="checkmark" size={20} color="#2563EB" />
                )}
              </TouchableOpacity>
            ))}
          </ScrollView>
        </View>
      </View>
    );

  const LanguageModal = () =>
    showLanguageModal && (
      <View style={styles.modalOverlay}>
        <View style={styles.modalContainer}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>Select Languages</Text>
            <TouchableOpacity onPress={() => setShowLanguageModal(false)}>
              <Ionicons name="close" size={24} color="#6B7280" />
            </TouchableOpacity>
          </View>
          <ScrollView style={styles.modalContent}>
            {LANGUAGES.map((language) => (
              <TouchableOpacity
                key={language}
                style={[
                  styles.modalItem,
                  formData.languages.includes(language) &&
                    styles.modalItemSelected,
                ]}
                onPress={() => toggleLanguage(language)}
              >
                <Text
                  style={[
                    styles.modalItemText,
                    formData.languages.includes(language) &&
                      styles.modalItemTextSelected,
                  ]}
                >
                  {language}
                </Text>
                {formData.languages.includes(language) && (
                  <Ionicons name="checkmark" size={20} color="#2563EB" />
                )}
              </TouchableOpacity>
            ))}
          </ScrollView>
        </View>
      </View>
    );

  const AccountTypeModal = () =>
    showAccountTypeModal && (
      <View style={styles.modalOverlay}>
        <View style={styles.modalContainer}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>Select Account Type</Text>
            <TouchableOpacity onPress={() => setShowAccountTypeModal(false)}>
              <Ionicons name="close" size={24} color="#6B7280" />
            </TouchableOpacity>
          </View>
          <View style={styles.modalContent}>
            {ACCOUNT_TYPES.map((type) => (
              <TouchableOpacity
                key={type}
                style={[
                  styles.modalItem,
                  formData.bankDetails.accountType === type &&
                    styles.modalItemSelected,
                ]}
                onPress={() => {
                  updateBankDetails("accountType", type);
                  setShowAccountTypeModal(false);
                }}
              >
                <Text
                  style={[
                    styles.modalItemText,
                    formData.bankDetails.accountType === type &&
                      styles.modalItemTextSelected,
                  ]}
                >
                  {type}
                </Text>
                {formData.bankDetails.accountType === type && (
                  <Ionicons name="checkmark" size={20} color="#2563EB" />
                )}
              </TouchableOpacity>
            ))}
          </View>
        </View>
      </View>
    );

  const sections = [
    { key: "personal", render: renderPersonalInfo },
    { key: "professional", render: renderProfessionalInfo },
    { key: "bank", render: renderBankDetails },
    { key: "address", render: renderAddressInfo },
  ];

  // Show loading if no user data yet
  if (!user) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#2563EB" />
          <Text>Loading profile...</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()}>
          <Ionicons name="chevron-back" size={24} color="#111827" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Edit Profile</Text>
        <View style={{ width: 24 }} />
      </View>

      <FlatList
        data={sections}
        keyExtractor={(item) => item.key}
        renderItem={({ item }) => <>{item.render()}</>}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        removeClippedSubviews={true}
        maxToRenderPerBatch={2}
        windowSize={3}
      />

      <View style={styles.bottomNav}>
        <TouchableOpacity
          onPress={submitProfile}
          style={[styles.saveButton, loading && styles.saveButtonDisabled]}
          disabled={loading}
        >
          {loading ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <Text style={styles.saveButtonText}>Save Changes</Text>
          )}
        </TouchableOpacity>
      </View>

      <SpecializationModal />
      <LanguageModal />
      <AccountTypeModal />
    </SafeAreaView>
  );
};

const inputTheme = {
  colors: {
    primary: "#2563EB",
    outline: "#D1D5DB",
    onSurface: "#111827",
    surface: "#F9FAFB",
  },
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#FFFFFF",
  },
  loadingContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    gap: 16,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: "#F3F4F6",
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: "600",
    color: "#111827",
  },
  content: {
    paddingHorizontal: 20,
  },
  section: {
    paddingVertical: 24,
    borderBottomWidth: 1,
    borderBottomColor: "#F3F4F6",
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: "600",
    color: "#111827",
    marginBottom: 8,
  },
  photoSection: {
    alignItems: "center",
    marginBottom: 32,
  },
  photoContainer: {
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: "#F3F4F6",
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 2,
    borderColor: "#E5E7EB",
  },
  profilePhoto: {
    width: 116,
    height: 116,
    borderRadius: 58,
  },
  photoPlaceholder: {
    alignItems: "center",
  },
  photoPlaceholderText: {
    fontSize: 12,
    color: "#9CA3AF",
    marginTop: 8,
  },
  formGroup: {
    gap: 16,
  },
  input: {
    backgroundColor: "#FFFFFF",
  },
  fieldLabel: {
    fontSize: 16,
    fontWeight: "500",
    color: "#374151",
    marginBottom: 12,
  },
  genderSection: {
    marginTop: 8,
  },
  genderOptions: {
    flexDirection: "row",
    gap: 12,
  },
  genderOption: {
    flex: 1,
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "#D1D5DB",
    alignItems: "center",
  },
  genderOptionSelected: {
    backgroundColor: "#2563EB",
    borderColor: "#2563EB",
  },
  genderOptionText: {
    fontSize: 14,
    color: "#6B7280",
    fontWeight: "500",
  },
  genderOptionTextSelected: {
    color: "#FFFFFF",
  },
  experienceRow: {
    flexDirection: "row",
    gap: 12,
  },
  halfInput: {
    flex: 1,
  },
  educationSection: {
    marginTop: 8,
  },
  educationItem: {
    gap: 12,
    marginBottom: 16,
    paddingBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: "#F3F4F6",
  },
  addEducationButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 12,
    gap: 8,
  },
  addEducationText: {
    fontSize: 14,
    color: "#2563EB",
    fontWeight: "500",
  },
  removeEducationButton: {
    alignSelf: "flex-end",
    padding: 8,
  },
  documentSection: {
    marginBottom: 20,
  },
  documentUpload: {
    width: "100%",
    height: 120,
    borderRadius: 8,
    backgroundColor: "#F3F4F6",
    borderWidth: 2,
    borderColor: "#E5E7EB",
    borderStyle: "dashed",
    alignItems: "center",
    justifyContent: "center",
  },
  documentImage: {
    width: "100%",
    height: 116,
    borderRadius: 6,
  },
  documentPlaceholder: {
    alignItems: "center",
  },
  documentPlaceholderText: {
    fontSize: 12,
    color: "#9CA3AF",
    marginTop: 8,
    textAlign: "center",
  },
  bottomNav: {
    paddingHorizontal: 20,
    paddingVertical: 16,
    backgroundColor: "#FFFFFF",
    borderTopWidth: 1,
    borderTopColor: "#F3F4F6",
  },
  saveButton: {
    paddingVertical: 16,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#2563EB",
    borderRadius: 8,
  },
  saveButtonDisabled: {
    backgroundColor: "#9CA3AF",
  },
  saveButtonText: {
    fontSize: 16,
    color: "#FFFFFF",
    fontWeight: "600",
  },
  modalOverlay: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: "rgba(0, 0, 0, 0.5)",
    justifyContent: "center",
    alignItems: "center",
  },
  modalContainer: {
    backgroundColor: "#FFFFFF",
    margin: 20,
    borderRadius: 12,
    maxHeight: "70%",
    minWidth: "80%",
  },
  modalHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: "#F3F4F6",
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: "600",
    color: "#111827",
  },
  modalContent: {
    maxHeight: 400,
  },
  modalItem: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: "#F3F4F6",
  },
  modalItemSelected: {
    backgroundColor: "#F0F9FF",
  },
  modalItemText: {
    fontSize: 16,
    color: "#374151",
  },
  modalItemTextSelected: {
    color: "#2563EB",
    fontWeight: "500",
  },
});

export default EditNurseProfileScreen;
