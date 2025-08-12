import React, { useState, useRef } from 'react';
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
  StatusBar,
} from 'react-native';
import { TextInput } from 'react-native-paper';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons, MaterialIcons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import DateTimePicker from '@react-native-community/datetimepicker';
import { doc, setDoc, serverTimestamp } from 'firebase/firestore';
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import { db, storage } from '../../../FirebaseConfig'; // Adjust path as needed
import { useAuthStore } from '../../zustand/authStore';
import { router } from 'expo-router';

const { width, height } = Dimensions.get('window');

const STEPS = [
  { id: 1, title: 'Personal Info', icon: 'person-outline' },
  { id: 2, title: 'Professional', icon: 'medical-outline' },
  { id: 3, title: 'Documents', icon: 'document-text-outline' },
];

const SPECIALIZATIONS = [
  'Cardiologist',
  'Dermatologist',
  'Endocrinologist',
  'Gastroenterologist',
  'General Physician',
  'Hematologist',
  'Infectious Disease Specialist',
  'Internal Medicine Specialist',
  'Neurologist',
  'Gynecologist',
  'Oncologist',
  'Ophthalmologist',
  'Orthopedist',
  'ENT Specialist',
  'Pediatrician',
  'Psychiatrist',
  'Pulmonologist',
  'Radiologist',
  'Surgeon',
  'Urologist',
];


