import { Tabs } from "expo-router";
import { Feather, Entypo, Ionicons, MaterialIcons, Octicons, FontAwesome, SimpleLineIcons } from "@expo/vector-icons";
import { Platform, StyleSheet, View } from "react-native";


export default function TabLayout() {
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: "#015FFF",
        tabBarInactiveTintColor: "#000",
        tabBarShowLabel: false,
        tabBarStyle: {
          height:  75,
        //   paddingBottom: Platform.OS === 'ios' ? 25 : 5,
          paddingTop: Platform.OS === 'ios' ? 15 : 15,
          backgroundColor: "#FFFFFF",
          borderTopWidth: 0,
        //   elevation: 0,
        //   borderRadius: 50,
        },
        tabBarIconStyle: {
            marginVertical: 'auto'
        //   marginTop: Platform.OS === 'ios' ? 0 : 0,
        },
        // Alternative: Use custom tab bar item style
        // tabBarItemStyle: {
        //   justifyContent: 'center',
        //   alignItems: 'center',
        // },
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