import { Tabs } from "expo-router";
import { Feather, Entypo, Ionicons, MaterialIcons, Octicons, FontAwesome, SimpleLineIcons } from "@expo/vector-icons";
import { Platform, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from 'react-native-safe-area-context';

export default function TabLayout() {
  const insets = useSafeAreaInsets();

  // console.log("insetsBottom: ", insets.bottom);

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: "#015FFF",
        tabBarInactiveTintColor: "#000",
        tabBarShowLabel: false,
        tabBarStyle: {
          height: 75 + insets.bottom, // Add safe area bottom inset
          paddingBottom: Math.max(insets.bottom, Platform.OS === 'ios' ? 25 : 5),
          paddingTop: Platform.OS === 'ios' ? 15 : 10,
          backgroundColor: "#FFFFFF",
          borderTopWidth: 0,
          position: 'absolute', // Ensure it stays above other elements
          bottom: 0,
          left: 0,
          right: 0,
        },
        tabBarIconStyle: {
          marginVertical: 'auto'
        },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          tabBarIcon: ({ color, size }) => (
            <Octicons name="home" size={size} color={color} />
          ),
        }}
      />
      <Tabs.Screen
        name="earning"
        options={{
          tabBarIcon: ({ color, size }) => (
            <SimpleLineIcons name="wallet" size={size} color={color} />
          ),
        }}
      />
      <Tabs.Screen
        name="profile"
        options={{
          tabBarIcon: ({ color, size }) => (
            <FontAwesome name="user-o" size={size} color={color} />
          ),
        }}
      />
    </Tabs>
  );
}