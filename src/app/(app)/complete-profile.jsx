import React, { useState, useRef } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Image,
  Animated,
  Dimensions,
  Alert,
  ActivityIndicator,
  Modal,
} from "react-native";
import { TextInput } from "react-native-paper";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import * as ImagePicker from "expo-image-picker";
import DateTimePicker from "@react-native-community/datetimepicker";
import { doc, setDoc, serverTimestamp } from "firebase/firestore";
import { ref, uploadBytes, getDownloadURL } from "firebase/storage";
import { auth, db, storage } from "../../../FirebaseConfig";
import { useAuthStore } from "../../zustand/authStore";
import DatePicker, { useDefaultStyles } from "react-native-ui-datepicker";
import { router } from "expo-router";
import { getAuth } from "firebase/auth";
import dayjs from "dayjs";

const { width } = Dimensions.get("window");

const STEPS = [
  { id: 1, title: "Personal Info", icon: "person-outline" },
  { id: 2, title: "Professional", icon: "medical-outline" },
  { id: 3, title: "Bank Details", icon: "card-outline" },
  { id: 4, title: "Documents", icon: "document-text-outline" },
];

const availableLanguages = [
  "English",
  "Hindi",
  "Bengali",
  "Telugu",
  "Marathi",
  "Tamil",
  "Gujarati",
  "Urdu",
  "Kannada",
  "Odia",
  "Malayalam",
  "Punjabi",
  "Assamese",
  "Maithili",
  "Sanskrit",
  "Nepali",
  "Konkani",
  "Manipuri",
  "Bodo",
  "Dogri",
  "Chinese (Simplified)",
  "French",
  "German",
  "Japanese",
  "Russian",
  "Spanish",
  "Arabic",
  "Dutch",
  "Indonesian",
  "Thai",
  "Korean",
  "Portuguese",
];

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

const CURRENCY = [
  { code: "INR", name: "Indian Rupee", symbol: "₹" },
  { code: "NPR", name: "Nepalese Rupee", symbol: "₨" },
  { code: "BDT", name: "Bangladeshi Taka", symbol: "৳" },
  { code: "PKR", name: "Pakistani Rupee", symbol: "₨" },
  { code: "LKR", name: "Sri Lankan Rupee", symbol: "Rs" },
  { code: "BTN", name: "Bhutanese Ngultrum", symbol: "Nu." },
  { code: "MVR", name: "Maldivian Rufiyaa", symbol: "ރ" },

  { code: "THB", name: "Thai Baht", symbol: "฿" },
  { code: "MMK", name: "Myanmar Kyat", symbol: "Ks" },
  { code: "KHR", name: "Cambodian Riel", symbol: "៛" },
  { code: "LAK", name: "Lao Kip", symbol: "₭" },
  { code: "VND", name: "Vietnamese Dong", symbol: "₫" },
  { code: "IDR", name: "Indonesian Rupiah", symbol: "Rp" },
  { code: "MYR", name: "Malaysian Ringgit", symbol: "RM" },
  { code: "SGD", name: "Singapore Dollar", symbol: "S$" },
  { code: "PHP", name: "Philippine Peso", symbol: "₱" },
  { code: "BND", name: "Brunei Dollar", symbol: "B$" },

  { code: "CNY", name: "Chinese Yuan Renminbi", symbol: "¥" },
  { code: "HKD", name: "Hong Kong Dollar", symbol: "HK$" },
  { code: "TWD", name: "New Taiwan Dollar", symbol: "NT$" },
  { code: "JPY", name: "Japanese Yen", symbol: "¥" },
  { code: "KRW", name: "South Korean Won", symbol: "₩" },
  { code: "MNT", name: "Mongolian Tugrik", symbol: "₮" },
];

const ACCOUNT_TYPES = ["Savings", "Current"];

