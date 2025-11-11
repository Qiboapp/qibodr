import React, { useState } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  Alert,
  KeyboardAvoidingView,
  Platform,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRazorpaySetup } from "../../../hooks/useRazorpaySetup";
import Ionicons from "@expo/vector-icons/Ionicons";
import { router } from "expo-router";

const WithdrawalScreen = ({ navigation }) => {
  const { loading, setupData, createContact, createFundAccount, createPayout } =
    useRazorpaySetup();
  const [currentStep, setCurrentStep] = useState(0);
  const [formData, setFormData] = useState({
    // Contact form
    name: "",
    email: "",
    phone: "",
    // Bank account form
    accountName: "",
    accountNumber: "",
    ifsc: "",
    // Withdrawal form
    amount: "",
  });

  React.useEffect(() => {
    // Determine current step based on setup data
    if (!setupData.contactId) {
      setCurrentStep(0); // Create contact
    } else if (!setupData.fundAccountId) {
      setCurrentStep(1); // Create fund account
    } else {
      setCurrentStep(2); // Withdraw money
    }
  }, [setupData]);

  const handleCreateContact = async () => {
    try {
      if (!formData.name || !formData.phone) {
        Alert.alert("Error", "Please fill in all required fields");
        return;
      }

      await createContact({
        name: formData.name,
        email: formData.email,
        phone: formData.phone,
      });

      Alert.alert("Success", "Contact created successfully!");
      setCurrentStep(1);
    } catch (error) {
      Alert.alert("Error", error.message);
    }
  };

  const handleCreateFundAccount = async () => {
    try {
      if (!formData.accountName || !formData.accountNumber || !formData.ifsc) {
        Alert.alert("Error", "Please fill in all bank account details");
        return;
      }

      await createFundAccount({
        name: formData.accountName,
        account_number: formData.accountNumber,
        ifsc: formData.ifsc.toUpperCase(),
      });

      Alert.alert("Success", "Bank account added successfully!");
      setCurrentStep(2);
    } catch (error) {
      Alert.alert("Error", error.message);
    }
  };

  const handleWithdraw = async () => {
    try {
      if (!formData.amount || parseFloat(formData.amount) <= 0) {
        Alert.alert("Error", "Please enter a valid amount");
        return;
      }

      const result = await createPayout(parseFloat(formData.amount));
      Alert.alert("Success", `Withdrawal initiated! Payout ID: ${result.id}`);

      // Navigate back or to success screen
      navigation.goBack();
    } catch (error) {
      Alert.alert("Error", error.message);
    }
  };

  const renderContactForm = () => (
    <View style={styles.stepContainer}>
      <Text style={styles.stepTitle}>Step 1: Create Contact</Text>
      <Text style={styles.stepDescription}>
        We need your basic information to set up withdrawals
      </Text>

      <View style={styles.inputContainer}>
        <Text style={styles.label}>Full Name *</Text>
        <TextInput
          style={styles.input}
          value={formData.name}
          onChangeText={(text) =>
            setFormData((prev) => ({ ...prev, name: text }))
          }
          placeholder="Enter your full name"
          placeholderTextColor={"#ccc"}
        />
      </View>

      <View style={styles.inputContainer}>
        <Text style={styles.label}>Email</Text>
        <TextInput
          style={styles.input}
          value={formData.email}
          onChangeText={(text) =>
            setFormData((prev) => ({ ...prev, email: text }))
          }
          placeholder="Enter your email"
          keyboardType="email-address"
          placeholderTextColor={"#ccc"}
        />
      </View>

      <View style={styles.inputContainer}>
        <Text style={styles.label}>Phone Number *</Text>
        <TextInput
          style={styles.input}
          value={formData.phone}
          onChangeText={(text) =>
            setFormData((prev) => ({ ...prev, phone: text }))
          }
          placeholder="Enter your phone number"
          keyboardType="phone-pad"
          placeholderTextColor={"#ccc"}
        />
      </View>

      <TouchableOpacity
        style={[styles.button, loading && styles.buttonDisabled]}
        onPress={handleCreateContact}
        disabled={loading}
      >
        <Text style={styles.buttonText}>
          {loading ? "Creating..." : "Create Contact"}
        </Text>
      </TouchableOpacity>
    </View>
  );

  const renderBankAccountForm = () => (
    <View style={styles.stepContainer}>
      <Text style={styles.stepTitle}>Step 2: Add Bank Account</Text>
      <Text style={styles.stepDescription}>
        Add your bank account details for withdrawals
      </Text>

      <View style={styles.inputContainer}>
        <Text style={styles.label}>Account Holder Name *</Text>
        <TextInput
          style={styles.input}
          value={formData.accountName}
          onChangeText={(text) =>
            setFormData((prev) => ({ ...prev, accountName: text }))
          }
          placeholder="Enter account holder name"
        />
      </View>

      <View style={styles.inputContainer}>
        <Text style={styles.label}>Account Number *</Text>
        <TextInput
          style={styles.input}
          value={formData.accountNumber}
          onChangeText={(text) =>
            setFormData((prev) => ({ ...prev, accountNumber: text }))
          }
          placeholder="Enter account number"
          keyboardType="numeric"
        />
      </View>

      <View style={styles.inputContainer}>
        <Text style={styles.label}>IFSC Code *</Text>
        <TextInput
          style={styles.input}
          value={formData.ifsc}
          onChangeText={(text) =>
            setFormData((prev) => ({ ...prev, ifsc: text }))
          }
          placeholder="Enter IFSC code"
          autoCapitalize="characters"
        />
      </View>

      <TouchableOpacity
        style={[styles.button, loading && styles.buttonDisabled]}
        onPress={handleCreateFundAccount}
        disabled={loading}
      >
        <Text style={styles.buttonText}>
          {loading ? "Adding..." : "Add Bank Account"}
        </Text>
      </TouchableOpacity>
    </View>
  );

  const renderWithdrawalForm = () => (
    <View style={styles.stepContainer}>
      <Text style={styles.stepTitle}>Withdraw Money</Text>
      <Text style={styles.stepDescription}>
        Enter the amount you want to withdraw
      </Text>

      <View style={styles.inputContainer}>
        <Text style={styles.label}>Amount (₹) *</Text>
        <TextInput
          style={styles.input}
          value={formData.amount}
          onChangeText={(text) =>
            setFormData((prev) => ({ ...prev, amount: text }))
          }
          placeholder="Enter amount"
          keyboardType="numeric"
        />
      </View>

      <TouchableOpacity
        style={[styles.button, loading && styles.buttonDisabled]}
        onPress={handleWithdraw}
        disabled={loading}
      >
        <Text style={styles.buttonText}>
          {loading ? "Processing..." : "Withdraw Money"}
        </Text>
      </TouchableOpacity>
    </View>
  );

  const renderCurrentStep = () => {
    switch (currentStep) {
      case 0:
        return renderContactForm();
      case 1:
        return renderBankAccountForm();
      case 2:
        return renderWithdrawalForm();
      default:
        return renderContactForm();
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        style={styles.keyboardContainer}
      >
        <ScrollView style={styles.scrollContainer}>
          <View style={styles.header}>
            <TouchableOpacity
              style={styles.backButton}
              onPress={() => router.back()}
            >
              {/* <Text style={styles.backButtonText}></Text> */}
              <Ionicons name="arrow-back" size={24} color="#00" />
            </TouchableOpacity>
            <Text style={styles.title}>Withdrawal Setup</Text>
          </View>

          <View style={styles.progressContainer}>
            <View style={styles.progressBar}>
              <View
                style={[
                  styles.progressFill,
                  { width: `${((currentStep + 1) / 3) * 100}%` },
                ]}
              />
            </View>
            <Text style={styles.progressText}>Step {currentStep + 1} of 3</Text>
          </View>

          {renderCurrentStep()}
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
  keyboardContainer: {
    flex: 1,
  },
  scrollContainer: {
    flex: 1,
    padding: 20,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 30,
  },
  backButton: {
    padding: 10,
    marginRight: 10,
  },
  backButtonText: {
    fontSize: 16,
    color: "#007AFF",
  },
  title: {
    fontSize: 24,
    fontWeight: "bold",
    color: "#333",
  },
  progressContainer: {
    marginBottom: 30,
  },
  progressBar: {
    height: 4,
    backgroundColor: "#E5E5E5",
    borderRadius: 2,
    marginBottom: 10,
  },
  progressFill: {
    height: "100%",
    backgroundColor: "#007AFF",
    borderRadius: 2,
  },
  progressText: {
    fontSize: 14,
    color: "#666",
    textAlign: "center",
  },
  stepContainer: {
    flex: 1,
  },
  stepTitle: {
    fontSize: 20,
    fontWeight: "bold",
    color: "#333",
    marginBottom: 10,
  },
  stepDescription: {
    fontSize: 16,
    color: "#666",
    marginBottom: 30,
  },
  inputContainer: {
    marginBottom: 20,
  },
  label: {
    fontSize: 16,
    fontWeight: "600",
    color: "#333",
    marginBottom: 8,
  },
  input: {
    borderWidth: 1,
    borderColor: "#DDD",
    borderRadius: 8,
    padding: 15,
    fontSize: 16,
    backgroundColor: "#F9F9F9",
    color: "#000",
  },
  button: {
    backgroundColor: "#007AFF",
    borderRadius: 8,
    padding: 18,
    alignItems: "center",
    marginTop: 20,
  },
  buttonDisabled: {
    backgroundColor: "#CCC",
  },
  buttonText: {
    color: "#fff",
    fontSize: 18,
    fontWeight: "bold",
  },
});

export default WithdrawalScreen;