const CompleteProfileScreen = ({ navigation }) => {
  const user = useAuthStore(state => state.user);
  const setUser = useAuthStore(state => state.setUser);
  
  const [currentStep, setCurrentStep] = useState(1);
  const [loading, setLoading] = useState(false);
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [showSpecModal, setShowSpecModal] = useState(false);
  
  const scrollRef = useRef();
  const progressAnim = useRef(new Animated.Value(0)).current;

  // Form data
  const [formData, setFormData] = useState({
    // Personal Info
    name: '',
    phone: '',
    dateOfBirth: new Date(),
    gender: '',
    profilePhoto: null,
    
    // Professional Info
    specialization: '',
    licenseNumber: '',
    experienceYears: '',
    experienceMonths: '',
    registrationCouncil: '',
    currentHospitalName: '',
    education: [{ degree: '', institute: '', year: '' }],
    
    // Documents
    licenseDocument: null,
    hospitalIdentityDocument: null,
  });

  const updateFormData = (field, value) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const updateEducation = (index, field, value) => {
    const updatedEducation = [...formData.education];
    updatedEducation[index][field] = value;
    setFormData(prev => ({ ...prev, education: updatedEducation }));
  };

  const addEducation = () => {
    setFormData(prev => ({
      ...prev,
      education: [...prev.education, { degree: '', institute: '', year: '' }]
    }));
  };

  const uploadImageToStorage = async (imageUri, path) => {
    try {
      const response = await fetch(imageUri);
      const blob = await response.blob();
      const storageRef = ref(storage, `doctors/${user.uid}/${path}`);
      await uploadBytes(storageRef, blob);
      return await getDownloadURL(storageRef);
    } catch (error) {
      console.error('Error uploading image:', error);
      throw error;
    }
  };

  const pickImage = async (type) => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert('Permission needed', 'Please grant camera roll permissions');
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: type === 'profile' ? [1, 1] : [4, 3],
      quality: 0.8,
    });

    if (!result.canceled) {
      if (type === 'profile') {
        updateFormData('profilePhoto', result.assets[0]);
      } else if (type === 'license') {
        updateFormData('licenseDocument', result.assets[0]);
      } else if (type === 'hospital') {
        updateFormData('hospitalIdentityDocument', result.assets[0]);
      }
    }
  };

  const validateStep = (step) => {
    switch (step) {
      case 1:
        return formData.name && formData.phone && formData.gender;
      case 2:
        return formData.specialization && formData.licenseNumber && formData.experienceYears;
      case 3:
        return formData.licenseDocument && formData.hospitalIdentityDocument;
      default:
        return false;
    }
  };

  const nextStep = () => {
    if (!validateStep(currentStep)) {
      Alert.alert('Incomplete', 'Please fill in all required fields');
      return;
    }
    
    if (currentStep < 3) {
      setCurrentStep(currentStep + 1);
      animateProgress();
      scrollToStep(currentStep + 1);
    }
  };

  const prevStep = () => {
    if (currentStep > 1) {
      setCurrentStep(currentStep - 1);
      animateProgress();
      scrollToStep(currentStep - 1);
    }
  };

  const animateProgress = () => {
    Animated.timing(progressAnim, {
      toValue: (currentStep - 1) * (width - 80) / 2,
      duration: 300,
      useNativeDriver: false,
    }).start();
  };

  const scrollToStep = (step) => {
    scrollRef.current?.scrollTo({
      x: (step - 1) * width,
      animated: true,
    });
  };

  const submitProfile = async () => {
    if (!validateStep(3)) {
      Alert.alert('Incomplete', 'Please upload all required documents');
      return;
    }

    setLoading(true);

    try {
      // Upload images
      let profilePhotoUrl = null;
      let licenseDocumentUrl = null;
      let hospitalIdentityDocumentUrl = null;

      if (formData.profilePhoto) {
        profilePhotoUrl = await uploadImageToStorage(formData.profilePhoto.uri, 'profile-photo.jpg');
      }

      if (formData.licenseDocument) {
        licenseDocumentUrl = await uploadImageToStorage(formData.licenseDocument.uri, 'license-document.jpg');
      }

      if (formData.hospitalIdentityDocument) {
        hospitalIdentityDocumentUrl = await uploadImageToStorage(formData.hospitalIdentityDocument.uri, 'hospital-id.jpg');
      }

      // Prepare profile data
      const profileData = {
        uid: user.uid,
        name: formData.name,
        email: user.email,
        phone: formData.phone,
        role: 'doctor',
        gender: formData.gender,
        dateOfBirth: formData.dateOfBirth.toISOString(),
        profilePhoto: profilePhotoUrl,
        specialization: formData.specialization.toLowerCase(),
        licenseNumber: formData.licenseNumber,
        experienceYears: parseInt(formData.experienceYears) || 0,
        experienceMonths: parseInt(formData.experienceMonths) || 0,
        registrationCouncil: formData.registrationCouncil,
        currentHospitalName: formData.currentHospitalName,
        education: formData.education.filter(edu => edu.degree && edu.institute),
        licenseDocument: licenseDocumentUrl,
        hospitalIdentityDocument: hospitalIdentityDocumentUrl,
        isProfileComplete: true,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };

      // Save to Firestore
      await setDoc(doc(db, 'users', user.uid), profileData, { merge: true });

      // Update local user state
      setUser({ ...user, ...profileData });

      Alert.alert('Success!', 'Your profile has been completed successfully', [
        { text: 'Continue', onPress: () => router.replace('/') }
      ]);

    } catch (error) {
      console.error('Error submitting profile:', error);
      Alert.alert('Error', 'Failed to submit profile. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const renderStepIndicator = () => (
    <View style={styles.stepIndicator}>
      <View style={styles.progressTrack}>
        <Animated.View 
          style={[
            styles.progressBar,
            { width: progressAnim }
          ]} 
        />
      </View>
      <View style={styles.stepsContainer}>
        {STEPS.map((step, index) => (
          <View key={step.id} style={styles.stepItem}>
            <View style={[
              styles.stepCircle,
              currentStep >= step.id && styles.stepCircleActive,
              currentStep > step.id && styles.stepCircleCompleted
            ]}>
              {currentStep > step.id ? (
                <Ionicons name="checkmark" size={16} color="#fff" />
              ) : (
                <Ionicons 
                  name={step.icon} 
                  size={16} 
                  color={currentStep >= step.id ? '#fff' : '#9CA3AF'} 
                />
              )}
            </View>
            <Text style={[
              styles.stepLabel,
              currentStep >= step.id && styles.stepLabelActive
            ]}>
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
        
        {/* Profile Photo */}
        <View style={styles.photoSection}>
          <TouchableOpacity onPress={() => pickImage('profile')} style={styles.photoContainer}>
            {formData.profilePhoto ? (
              <Image source={{ uri: formData.profilePhoto.uri }} style={styles.profilePhoto} />
            ) : (
              <View style={styles.photoPlaceholder}>
                <Ionicons name="camera-outline" size={32} color="#9CA3AF" />
                <Text style={styles.photoPlaceholderText}>Add Photo</Text>
              </View>
            )}
          </TouchableOpacity>
        </View>

        {/* Form Fields */}
        <View style={styles.formGroup}>
          <TextInput
            label="Full Name *"
            value={formData.name}
            onChangeText={(text) => updateFormData('name', text)}
            mode="outlined"
            style={styles.input}
            theme={inputTheme}
          />

          <TextInput
            label="Phone Number *"
            value={formData.phone}
            onChangeText={(text) => updateFormData('phone', text)}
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
              right={<TextInput.Icon icon="calendar" />}
            />
          </TouchableOpacity>

          {showDatePicker && (
            <DateTimePicker
              value={formData.dateOfBirth}
              mode="date"
              display="default"
              onChange={(event, date) => {
                setShowDatePicker(false);
                if (date) updateFormData('dateOfBirth', date);
              }}
            />
          )}

          <View style={styles.genderSection}>
            <Text style={styles.fieldLabel}>Gender *</Text>
            <View style={styles.genderOptions}>
              {['male', 'female', 'other'].map((option) => (
                <TouchableOpacity
                  key={option}
                  style={[
                    styles.genderOption,
                    formData.gender === option && styles.genderOptionSelected
                  ]}
                  onPress={() => updateFormData('gender', option)}
                >
                  <Text style={[
                    styles.genderOptionText,
                    formData.gender === option && styles.genderOptionTextSelected
                  ]}>
                    {option.charAt(0).toUpperCase() + option.slice(1)}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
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
              right={<TextInput.Icon icon="chevron-down" />}
            />
          </TouchableOpacity>

          <TextInput
            label="Medical License Number *"
            value={formData.licenseNumber}
            onChangeText={(text) => updateFormData('licenseNumber', text)}
            mode="outlined"
            style={styles.input}
            theme={inputTheme}
          />

          <View style={styles.experienceRow}>
            <TextInput
              label="Experience (Years) *"
              value={formData.experienceYears}
              onChangeText={(text) => updateFormData('experienceYears', text)}
              mode="outlined"
              keyboardType="numeric"
              style={[styles.input, styles.halfInput]}
              theme={inputTheme}
            />
            <TextInput
              label="Months"
              value={formData.experienceMonths}
              onChangeText={(text) => updateFormData('experienceMonths', text)}
              mode="outlined"
              keyboardType="numeric"
              style={[styles.input, styles.halfInput]}
              theme={inputTheme}
            />
          </View>

          <TextInput
            label="Registration Council"
            value={formData.registrationCouncil}
            onChangeText={(text) => updateFormData('registrationCouncil', text)}
            mode="outlined"
            style={styles.input}
            theme={inputTheme}
          />

          <TextInput
            label="Current Hospital/Clinic"
            value={formData.currentHospitalName}
            onChangeText={(text) => updateFormData('currentHospitalName', text)}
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
                  onChangeText={(text) => updateEducation(index, 'degree', text)}
                  mode="outlined"
                  style={styles.input}
                  theme={inputTheme}
                />
                <TextInput
                  label="Institute"
                  value={edu.institute}
                  onChangeText={(text) => updateEducation(index, 'institute', text)}
                  mode="outlined"
                  style={styles.input}
                  theme={inputTheme}
                />
                <TextInput
                  label="Year"
                  value={edu.year}
                  onChangeText={(text) => updateEducation(index, 'year', text)}
                  mode="outlined"
                  keyboardType="numeric"
                  style={styles.input}
                  theme={inputTheme}
                />
              </View>
            ))}
            <TouchableOpacity onPress={addEducation} style={styles.addEducationButton}>
              <Ionicons name="add-circle-outline" size={20} color="#2563EB" />
              <Text style={styles.addEducationText}>Add Another Degree</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
      <View style={{height: 250}}/>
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
              onPress={() => pickImage('license')}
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
                  <Text style={styles.documentPlaceholderText}>Upload License</Text>
                </View>
              )}
            </TouchableOpacity>
          </View>

          <View style={styles.documentCard}>
            <Text style={styles.documentLabel}>Hospital ID *</Text>
            <TouchableOpacity 
              onPress={() => pickImage('hospital')}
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
                  <Text style={styles.documentPlaceholderText}>Upload Hospital ID</Text>
                </View>
              )}
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </ScrollView>
  );

  const SpecializationModal = () => (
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
                  formData.specialization === spec && styles.modalItemSelected
                ]}
                onPress={() => {
                  updateFormData('specialization', spec);
                  setShowSpecModal(false);
                }}
              >
                <Text style={[
                  styles.modalItemText,
                  formData.specialization === spec && styles.modalItemTextSelected
                ]}>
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
    )
  );

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor="#fff" />
      
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Ionicons name="chevron-back" size={24} color="#111827" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Complete Your Profile</Text>
        <View style={{ width: 24 }} />
      </View>

      {/* Step Indicator */}
      {renderStepIndicator()}

      {/* Content */}
      <View style={styles.content}>
        {currentStep === 1 && renderPersonalInfo()}
        {currentStep === 2 && renderProfessionalInfo()}
        {currentStep === 3 && renderDocuments()}
      </View>

      {/* Bottom Navigation */}
      <View style={styles.bottomNav}>
        {currentStep > 1 && (
          <TouchableOpacity onPress={prevStep} style={styles.backButton}>
            <Text style={styles.backButtonText}>Back</Text>
          </TouchableOpacity>
        )}
        
        <TouchableOpacity
          onPress={currentStep === 3 ? submitProfile : nextStep}
          style={[
            styles.nextButton,
            currentStep === 1 && styles.nextButtonFullWidth,
            !validateStep(currentStep) && styles.nextButtonDisabled
          ]}
          disabled={!validateStep(currentStep) || loading}
        >
          {loading ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <Text style={styles.nextButtonText}>
              {currentStep === 3 ? 'Complete Profile' : 'Continue'}
            </Text>
          )}
        </TouchableOpacity>
      </View>

      <SpecializationModal />
    </SafeAreaView>
  );
};