// Modal Components defined outside the main component to prevent re-renders
const LanguagesModal = ({
  visible,
  onClose,
  selectedLanguages,
  onLanguageToggle,
}) => (
  <Modal
    visible={visible}
    animationType="slide"
    transparent={true}
    onRequestClose={onClose}
  >
    <View style={styles.modalOverlay}>
      <View style={styles.modalContainer}>
        <View style={styles.modalHeader}>
          <Text style={styles.modalTitle}>Select Languages</Text>
          <TouchableOpacity onPress={onClose}>
            <Ionicons name="close" size={24} color="#6B7280" />
          </TouchableOpacity>
        </View>

        <ScrollView style={styles.modalScroll}>
          {availableLanguages.map((language) => (
            <TouchableOpacity
              key={language}
              style={[
                styles.modalItem,
                selectedLanguages.includes(language) &&
                  styles.modalItemSelected,
              ]}
              onPress={() => onLanguageToggle(language)}
            >
              <Text
                style={[
                  styles.modalItemText,
                  selectedLanguages.includes(language) &&
                    styles.modalItemTextSelected,
                ]}
              >
                {language}
              </Text>
              {selectedLanguages.includes(language) && (
                <Ionicons name="checkmark" size={20} color="#fff" />
              )}
            </TouchableOpacity>
          ))}
        </ScrollView>

        <TouchableOpacity style={styles.modalButton} onPress={onClose}>
          <Text style={styles.modalButtonText}>Done</Text>
        </TouchableOpacity>
      </View>
    </View>
  </Modal>
);

const CurrencyModal = ({ visible, onClose, selectedCurrency, onSelect }) => (
  <Modal
    visible={visible}
    animationType="slide"
    transparent={true}
    onRequestClose={onClose}
  >
    <View style={styles.modalOverlay}>
      <View style={styles.modalContainer}>
        <View style={styles.modalHeader}>
          <Text style={styles.modalTitle}>Select Currency</Text>
          <TouchableOpacity onPress={onClose}>
            <Ionicons name="close" size={24} color="#6B7280" />
          </TouchableOpacity>
        </View>

        <ScrollView style={styles.modalScroll}>
          {CURRENCY.map((spec) => (
            <TouchableOpacity
              key={spec.code}
              style={[
                styles.modalItem,
                selectedCurrency === spec.code && styles.modalItemSelected,
              ]}
              onPress={() => {
                onSelect(spec.code); // store only the code in state
                onClose();
              }}
            >
              <Text
                style={[
                  styles.modalItemText,
                  selectedCurrency === spec.code &&
                    styles.modalItemTextSelected,
                ]}
              >
                {spec.code} - {spec.name} ({spec.symbol})
              </Text>
              {selectedCurrency === spec.code && (
                <Ionicons name="checkmark" size={20} color="#fff" />
              )}
            </TouchableOpacity>
          ))}
        </ScrollView>

        <TouchableOpacity style={styles.modalButton} onPress={onClose}>
          <Text style={styles.modalButtonText}>Done</Text>
        </TouchableOpacity>
      </View>
    </View>
  </Modal>
);

const SpecializationModal = ({
  visible,
  onClose,
  selectedSpecialization,
  onSelect,
}) => (
  <Modal
    visible={visible}
    animationType="slide"
    transparent={true}
    onRequestClose={onClose}
  >
    <View style={styles.modalOverlay}>
      <View style={styles.modalContainer}>
        <View style={styles.modalHeader}>
          <Text style={styles.modalTitle}>Select Specialization</Text>
          <TouchableOpacity onPress={onClose}>
            <Ionicons name="close" size={24} color="#6B7280" />
          </TouchableOpacity>
        </View>

        <ScrollView style={styles.modalScroll}>
          {SPECIALIZATIONS.map((spec) => (
            <TouchableOpacity
              key={spec}
              style={[
                styles.modalItem,
                selectedSpecialization === spec && styles.modalItemSelected,
              ]}
              onPress={() => {
                onSelect(spec);
                onClose();
              }}
            >
              <Text
                style={[
                  styles.modalItemText,
                  selectedSpecialization === spec &&
                    styles.modalItemTextSelected,
                ]}
              >
                {spec}
              </Text>
              {selectedSpecialization === spec && (
                <Ionicons name="checkmark" size={20} color="#fff" />
              )}
            </TouchableOpacity>
          ))}
        </ScrollView>

        <TouchableOpacity style={styles.modalButton} onPress={onClose}>
          <Text style={styles.modalButtonText}>Done</Text>
        </TouchableOpacity>
      </View>
    </View>
  </Modal>
);

