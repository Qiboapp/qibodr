import React, { useState, useEffect, useMemo, useRef } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Image,
  Alert,
  ActivityIndicator,
  Modal,
  Platform,
  KeyboardAvoidingView,
  TouchableWithoutFeedback,
  Keyboard,
} from "react-native";
import { TextInput } from "react-native-paper";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons, MaterialIcons } from "@expo/vector-icons";
import * as ImagePicker from "expo-image-picker";
import DateTimePicker from "@react-native-community/datetimepicker";
import { doc, updateDoc } from "firebase/firestore";
import { ref, uploadBytes, getDownloadURL } from "firebase/storage";
import { db, storage } from "../../../../FirebaseConfig";
import { useAuthStore } from "../../../zustand/authStore";
import { router } from "expo-router";

const SPECIALIZATIONS = [
  "Cardiologist",
  "Dermatologist",
  "Endocrinologist",
  "Gastroenterologist",
  "General Physician",
  "Hematologist",
  "Infectious Disease Specialist",
  "Internal Medicine Specialist",
  "Neurologist",
  "Gynecologist",
  "Oncologist",
  "Ophthalmologist",
  "Orthopedist",
  "ENT Specialist",
  "Pediatrician",
  "Psychiatrist",
  "Pulmonologist",
  "Radiologist",
  "Surgeon",
  "Urologist",
];

const ACCOUNT_TYPES = ["Savings", "Current"];

