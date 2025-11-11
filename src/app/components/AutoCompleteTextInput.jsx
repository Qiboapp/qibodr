import { StatusBar } from "expo-status-bar";
import { useState, useEffect } from "react";
import { ImageBackground, StyleSheet, Text, View } from "react-native";
import GooglePlacesTextInput from "react-native-google-places-textinput";

const API_KEY = "AIzaSyDJ1y3MG3W7IB0MsYaMBcFIRzwNRlNGtxw";

export default function AutoCompleteTextInput({ updateAddress, value }) {
  const [addressText, setAddressText] = useState(value || "");

  // Update the internal state when the parent value changes
  useEffect(() => {
    setAddressText(value || "");
  }, [value]);

  const handlePlaceSelect = (place) => {
    console.log("Selected place:", JSON.stringify(place.details, null, 2));

    // Update the street address
    const streetAddress = place?.details?.formattedAddress || "";
    setAddressText(streetAddress);
    updateAddress("street", streetAddress);

    // Update coordinates
    updateAddress("coordinates", {
      latitude: place?.details?.location?.latitude,
      longitude: place?.details?.location?.longitude,
    });

    // Try to extract additional address components if available
    if (place.details && place.details.address_components) {
      const addressComponents = place.details.address_components;

      // Extract city, state, pincode, and country from address components
      let city = "";
      let state = "";
      let pincode = "";
      let country = "";

      addressComponents.forEach((component) => {
        const types = component.types;

        if (types.includes("locality") || types.includes("sublocality")) {
          city = component.long_name;
        } else if (types.includes("administrative_area_level_1")) {
          state = component.long_name;
        } else if (types.includes("postal_code")) {
          pincode = component.long_name;
        } else if (types.includes("country")) {
          country = component.long_name;
        }
      });

      // Update the address fields with extracted data
      if (city) updateAddress("city", city);
      if (state) updateAddress("state", state);
      if (pincode) updateAddress("pincode", pincode);
      if (country) updateAddress("country", country);
    }
  };

  // Handle manual text input changes
  const handleTextChange = (text) => {
    setAddressText(text);
    // Optionally update the street address as user types
    // updateAddress('street', text);
  };

  return (
    <View style={{ flex: 1 }}>
      <GooglePlacesTextInput
        apiKey={API_KEY}
        placeHolderText="Search for a place or enter address manually"
        fetchDetails={true}
        detailsFields={[
          "formattedAddress",
          "location",
          "viewport",
          "address_components",
        ]}
        onPlaceSelect={handlePlaceSelect}
        style={customStyles}
        value={addressText} // Pass the current value
        onChangeText={handleTextChange} // Handle manual text changes
      />
    </View>
  );
}

const customStyles = {
  container: {
    width: "100%",
    marginHorizontal: 0,
    marginBottom: 20,
  },
  input: {
    height: 45,
    borderColor: "#ccc",
    borderRadius: 4,
    paddingHorizontal: 10,
    color: "#000",
  },
  suggestionsContainer: {
    maxHeight: 250,
  },
  suggestionItem: {
    padding: 15,
  },
  suggestionText: {
    main: {
      fontSize: 16,
      color: "#333",
    },
    secondary: {
      fontSize: 14,
      color: "#666",
    },
  },
  loadingIndicator: {
    color: "#999",
  },
  placeholder: {
    color: "#ccc",
  },
};