const AccountTypeModal = ({
  visible,
  onClose,
  selectedAccountType,
  onSelect,
}) => (
  <Modal
    visible={visible}
    animationType="slide"
    transparent={true}
    onRequestClose={onClose}
  >
    <View style={styles.modalOverlay}>
      <View style={styles.modalContainer}>
        <View style={styles.modalHeader}>
          <Text style={styles.modalTitle}>Select Account Type</Text>
          <TouchableOpacity onPress={onClose}>
            <Ionicons name="close" size={24} color="#6B7280" />
          </TouchableOpacity>
        </View>

        <ScrollView style={styles.modalScroll}>
          {ACCOUNT_TYPES.map((type) => (
            <TouchableOpacity
              key={type}
              style={[
                styles.modalItem,
                selectedAccountType === type && styles.modalItemSelected,
              ]}
              onPress={() => {
                onSelect(type);
                onClose();
              }}
            >
              <Text
                style={[
                  styles.modalItemText,
                  selectedAccountType === type && styles.modalItemTextSelected,
                ]}
              >
                {type}
              </Text>
              {selectedAccountType === type && (
                <Ionicons name="checkmark" size={20} color="#fff" />
              )}
            </TouchableOpacity>
          ))}
        </ScrollView>

        <TouchableOpacity style={styles.modalButton} onPress={onClose}>
          <Text style={styles.modalButtonText}>Done</Text>
        </TouchableOpacity>
      </View>
    </View>
  </Modal>
);

const DatePickerModal = () => ({});