const inputTheme = {
  colors: {
    primary: '#2563EB',
    outline: '#D1D5DB',
    onSurface: '#111827',
    surface: '#F9FAFB',
  },
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F6',
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#111827',
  },
  stepIndicator: {
    paddingHorizontal: 20,
    paddingVertical: 24,
    backgroundColor: '#FAFAFA',
  },
  progressTrack: {
    height: 4,
    backgroundColor: '#E5E7EB',
    borderRadius: 2,
    marginBottom: 16,
  },
  progressBar: {
    height: 4,
    backgroundColor: '#2563EB',
    borderRadius: 2,
  },
  stepsContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  stepItem: {
    alignItems: 'center',
    flex: 1,
  },
  stepCircle: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#E5E7EB',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
  },
  stepCircleActive: {
    backgroundColor: '#2563EB',
  },
  stepCircleCompleted: {
    backgroundColor: '#10B981',
  },
  stepLabel: {
    fontSize: 12,
    color: '#6B7280',
    textAlign: 'center',
  },
  stepLabelActive: {
    color: '#111827',
    fontWeight: '500',
  },
  content: {
    flex: 1,
  },
  stepContent: {
    flex: 1,
    paddingHorizontal: 20,
  },
  section: {
    paddingVertical: 24,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: '600',
    color: '#111827',
    marginBottom: 24,
  },
  photoSection: {
    alignItems: 'center',
    marginBottom: 32,
  },
  photoContainer: {
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: '#F3F4F6',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: '#E5E7EB',
    borderStyle: 'dashed',
  },
  profilePhoto: {
    width: 96,
    height: 96,
    borderRadius: 48,
  },
  photoPlaceholder: {
    alignItems: 'center',
  },
  photoPlaceholderText: {
    fontSize: 12,
    color: '#9CA3AF',
    marginTop: 8,
  },
  formGroup: {
    gap: 16,
  },
  input: {
    backgroundColor: '#FFFFFF',
  },
  fieldLabel: {
    fontSize: 16,
    fontWeight: '500',
    color: '#374151',
    marginBottom: 12,
  },
  genderSection: {
    marginTop: 8,
  },
  genderOptions: {
    flexDirection: 'row',
    gap: 12,
  },
  genderOption: {
    flex: 1,
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#D1D5DB',
    alignItems: 'center',
  },
  genderOptionSelected: {
    backgroundColor: '#2563EB',
    borderColor: '#2563EB',
  },
  genderOptionText: {
    fontSize: 14,
    color: '#6B7280',
    fontWeight: '500',
  },
  genderOptionTextSelected: {
    color: '#FFFFFF',
  },
  experienceRow: {
    flexDirection: 'row',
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
    borderBottomColor: '#F3F4F6',
  },
  addEducationButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    gap: 8,
  },
  addEducationText: {
    fontSize: 14,
    color: '#2563EB',
    fontWeight: '500',
  },
  documentsGrid: {
    gap: 20,
  },
  documentCard: {
    marginBottom: 16,
  },
  documentLabel: {
    fontSize: 16,
    fontWeight: '500',
    color: '#374151',
    marginBottom: 12,
  },
  documentContainer: {
    height: 160,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: '#E5E7EB',
    borderStyle: 'dashed',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#F9FAFB',
  },
  documentImage: {
    width: '100%',
    height: '100%',
    borderRadius: 10,
  },
  documentPlaceholder: {
    alignItems: 'center',
  },
  documentPlaceholderText: {
    fontSize: 14,
    color: '#9CA3AF',
    marginTop: 12,
  },
  bottomNav: {
    flexDirection: 'row',
    paddingHorizontal: 20,
    paddingVertical: 16,
    backgroundColor: '#FFFFFF',
    borderTopWidth: 1,
    borderTopColor: '#F3F4F6',
    gap: 12,
  },
  backButton: {
    flex: 1,
    paddingVertical: 14,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#D1D5DB',
  },
  backButtonText: {
    fontSize: 16,
    color: '#374151',
    fontWeight: '500',
  },
  nextButton: {
    flex: 2,
    paddingVertical: 14,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#2563EB',
    borderRadius: 8,
  },
  nextButtonFullWidth: {
    flex: 1,
  },
  nextButtonDisabled: {
    backgroundColor: '#9CA3AF',
  },
  nextButtonText: {
    fontSize: 16,
    color: '#FFFFFF',
    fontWeight: '600',
  },
  modalOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContainer: {
    backgroundColor: '#FFFFFF',
    margin: 20,
    borderRadius: 12,
    maxHeight: '70%',
    minWidth: '80%',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F6',
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#111827',
  },
  modalContent: {
    maxHeight: 400,
  },
  modalItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F6',
  },
  modalItemSelected: {
    backgroundColor: '#F0F9FF',
  },
  modalItemText: {
    fontSize: 16,
    color: '#374151',
  },
  modalItemTextSelected: {
    color: '#2563EB',
    fontWeight: '500',
  },
});

export default CompleteProfileScreen;