const EditProfileScreen = () => {
  const user = useAuthStore((state) => state.user);
  const setUser = useAuthStore((state) => state.setUser);

  const [loading, setLoading] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [showSpecModal, setShowSpecModal] = useState(false);
  const [showAccountTypeModal, setShowAccountTypeModal] = useState(false);

  // Ref to track modal visibility and prevent multiple openings
  const modalRef = useRef({
    specModalVisible: false,
    accountModalVisible: false,
  });

  const initialUserData = useMemo(
    () => ({
      name: user?.name || "",
      phone: user?.phone || "",
      dateOfBirth: user?.dateOfBirth ? new Date(user.dateOfBirth) : new Date(),
      gender: user?.gender || "",
      profilePhoto: user?.profilePhoto || null,
      specialization: user?.specialization || "",
      licenseNumber: user?.licenseNumber || "",
      experienceYears: user?.experienceYears?.toString() || "",
      experienceMonths: user?.experienceMonths?.toString() || "",
      registrationCouncil: user?.registrationCouncil || "",
      currentHospitalName: user?.currentHospitalName || "",
      consultationCharges: user?.consultationCharges?.toString() || "",
      education: user?.education || [{ degree: "", institute: "", year: "" }],
      bankDetails: user?.bankDetails || {
        accountHolderName: "",
        accountNumber: "",
        bankName: "",
        branchName: "",
        ifscCode: "",
        accountType: "",
        upiId: "",
      },
    }),
    [user?.uid]
  );

  const [formData, setFormData] = useState(initialUserData);

  useEffect(() => {
    setFormData(initialUserData);
  }, [initialUserData]);

  const updateFormData = (field, value) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
  };

  const updateBankDetails = (field, value) => {
    setFormData((prev) => ({
      ...prev,
      bankDetails: { ...prev.bankDetails, [field]: value },
    }));
  };

  const updateEducation = (index, field, value) => {
    const updatedEducation = [...formData.education];
    updatedEducation[index][field] = value;
    setFormData((prev) => ({ ...prev, education: updatedEducation }));
  };

  const addEducation = () => {
    setFormData((prev) => ({
      ...prev,
      education: [...prev.education, { degree: "", institute: "", year: "" }],
    }));
  };

  const removeEducation = (index) => {
    if (formData.education.length > 1) {
      const updatedEducation = [...formData.education];
      updatedEducation.splice(index, 1);
      setFormData((prev) => ({ ...prev, education: updatedEducation }));
    }
  };

  // Safe modal open handlers
  const handleOpenSpecModal = () => {
    if (
      !modalRef.current.accountModalVisible &&
      !modalRef.current.specModalVisible
    ) {
      modalRef.current.specModalVisible = true;
      setShowSpecModal(true);
    }
  };

  const handleOpenAccountTypeModal = () => {
    if (
      !modalRef.current.specModalVisible &&
      !modalRef.current.accountModalVisible
    ) {
      modalRef.current.accountModalVisible = true;
      setShowAccountTypeModal(true);
    }
  };

  const handleCloseSpecModal = () => {
    modalRef.current.specModalVisible = false;
    setShowSpecModal(false);
  };

  const handleCloseAccountTypeModal = () => {
    modalRef.current.accountModalVisible = false;
    setShowAccountTypeModal(false);
  };

  const handleSelectSpecialization = (spec) => {
    updateFormData("specialization", spec);
    handleCloseSpecModal();
  };

  const handleSelectAccountType = (type) => {
    updateBankDetails("accountType", type);
    handleCloseAccountTypeModal();
  };

  const uploadImageToStorage = async (imageUri, path) => {
    try {
      setUploading(true);
      const response = await fetch(imageUri);
      const blob = await response.blob();
      const storageRef = ref(storage, `doctors/${user.uid}/${path}`);
      await uploadBytes(storageRef, blob);
      return await getDownloadURL(storageRef);
    } catch (error) {
      console.error("Error uploading image:", error);
      throw error;
    } finally {
      setUploading(false);
    }
  };

  const pickImage = async (type) => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== "granted") {
      Alert.alert("Permission needed", "Please grant camera roll permissions");
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: type === "profile" ? [1, 1] : [4, 3],
      quality: 0.8,
    });

    if (!result.canceled) {
      try {
        const imageUrl = await uploadImageToStorage(
          result.assets[0].uri,
          type === "profile" ? "profile-photo.jpg" : "license-document.jpg"
        );

        if (type === "profile") {
          updateFormData("profilePhoto", imageUrl);
        }
      } catch (error) {
        Alert.alert("Error", "Failed to upload image. Please try again.");
      }
    }
  };

  const validateForm = () => {
    return (
      formData.name &&
      formData.phone &&
      formData.gender &&
      formData.specialization &&
      formData.licenseNumber &&
      formData.experienceYears &&
      formData.consultationCharges
    );
  };

  const submitProfile = async () => {
    if (!validateForm()) {
      Alert.alert("Incomplete", "Please fill in all required fields");
      return;
    }

    setLoading(true);

    try {
      // Prepare profile data
      const profileData = {
        name: formData.name,
        phone: formData.phone,
        gender: formData.gender,
        dateOfBirth: formData.dateOfBirth.toISOString(),
        profilePhoto: formData.profilePhoto,
        specialization: formData.specialization.toLowerCase(),
        licenseNumber: formData.licenseNumber,
        experienceYears: parseInt(formData.experienceYears) || 0,
        experienceMonths: parseInt(formData.experienceMonths) || 0,
        registrationCouncil: formData.registrationCouncil,
        currentHospitalName: formData.currentHospitalName,
        consultationCharges: parseInt(formData.consultationCharges) || 0,
        education: formData.education.filter(
          (edu) => edu.degree && edu.institute
        ),
        bankDetails: {
          accountHolderName: formData.bankDetails.accountHolderName,
          accountNumber: formData.bankDetails.accountNumber,
          bankName: formData.bankDetails.bankName,
          branchName: formData.bankDetails.branchName,
          ifscCode: formData.bankDetails.ifscCode.toUpperCase(),
          accountType: formData.bankDetails.accountType,
          upiId: formData.bankDetails.upiId,
        },
        updatedAt: new Date().toISOString(),
      };

      // Save to Firestore
      await updateDoc(doc(db, "users", user.uid), profileData);

      // Update local user state
      setUser({ ...user, ...profileData });

      Alert.alert("Success!", "Your profile has been updated successfully");
      router.back();
    } catch (error) {
      console.error("Error updating profile:", error);
      Alert.alert("Error", "Failed to update profile. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const renderPersonalInfo = () => (
    <View style={styles.section}>
      <Text style={styles.sectionTitle}>Personal Information</Text>

      {/* Profile Photo */}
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

      {/* Form Fields */}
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
            display={Platform.OS === "ios" ? "spinner" : "default"}
            onChange={(event, date) => {
              setShowDatePicker(Platform.OS === "ios");
              if (date) updateFormData("dateOfBirth", date);
            }}
            style={Platform.OS === "ios" ? { height: 200 } : {}}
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
      </View>
    </View>
  );

  const renderProfessionalInfo = () => (
    <View style={styles.section}>
      <Text style={styles.sectionTitle}>Professional Information</Text>

      <View style={styles.formGroup}>
        <TouchableOpacity onPress={handleOpenSpecModal}>
          <TextInput
            label="Medical Specialization *"
            value={formData.specialization}
            mode="outlined"
            editable={false}
            style={styles.input}
            theme={inputTheme}
            right={<TextInput.Icon icon="chevron-down" disabled />}
          />
        </TouchableOpacity>

        <TextInput
          label="Medical License Number *"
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
          label="Consultation Charges (per 10 mins) *"
          value={formData.consultationCharges}
          onChangeText={(text) => updateFormData("consultationCharges", text)}
          mode="outlined"
          keyboardType="numeric"
          style={styles.input}
          theme={inputTheme}
          left={<TextInput.Icon icon="cash" />}
        />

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
      </View>
    </View>
  );

  const renderBankDetails = () => (
    <View style={styles.section}>
      <Text style={styles.sectionTitle}>Bank Details</Text>
      <Text style={styles.sectionSubtitle}>
        Required for consultation fee payments
      </Text>

      <View style={styles.formGroup}>
        <TextInput
          label="Account Holder Name"
          value={formData.bankDetails.accountHolderName}
          onChangeText={(text) => updateBankDetails("accountHolderName", text)}
          mode="outlined"
          style={styles.input}
          theme={inputTheme}
          left={<TextInput.Icon icon="account" />}
        />

        <TextInput
          label="Account Number"
          value={formData.bankDetails.accountNumber}
          onChangeText={(text) => updateBankDetails("accountNumber", text)}
          mode="outlined"
          keyboardType="numeric"
          style={styles.input}
          theme={inputTheme}
          left={<TextInput.Icon icon="credit-card" />}
        />

        <TextInput
          label="Bank Name"
          value={formData.bankDetails.bankName}
          onChangeText={(text) => updateBankDetails("bankName", text)}
          mode="outlined"
          style={styles.input}
          theme={inputTheme}
          left={<TextInput.Icon icon="bank" />}
        />

        <TextInput
          label="Branch Name"
          value={formData.bankDetails.branchName}
          onChangeText={(text) => updateBankDetails("branchName", text)}
          mode="outlined"
          style={styles.input}
          theme={inputTheme}
          left={<TextInput.Icon icon="map-marker" />}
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
          left={<TextInput.Icon icon="code-braces" />}
        />

        <TouchableOpacity onPress={handleOpenAccountTypeModal}>
          <TextInput
            label="Account Type"
            value={formData.bankDetails.accountType}
            mode="outlined"
            editable={false}
            style={styles.input}
            theme={inputTheme}
            left={<TextInput.Icon icon="card-account-details" />}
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
          left={<TextInput.Icon icon="wallet" />}
          placeholder="yourname@paytm"
        />
      </View>
    </View>
  );

  // Single Modal component that handles both types
  const renderModal = () => {
    const isVisible = showSpecModal || showAccountTypeModal;
    const isSpecModal = showSpecModal;

    if (!isVisible) return null;

    const title = isSpecModal ? "Select Specialization" : "Select Account Type";
    const data = isSpecModal ? SPECIALIZATIONS : ACCOUNT_TYPES;
    const selectedValue = isSpecModal
      ? formData.specialization
      : formData.bankDetails.accountType;
    const onSelect = isSpecModal
      ? handleSelectSpecialization
      : handleSelectAccountType;
    const onClose = isSpecModal
      ? handleCloseSpecModal
      : handleCloseAccountTypeModal;

    return (
      <Modal
        visible={isVisible}
        transparent={true}
        animationType="slide"
        onRequestClose={onClose}
        hardwareAccelerated={true}
        statusBarTranslucent={true}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContainer}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>{title}</Text>
              <TouchableOpacity
                onPress={onClose}
                hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
              >
                <Ionicons name="close" size={24} color="#6B7280" />
              </TouchableOpacity>
            </View>
            <ScrollView
              style={styles.modalContent}
              showsVerticalScrollIndicator={false}
              keyboardShouldPersistTaps="handled"
            >
              {data.map((item) => (
                <TouchableOpacity
                  key={item}
                  style={[
                    styles.modalItem,
                    selectedValue === item && styles.modalItemSelected,
                  ]}
                  onPress={() => onSelect(item)}
                  activeOpacity={0.7}
                >
                  <Text
                    style={[
                      styles.modalItemText,
                      selectedValue === item && styles.modalItemTextSelected,
                    ]}
                  >
                    {item}
                  </Text>
                  {selectedValue === item && (
                    <Ionicons name="checkmark" size={20} color="#2563EB" />
                  )}
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>
        </View>
      </Modal>
    );
  };

  return (
    <SafeAreaView style={styles.container}>
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === "ios" ? "padding" : "height"}
      >
        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity
            onPress={() => router.back()}
            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
          >
            <Ionicons name="chevron-back" size={24} color="#111827" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Edit Profile</Text>
          <View style={{ width: 24 }} />
        </View>

        {/* Content */}
        <ScrollView
          style={styles.content}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          {renderPersonalInfo()}
          {renderProfessionalInfo()}
          {renderBankDetails()}

          {/* Spacer for bottom button */}
          <View style={{ height: 100 }} />
        </ScrollView>

        {/* Save Button */}
        <View style={styles.bottomNav}>
          <TouchableOpacity
            onPress={submitProfile}
            style={[
              styles.saveButton,
              (!validateForm() || loading) && styles.saveButtonDisabled,
            ]}
            disabled={!validateForm() || loading}
            activeOpacity={0.8}
          >
            {loading ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <Text style={styles.saveButtonText}>Save Changes</Text>
            )}
          </TouchableOpacity>
        </View>

        {/* Render single modal */}
        {renderModal()}
      </KeyboardAvoidingView>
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
  roundness: 8,
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#FFFFFF",
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: "#F3F4F6",
    backgroundColor: "#FFFFFF",
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: "600",
    color: "#111827",
  },
  content: {
    flex: 1,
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
  sectionSubtitle: {
    fontSize: 14,
    color: "#6B7280",
    marginBottom: 24,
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
    overflow: "hidden",
  },
  profilePhoto: {
    width: "100%",
    height: "100%",
    borderRadius: 60,
  },
  photoPlaceholder: {
    alignItems: "center",
    justifyContent: "center",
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
  bottomNav: {
    paddingHorizontal: 20,
    paddingVertical: 16,
    backgroundColor: "#FFFFFF",
    borderTopWidth: 1,
    borderTopColor: "#F3F4F6",
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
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
    flex: 1,
    backgroundColor: "rgba(0, 0, 0, 0.5)",
    justifyContent: "center",
    alignItems: "center",
    padding: 20,
  },
  modalContainer: {
    backgroundColor: "#FFFFFF",
    borderRadius: 12,
    width: "100%",
    maxWidth: 400,
    maxHeight: "80%",
    shadowColor: "#000",
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
    elevation: 5,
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
    flex: 1,
  },
  modalItemTextSelected: {
    color: "#2563EB",
    fontWeight: "500",
  },
});

export default EditProfileScreen;