const CompleteProfileScreen = () => {
  const user = useAuthStore((state) => state.user);
  const setUser = useAuthStore((state) => state.setUser);
  const defaultStyles = useDefaultStyles();

  const [currentStep, setCurrentStep] = useState(1);
  const [loading, setLoading] = useState(false);
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [showSpecModal, setShowSpecModal] = useState(false);
  const [showAccountTypeModal, setShowAccountTypeModal] = useState(false);
  const [languagesModalVisible, setLanguagesModalVisible] = useState(false);
  const [showCurrencyModal, setShowCurrencyModal] = useState(false);

  const progressAnim = useRef(new Animated.Value(0)).current;

  const [formData, setFormData] = useState({
    name: "",
    phone: "",
    dateOfBirth: new Date(2000, 0, 1),
    gender: "",
    profilePhoto: null,
    languages: [],
    specialization: "",
    licenseNumber: "",
    experienceYears: "",
    experienceMonths: "",
    registrationCouncil: "",
    currentHospitalName: "",
    education: [{ degree: "", institute: "", year: "" }],
    consultationCharges: "",
    currency: "INR",
    bankDetails: {
      accountHolderName: "",
      accountNumber: "",
      bankName: "",
      branchName: "",
      ifscCode: "",
      accountType: "",
      upiId: "",
    },
    licenseDocument: null,
    hospitalIdentityDocument: null,
  });

  const updateFormData = (field, value) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
  };

  const handleLanguageToggle = (language) => {
    setFormData((prev) => ({
      ...prev,
      languages: prev.languages.includes(language)
        ? prev.languages.filter((l) => l !== language)
        : [...prev.languages, language],
    }));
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

  const handleDateChange = (event) => {
    updateFormData("dateOfBirth", event?.date);
    setShowDatePicker(false);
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
      if (type === "profile") {
        updateFormData("profilePhoto", result.assets[0]);
      } else if (type === "license") {
        updateFormData("licenseDocument", result.assets[0]);
      } else if (type === "hospital") {
        updateFormData("hospitalIdentityDocument", result.assets[0]);
      }
    }
  };

  const validateStep = (step) => {
    switch (step) {
      case 1:
        return formData.name && formData.phone && formData.gender;
      case 2:
        return (
          formData.specialization &&
          formData.licenseNumber &&
          formData.experienceYears &&
          formData.consultationCharges
        );
      case 3:
        return (
          formData.bankDetails.accountHolderName &&
          formData.bankDetails.accountNumber &&
          formData.bankDetails.bankName &&
          formData.bankDetails.ifscCode &&
          formData.bankDetails.accountType
        );
      case 4:
        return formData.licenseDocument && formData.hospitalIdentityDocument;
      default:
        return false;
    }
  };

  const nextStep = () => {
    if (!validateStep(currentStep)) {
      Alert.alert("Incomplete", "Please fill in all required fields");
      return;
    }
    if (currentStep < 4) {
      setCurrentStep(currentStep + 1);
      animateProgress();
    }
  };

  const prevStep = () => {
    if (currentStep > 1) {
      setCurrentStep(currentStep - 1);
      animateProgress();
    }
  };

  const animateProgress = () => {
    Animated.timing(progressAnim, {
      toValue: ((currentStep - 1) * (width - 80)) / 3,
      duration: 300,
      useNativeDriver: false,
    }).start();
  };

  const uploadImageToStorage = async (imageUri, path) => {
    try {
      const response = await fetch(imageUri);
      const blob = await response.blob();
      const storageRef = ref(storage, `doctors/${user.uid}/${path}`);
      await uploadBytes(storageRef, blob);
      return await getDownloadURL(storageRef);
    } catch (error) {
      console.error("Error uploading image:", error);
      throw error;
    }
  };

  const submitProfile = async () => {
    if (!validateStep(4)) {
      Alert.alert("Incomplete", "Please upload all required documents");
      return;
    }

    setLoading(true);
    try {
      let profilePhotoUrl = null;
      let licenseDocumentUrl = null;
      let hospitalIdentityDocumentUrl = null;

      if (formData.profilePhoto) {
        profilePhotoUrl = await uploadImageToStorage(
          formData.profilePhoto.uri,
          "profile-photo.jpg"
        );
      }
      if (formData.licenseDocument) {
        licenseDocumentUrl = await uploadImageToStorage(
          formData.licenseDocument.uri,
          "license-document.jpg"
        );
      }
      if (formData.hospitalIdentityDocument) {
        hospitalIdentityDocumentUrl = await uploadImageToStorage(
          formData.hospitalIdentityDocument.uri,
          "hospital-id.jpg"
        );
      }

      const profileData = {
        uid: user.uid,
        name: formData.name,
        email: user.email,
        phone: formData.phone,
        role: "doctor",
        gender: formData.gender,
        dateOfBirth: formData.dateOfBirth.toISOString(),
        profilePhoto: profilePhotoUrl,
        specialization: formData.specialization.toLowerCase(),
        licenseNumber: formData.licenseNumber,
        experienceYears: parseInt(formData.experienceYears) || 0,
        experienceMonths: parseInt(formData.experienceMonths) || 0,
        registrationCouncil: formData.registrationCouncil,
        currentHospitalName: formData.currentHospitalName,
        currency: formData.currency,
        consultationCharges: parseInt(formData.consultationCharges) || 0,
        education: formData.education.filter(
          (edu) => edu.degree && edu.institute
        ),
        languages: formData.languages,
        bankDetails: formData.bankDetails,
        licenseDocument: licenseDocumentUrl,
        hospitalIdentityDocument: hospitalIdentityDocumentUrl,
        isProfileComplete: true,
        walletBalance: 0,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };

      await setDoc(doc(db, "users", user.uid), profileData, { merge: true });
      setUser({ ...user, ...profileData });
      // DevSettings.reload();
    } catch (error) {
      console.error("Error submitting profile:", error);
      Alert.alert("Error", "Failed to submit profile. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const renderStepIndicator = () => (
    <View style={styles.stepIndicator}>
      <View style={styles.progressTrack}>
        <Animated.View style={[styles.progressBar, { width: progressAnim }]} />
      </View>
      <View style={styles.stepsContainer}>
        {STEPS.map((step) => (
          <View key={step.id} style={styles.stepItem}>
            <View
              style={[
                styles.stepCircle,
                currentStep >= step.id && styles.stepCircleActive,
                currentStep > step.id && styles.stepCircleCompleted,
              ]}
            >
              {currentStep > step.id ? (
                <Ionicons name="checkmark" size={16} color="#fff" />
              ) : (
                <Ionicons
                  name={step.icon}
                  size={16}
                  color={currentStep >= step.id ? "#fff" : "#9CA3AF"}
                />
              )}
            </View>
            <Text
              style={[
                styles.stepLabel,
                currentStep >= step.id && styles.stepLabelActive,
              ]}
            >
              {step.title}
            </Text>
          </View>
        ))}
      </View>
    </View>
  );

  const renderPersonalInfo = () => (
    <ScrollView style={styles.stepContent} showsVerticalScrollIndicator={false}>
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Personal Information</Text>

        <View style={styles.photoSection}>
          <TouchableOpacity
            onPress={() => pickImage("profile")}
            style={styles.photoContainer}
          >
            {formData.profilePhoto ? (
              <Image
                source={{ uri: formData.profilePhoto.uri }}
                style={styles.profilePhoto}
              />
            ) : (
              <View style={styles.photoPlaceholder}>
                <Ionicons name="camera-outline" size={32} color="#9CA3AF" />
                <Text style={styles.photoPlaceholderText}>Add Photo</Text>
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
              value={
                formData.dateOfBirth
                  ? formData.dateOfBirth.toLocaleDateString()
                  : ""
              }
              mode="outlined"
              editable={false}
              style={styles.input}
              theme={inputTheme}
              right={
                <TextInput.Icon
                  icon="calendar"
                  // forceTextInputFocus={false}
                  disabled
                />
              }
            />
          </TouchableOpacity>

          {showDatePicker && (
            <DatePicker
              mode="single"
              onChange={(event) => handleDateChange(event)}
              date={formData?.dateOfBirth}
              styles={defaultStyles}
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

          <View style={styles.languagesContainer}>
            <Text style={styles.fieldLabel}>Languages Spoken</Text>
            <TouchableOpacity
              onPress={() => setLanguagesModalVisible(true)}
              style={styles.languagesInput}
            >
              <Text style={styles.languagesDisplayText}>
                {formData.languages.length > 0
                  ? formData.languages.join(", ")
                  : "Select languages you speak"}
              </Text>
              <Ionicons name="chevron-down" size={24} color="#888" />
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </ScrollView>
  );

  const renderProfessionalInfo = () => (
    <ScrollView style={styles.stepContent} showsVerticalScrollIndicator={false}>
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Professional Information</Text>

        <View style={styles.formGroup}>
          <TouchableOpacity onPress={() => setShowSpecModal(true)}>
            <TextInput
              label="Medical Specialization *"
              value={formData.specialization}
              mode="outlined"
              editable={false}
              style={styles.input}
              theme={inputTheme}
              right={
                <TextInput.Icon
                  icon="chevron-down"
                  // forceTextInputFocus={false}
                  disabled
                />
              }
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

          {/* <TouchableOpacity onPress={() => setShowCurrencyModal(true)}>
            <TextInput
              label="Currency"
              value={formData.currency}
              mode="outlined"
              editable={false}
              style={styles.input}
              theme={inputTheme}
              right={
                <TextInput.Icon
                  icon="chevron-down"
                  // forceTextInputFocus={false}
                  disabled
                />
              }
            />
          </TouchableOpacity> */}

          <TextInput
            label="Consultation Charges in Rs (per 10 mins) *"
            value={formData.consultationCharges}
            onChangeText={(text) => updateFormData("consultationCharges", text)}
            mode="outlined"
            keyboardType="numeric"
            style={styles.input}
            theme={inputTheme}
            left={<TextInput.Icon icon="cash" />}
          />

          <View style={styles.educationSection}>
            <Text style={styles.fieldLabel}>Education</Text>
            {formData.education.map((edu, index) => (
              <View key={index} style={styles.educationItem}>
                <TextInput
                  label="Degree"
                  value={edu.degree}
                  onChangeText={(text) =>
                    updateEducation(index, "degree", text)
                  }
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
      <View style={{ height: 250 }} />
    </ScrollView>
  );

  const renderBankDetails = () => (
    <ScrollView style={styles.stepContent} showsVerticalScrollIndicator={false}>
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Bank Details</Text>
        <Text style={styles.sectionSubtitle}>
          Required for consultation fee payments
        </Text>

        <View style={styles.formGroup}>
          <TextInput
            label="Account Holder Name *"
            value={formData.bankDetails.accountHolderName}
            onChangeText={(text) =>
              updateBankDetails("accountHolderName", text)
            }
            mode="outlined"
            style={styles.input}
            theme={inputTheme}
            left={<TextInput.Icon icon="account" />}
          />

          <TextInput
            label="Account Number *"
            value={formData.bankDetails.accountNumber}
            onChangeText={(text) => updateBankDetails("accountNumber", text)}
            mode="outlined"
            keyboardType="numeric"
            style={styles.input}
            theme={inputTheme}
            left={<TextInput.Icon icon="credit-card" />}
          />

          <TextInput
            label="Bank Name *"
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
            label="IFSC Code *"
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

          <TouchableOpacity onPress={() => setShowAccountTypeModal(true)}>
            <TextInput
              label="Account Type *"
              value={formData.bankDetails.accountType}
              mode="outlined"
              editable={false}
              style={styles.input}
              theme={inputTheme}
              left={<TextInput.Icon icon="card-account-details" />}
              right={
                <TextInput.Icon
                  icon="chevron-down"
                  // forceTextInputFocus={false}
                  disabled
                />
              }
            />
          </TouchableOpacity>

          {/* <View style={styles.divider}>
            <View style={styles.dividerLine} />
            <Text style={styles.dividerText}>OR</Text>
            <View style={styles.dividerLine} />
          </View> */}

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

          <View style={styles.bankInfoCard}>
            <View style={styles.bankInfoHeader}>
              <Ionicons name="information-circle" size={20} color="#2563EB" />
              <Text style={styles.bankInfoTitle}>Why do we need this?</Text>
            </View>
            <Text style={styles.bankInfoText}>
              Bank details are required to transfer consultation fees directly
              to your account. All information is encrypted and secure.
            </Text>
          </View>
        </View>
      </View>
      <View style={{ height: 150 }} />
    </ScrollView>
  );

  const renderDocuments = () => (
    <ScrollView style={styles.stepContent} showsVerticalScrollIndicator={false}>
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Upload Documents</Text>

        <View style={styles.documentsGrid}>
          <View style={styles.documentCard}>
            <Text style={styles.documentLabel}>Medical License *</Text>
            <TouchableOpacity
              onPress={() => pickImage("license")}
              style={styles.documentContainer}
            >
              {formData.licenseDocument ? (
                <Image
                  source={{ uri: formData.licenseDocument.uri }}
                  style={styles.documentImage}
                />
              ) : (
                <View style={styles.documentPlaceholder}>
                  <Ionicons name="document-outline" size={40} color="#9CA3AF" />
                  <Text style={styles.documentPlaceholderText}>
                    Upload License
                  </Text>
                </View>
              )}
            </TouchableOpacity>
          </View>

          <View style={styles.documentCard}>
            <Text style={styles.documentLabel}>Hospital ID *</Text>
            <TouchableOpacity
              onPress={() => pickImage("hospital")}
              style={styles.documentContainer}
            >
              {formData.hospitalIdentityDocument ? (
                <Image
                  source={{ uri: formData.hospitalIdentityDocument.uri }}
                  style={styles.documentImage}
                />
              ) : (
                <View style={styles.documentPlaceholder}>
                  <Ionicons name="card-outline" size={40} color="#9CA3AF" />
                  <Text style={styles.documentPlaceholderText}>
                    Upload Hospital ID
                  </Text>
                </View>
              )}
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </ScrollView>
  );

  // console.log("DOB new:", formData?.dateOfBirth.toISOString());

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={async () => await auth.signOut()}>
          <Ionicons name="chevron-back" size={24} color="#111827" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Complete Your Profile</Text>
        <View style={{ width: 24 }} />
      </View>

      {renderStepIndicator()}

      <View style={styles.content}>
        {currentStep === 1 && renderPersonalInfo()}
        {currentStep === 2 && renderProfessionalInfo()}
        {currentStep === 3 && renderBankDetails()}
        {currentStep === 4 && renderDocuments()}
      </View>

      <View style={styles.bottomNav}>
        {currentStep > 1 && (
          <TouchableOpacity onPress={prevStep} style={styles.backButton}>
            <Text style={styles.backButtonText}>Back</Text>
          </TouchableOpacity>
        )}

        <TouchableOpacity
          onPress={currentStep === 4 ? submitProfile : nextStep}
          style={[
            styles.nextButton,
            currentStep === 1 && styles.nextButtonFullWidth,
            // !validateStep(currentStep) && styles.nextButtonDisabled,
          ]}
          // disabled={!validateStep(currentStep) || loading}
        >
          {loading ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <Text style={styles.nextButtonText}>
              {currentStep === 4 ? "Complete Profile" : "Continue"}
            </Text>
          )}
        </TouchableOpacity>
      </View>

      <LanguagesModal
        visible={languagesModalVisible}
        onClose={() => setLanguagesModalVisible(false)}
        selectedLanguages={formData.languages}
        onLanguageToggle={handleLanguageToggle}
      />

      <SpecializationModal
        visible={showSpecModal}
        onClose={() => setShowSpecModal(false)}
        selectedSpecialization={formData.specialization}
        onSelect={(spec) => updateFormData("specialization", spec)}
      />

      <CurrencyModal
        visible={showCurrencyModal}
        onClose={() => setShowCurrencyModal(false)}
        selectedSpecialization={formData.currency}
        onSelect={(spec) => updateFormData("currency", spec)}
      />

      <AccountTypeModal
        visible={showAccountTypeModal}
        onClose={() => setShowAccountTypeModal(false)}
        selectedAccountType={formData.bankDetails.accountType}
        onSelect={(type) => updateBankDetails("accountType", type)}
      />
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
  container: { flex: 1, backgroundColor: "#FFFFFF" },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: "#F3F4F6",
  },
  headerTitle: { fontSize: 18, fontWeight: "600", color: "#111827" },
  stepIndicator: {
    paddingHorizontal: 20,
    paddingVertical: 24,
    backgroundColor: "#FAFAFA",
  },
  progressTrack: {
    height: 4,
    backgroundColor: "#E5E7EB",
    borderRadius: 2,
    marginBottom: 16,
  },
  progressBar: { height: 4, backgroundColor: "#2563EB", borderRadius: 2 },
  stepsContainer: { flexDirection: "row", justifyContent: "space-between" },
  stepItem: { alignItems: "center", flex: 1 },
  stepCircle: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: "#E5E7EB",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 8,
  },
  stepCircleActive: { backgroundColor: "#2563EB" },
  stepCircleCompleted: { backgroundColor: "#10B981" },
  stepLabel: { fontSize: 12, color: "#6B7280", textAlign: "center" },
  stepLabelActive: { color: "#111827", fontWeight: "500" },
  content: { flex: 1 },
  stepContent: { flex: 1, paddingHorizontal: 20 },
  section: { paddingVertical: 24 },
  sectionTitle: {
    fontSize: 20,
    fontWeight: "600",
    color: "#111827",
    marginBottom: 8,
  },
  sectionSubtitle: { fontSize: 14, color: "#6B7280", marginBottom: 24 },
  photoSection: { alignItems: "center", marginBottom: 32 },
  photoContainer: {
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: "#F3F4F6",
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 2,
    borderColor: "#E5E7EB",
    borderStyle: "dashed",
  },
  profilePhoto: { width: 96, height: 96, borderRadius: 48 },
  photoPlaceholder: { alignItems: "center" },
  photoPlaceholderText: { fontSize: 12, color: "#9CA3AF", marginTop: 8 },
  formGroup: { gap: 16 },
  input: { backgroundColor: "#FFFFFF" },
  fieldLabel: {
    fontSize: 16,
    fontWeight: "500",
    color: "#374151",
    marginBottom: 12,
  },
  genderSection: { marginTop: 8 },
  genderOptions: { flexDirection: "row", gap: 12 },
  genderOption: {
    flex: 1,
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "#D1D5DB",
    alignItems: "center",
  },
  genderOptionSelected: { backgroundColor: "#2563EB", borderColor: "#2563EB" },
  genderOptionText: { fontSize: 14, color: "#6B7280", fontWeight: "500" },
  genderOptionTextSelected: { color: "#FFFFFF" },
  experienceRow: { flexDirection: "row", gap: 12 },
  halfInput: { flex: 1 },
  educationSection: { marginTop: 8 },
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
  addEducationText: { fontSize: 14, color: "#2563EB", fontWeight: "500" },
  divider: { flexDirection: "row", alignItems: "center", marginVertical: 8 },
  dividerLine: { flex: 1, height: 1, backgroundColor: "#E5E7EB" },
  dividerText: {
    fontSize: 12,
    color: "#9CA3AF",
    marginHorizontal: 16,
    fontWeight: "500",
  },
  bankInfoCard: {
    backgroundColor: "#F0F9FF",
    borderRadius: 12,
    padding: 16,
    borderWidth: 1,
    borderColor: "#BAE6FD",
  },
  bankInfoHeader: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 8,
    gap: 8,
  },
  bankInfoTitle: { fontSize: 14, fontWeight: "600", color: "#1E40AF" },
  bankInfoText: { fontSize: 13, color: "#1E40AF", lineHeight: 18 },
  documentsGrid: { gap: 20 },
  documentCard: { marginBottom: 16 },
  documentLabel: {
    fontSize: 16,
    fontWeight: "500",
    color: "#374151",
    marginBottom: 12,
  },
  documentContainer: {
    height: 160,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: "#E5E7EB",
    borderStyle: "dashed",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#F9FAFB",
  },
  documentImage: { width: "100%", height: "100%", borderRadius: 10 },
  documentPlaceholder: { alignItems: "center" },
  documentPlaceholderText: { fontSize: 14, color: "#9CA3AF", marginTop: 12 },
  bottomNav: {
    flexDirection: "row",
    paddingHorizontal: 20,
    paddingVertical: 16,
    backgroundColor: "#FFFFFF",
    borderTopWidth: 1,
    borderTopColor: "#F3F4F6",
    gap: 12,
  },
  backButton: {
    flex: 1,
    paddingVertical: 14,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "#D1D5DB",
  },
  backButtonText: { fontSize: 16, color: "#374151", fontWeight: "500" },
  nextButton: {
    flex: 2,
    paddingVertical: 14,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#2563EB",
    borderRadius: 8,
  },
  nextButtonFullWidth: { flex: 1 },
  nextButtonDisabled: { backgroundColor: "#9CA3AF" },
  nextButtonText: { fontSize: 16, color: "#FFFFFF", fontWeight: "600" },
  modalOverlay: {
    flex: 1,
    justifyContent: "center",
    backgroundColor: "rgba(0,0,0,0.5)",
  },
  modalContainer: {
    backgroundColor: "#fff",
    margin: 20,
    borderRadius: 12,
    padding: 20,
    maxHeight: "80%",
  },
  modalHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 16,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: "bold",
    color: "#000",
    textAlign: "center",
    flex: 1,
  },
  modalScroll: { maxHeight: 400 },
  modalItem: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    padding: 16,
    marginVertical: 4,
    backgroundColor: "#f8f8f8",
    borderRadius: 8,
  },
  modalItemSelected: { backgroundColor: "#000" },
  modalItemText: { fontSize: 16, color: "#000" },
  modalItemTextSelected: { color: "#fff", fontWeight: "500" },
  modalButton: {
    marginTop: 20,
    backgroundColor: "#000",
    borderRadius: 12,
    paddingVertical: 16,
  },
  modalButtonText: {
    color: "#fff",
    fontSize: 16,
    textAlign: "center",
    fontWeight: "600",
  },
  languagesContainer: { marginBottom: 24 },
  languagesInput: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    padding: 16,
    backgroundColor: "#fff",
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#e0e0e0",
  },
  languagesDisplayText: { color: "#000", fontSize: 16 },
});

export default CompleteProfileScreen;
