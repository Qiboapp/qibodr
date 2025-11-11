import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  TextInput,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  Alert,
  BackHandler,
  Keyboard,
  KeyboardAvoidingView,
  Platform,
} from "react-native";
import { useLocalSearchParams, router } from "expo-router";
import { doc, getDoc, updateDoc, serverTimestamp } from "firebase/firestore";
import { db } from "../../../../FirebaseConfig";
import { useAuthStore } from "../../../zustand/authStore";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";

const PrescriptionScreen = () => {
  const { consultationId, patientId, doctorId } = useLocalSearchParams();
  const user = useAuthStore((state) => state.user);
  const [patientData, setPatientData] = useState(null);
  const [consultationData, setConsultationData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  // Prescription form state
  const [diagnosis, setDiagnosis] = useState("");
  const [medicines, setMedicines] = useState([
    {
      name: "",
      dosage: "",
      frequency: "",
      duration: "",
      instruction: "",
    },
  ]);
  const [tests, setTests] = useState([""]);
  const [advice, setAdvice] = useState("");
  const [followUpDate, setFollowUpDate] = useState("");

  // Handle hardware back button
  useEffect(() => {
    const backHandler = BackHandler.addEventListener(
      "hardwareBackPress",
      () => {
        router.replace("/");
        return true; // Prevent default behavior
      }
    );

    return () => backHandler.remove();
  }, []);

  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true);

        // Fetch patient data
        if (patientId) {
          const patientRef = doc(db, "users", patientId);
          const patientDoc = await getDoc(patientRef);
          if (patientDoc.exists()) {
            setPatientData(patientDoc.data());
          }
        }

        // Fetch consultation data
        if (consultationId) {
          const consultationRef = doc(db, "consultations", consultationId);
          const consultationDoc = await getDoc(consultationRef);
          if (consultationDoc.exists()) {
            setConsultationData(consultationDoc.data());
          }
        }
      } catch (error) {
        console.error("Error fetching data:", error);
        Alert.alert("Error", "Failed to load patient information");
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [consultationId, patientId]);

  const handleClose = () => {
    router.replace("/");
  };

  const addMedicine = () => {
    setMedicines([
      ...medicines,
      {
        name: "",
        dosage: "",
        frequency: "",
        duration: "",
        instruction: "",
      },
    ]);
  };

  const removeMedicine = (index) => {
    if (medicines.length > 1) {
      const updatedMedicines = [...medicines];
      updatedMedicines.splice(index, 1);
      setMedicines(updatedMedicines);
    }
  };

  const updateMedicine = (index, field, value) => {
    const updatedMedicines = [...medicines];
    updatedMedicines[index][field] = value;
    setMedicines(updatedMedicines);
  };

  const addTest = () => {
    setTests([...tests, ""]);
  };

  const removeTest = (index) => {
    if (tests.length > 1) {
      const updatedTests = [...tests];
      updatedTests.splice(index, 1);
      setTests(updatedTests);
    }
  };

  const updateTest = (index, value) => {
    const updatedTests = [...tests];
    updatedTests[index] = value;
    setTests(updatedTests);
  };

  const handleSavePrescription = async () => {
    if (!diagnosis.trim()) {
      Alert.alert("Validation Error", "Please enter a diagnosis");
      return;
    }

    try {
      setSaving(true);

      const prescriptionData = {
        diagnosis: diagnosis.trim(),
        medicines: medicines.filter((med) => med.name.trim() !== ""),
        tests: tests.filter((test) => test.trim() !== ""),
        advice: advice.trim(),
        followUpDate: followUpDate.trim(),
        prescribedBy: user.uid,
        prescribedAt: serverTimestamp(),
      };

      // Update consultation with prescription
      const consultationRef = doc(db, "consultations", consultationId);
      await updateDoc(consultationRef, {
        prescription: prescriptionData,
        updatedAt: serverTimestamp(),
      });

      Alert.alert("Success", "Prescription saved successfully", [
        { text: "OK", onPress: () => router.replace("/") },
      ]);
    } catch (error) {
      console.error("Error saving prescription:", error);
      Alert.alert("Error", "Failed to save prescription");
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <SafeAreaView style={styles.container}>
        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity onPress={handleClose} style={styles.closeButton}>
            <Ionicons name="close" size={24} color="#000" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Create Prescription</Text>
          <View />
        </View>

        <View style={styles.centerContent}>
          <Text>Loading patient information...</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={handleClose} style={styles.closeButton}>
          <Ionicons name="close" size={24} color="#000" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Create Prescription</Text>
        <View />
      </View>

      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        keyboardVerticalOffset={30} // adjust depending on header height
      >
        <ScrollView contentContainerStyle={styles.scrollContent}>
          {/* Patient Information */}
          <View style={styles.patientInfo}>
            <Text style={styles.sectionTitle}>Patient Information</Text>
            {patientData ? (
              <>
                <View style={styles.infoRow}>
                  <Text style={styles.infoLabel}>Name:</Text>
                  <Text style={styles.infoValue}>
                    {patientData.name || "Not provided"}
                  </Text>
                </View>
                <View style={styles.infoRow}>
                  <Text style={styles.infoLabel}>Age:</Text>
                  <Text style={styles.infoValue}>
                    {patientData.age
                      ? `${patientData.age} years`
                      : "Not provided"}
                  </Text>
                </View>
                <View style={styles.infoRow}>
                  <Text style={styles.infoLabel}>Gender:</Text>
                  <Text style={styles.infoValue}>
                    {patientData.gender || "Not provided"}
                  </Text>
                </View>
              </>
            ) : (
              <Text>Patient information not available</Text>
            )}
          </View>

          {/* Diagnosis */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Diagnosis *</Text>
            <TextInput
              style={[styles.input, styles.textArea]}
              placeholder="e.g., Acute Sinusitis"
              value={diagnosis}
              onChangeText={setDiagnosis}
              multiline
              numberOfLines={3}
              placeholderTextColor={"#333"}
            />
          </View>

          {/* Medicines */}
          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>Medicines</Text>
            </View>

            {medicines.map((medicine, index) => (
              <View key={index} style={styles.medicineCard}>
                <View style={styles.medicineHeader}>
                  <Text style={styles.medicineNumber}>
                    Medicine #{index + 1}
                  </Text>
                  {medicines.length > 1 && (
                    <TouchableOpacity
                      onPress={() => removeMedicine(index)}
                      style={styles.removeButton}
                    >
                      <Text style={styles.removeButtonText}>Remove</Text>
                    </TouchableOpacity>
                  )}
                </View>

                <TextInput
                  style={styles.input}
                  placeholder="Medicine name"
                  value={medicine.name}
                  onChangeText={(text) => updateMedicine(index, "name", text)}
                  placeholderTextColor={"#000"}
                />

                <TextInput
                  style={styles.input}
                  placeholder="Dosage (e.g., 500mg)"
                  value={medicine.dosage}
                  onChangeText={(text) => updateMedicine(index, "dosage", text)}
                  placeholderTextColor={"#000"}
                />

                <TextInput
                  style={styles.input}
                  placeholder="Frequency (e.g., twice daily)"
                  value={medicine.frequency}
                  onChangeText={(text) =>
                    updateMedicine(index, "frequency", text)
                  }
                  placeholderTextColor={"#000"}
                />
                <TextInput
                  style={styles.input}
                  placeholder="Duration (e.g., 5 days)"
                  value={medicine.duration}
                  onChangeText={(text) =>
                    updateMedicine(index, "duration", text)
                  }
                  placeholderTextColor={"#000"}
                />
                <TextInput
                  style={styles.input}
                  placeholder="Instruction (e.g.,Take it in morning and before sleep)"
                  value={medicine.instruction}
                  onChangeText={(text) =>
                    updateMedicine(index, "instruction", text)
                  }
                  placeholderTextColor={"#000"}
                />
              </View>
            ))}

            <TouchableOpacity onPress={addMedicine} style={styles.addButton}>
              <Text style={styles.addButtonText}>+ Add</Text>
            </TouchableOpacity>
          </View>

          {/* Tests */}
          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>Recommended Tests</Text>
            </View>

            {tests.map((test, index) => (
              <View key={index} style={styles.testRow}>
                <TextInput
                  style={[styles.input, styles.testInput]}
                  placeholder={`Test #${index + 1}`}
                  value={test}
                  onChangeText={(text) => updateTest(index, text)}
                  placeholderTextColor={"#000"}
                />
                {tests.length > 1 && (
                  <TouchableOpacity
                    onPress={() => removeTest(index)}
                    style={styles.removeTestButton}
                  >
                    <Ionicons name="trash" color={"#FF3B30"} size={24} />
                    {/* <Text style={styles.removeButtonText}>×</Text> */}
                  </TouchableOpacity>
                )}
              </View>
            ))}

            <TouchableOpacity onPress={addTest} style={styles.addButton}>
              <Text style={styles.addButtonText}>+ Add</Text>
            </TouchableOpacity>
          </View>

          {/* Advice */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Medical Advice</Text>
            <TextInput
              style={[styles.input, styles.textArea]}
              placeholder="Additional Instructions (e.g., how to take, side effects to watch for)"
              value={advice}
              onChangeText={setAdvice}
              multiline
              numberOfLines={3}
              placeholderTextColor={"#333"}
            />
          </View>

          {/* Follow-up */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Follow-up Date</Text>
            <TextInput
              style={styles.input}
              placeholder="e.g., After 1 week"
              value={followUpDate}
              onChangeText={setFollowUpDate}
              placeholderTextColor={"#333"}
            />
          </View>

          {/* <View style={{ height: 100 }} /> */}

          {/* Action Buttons */}
          <View style={styles.buttonContainer}>
            <TouchableOpacity
              style={[styles.button, styles.cancelButton]}
              onPress={handleClose}
            >
              <Text style={styles.cancelButtonText}>Cancel</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.button, styles.saveButton]}
              onPress={handleSavePrescription}
              disabled={saving}
            >
              <Text style={styles.saveButtonText}>
                {saving ? "Saving..." : "Save Prescription"}
              </Text>
            </TouchableOpacity>
          </View>

          {/* <View style={{ height: 50 }} /> */}
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#fff",
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: "white",
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: "600",
    color: "#333",
    flex: 1,
    textAlign: "center",
    marginRight: 40, // Compensate for close button width
  },
  closeButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "#f0f0f0",
    justifyContent: "center",
    alignItems: "center",
  },
  closeIcon: {
    fontSize: 24,
    color: "#666",
    fontWeight: "300",
  },
  scrollContent: {
    padding: 16,
    paddingBottom: 32,
  },
  centerContent: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  patientInfo: {
    backgroundColor: "white",
    padding: 16,
    borderRadius: 8,
    marginBottom: 20,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.2,
    shadowRadius: 2,
    elevation: 2,
  },
  section: {
    backgroundColor: "white",
    padding: 16,
    borderRadius: 8,
    marginBottom: 20,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.2,
    shadowRadius: 2,
    elevation: 2,
  },
  sectionHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 12,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: "600",
    color: "#333",
    marginBottom: 12,
  },
  infoRow: {
    flexDirection: "row",
    marginBottom: 8,
  },
  infoLabel: {
    fontWeight: "600",
    width: 80,
    color: "#555",
  },
  infoValue: {
    flex: 1,
    color: "#333",
  },
  input: {
    borderWidth: 1,
    borderColor: "#ddd",
    borderRadius: 6,
    padding: 12,
    marginBottom: 12,
    fontSize: 16,
    color: "#000",
  },
  textArea: {
    minHeight: 100,
    textAlignVertical: "top",
  },
  medicineCard: {
    borderWidth: 1,
    borderColor: "#eee",
    borderRadius: 6,
    padding: 12,
    marginBottom: 12,
    backgroundColor: "#f9f9f9",
  },
  medicineHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 8,
  },
  medicineNumber: {
    fontWeight: "600",
    color: "#555",
  },
  addButton: {
    padding: 8,
    flexDirection: "row",
    justifyContent: "flex-end",
  },
  addButtonText: {
    color: "#007AFF",
    fontWeight: "600",
  },
  removeButton: {
    padding: 4,
  },
  removeButtonText: {
    color: "#FF3B30",
  },
  testRow: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 8,
  },
  testInput: {
    flex: 1,
    marginBottom: 0,
    marginRight: 8,
  },
  removeTestButton: {
    // padding: 8,
    // backgroundColor: "#FF3B30",
    borderRadius: 4,
    width: 30,
    height: 30,
    justifyContent: "center",
    alignItems: "center",
  },
  buttonContainer: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginTop: 16,
  },
  button: {
    flex: 1,
    padding: 16,
    borderRadius: 8,
    alignItems: "center",
    marginHorizontal: 8,
  },
  cancelButton: {
    backgroundColor: "#f0f0f0",
    borderWidth: 1,
    borderColor: "#ddd",
  },
  cancelButtonText: {
    color: "#333",
    fontWeight: "600",
  },
  saveButton: {
    backgroundColor: "#007AFF",
  },
  saveButtonText: {
    color: "white",
    fontWeight: "600",
  },
});

export default PrescriptionScreen;
