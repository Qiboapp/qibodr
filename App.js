import React, { useRef, useEffect } from "react";
import {
  View,
  Image,
  StyleSheet,
  Dimensions,
  Text,
  ScrollView,
  StatusBar,
  Animated,
  TouchableOpacity,
} from "react-native";
import { FontAwesome6, Ionicons } from "@expo/vector-icons";
import { SafeAreaView } from "react-native-safe-area-context";

const { width, height } = Dimensions.get("window");

const facts = [
  {
    icon: "brain",
    text: "The human brain has about 86 billion neurons.",
    category: "Science",
    iconFamily: "FontAwesome6",
  },
  {
    icon: "leaf-outline",
    text: "Bananas are berries, but strawberries are not.",
    category: "Nature",
    iconFamily: "Ionicons",
  },
  {
    icon: "musical-notes-outline",
    text: "Your heartbeat changes and mimics the music you listen to.",
    category: "Health",
    iconFamily: "Ionicons",
  },
  {
    icon: "water-outline",
    text: "Otters hold hands while they sleep so they don't drift apart.",
    category: "Animals",
    iconFamily: "Ionicons",
  },
  {
    icon: "time-outline",
    text: "Honey never spoils — archaeologists have found edible honey in ancient tombs.",
    category: "History",
    iconFamily: "Ionicons",
  },
];

const App = () => {
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(50)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 1000,
        useNativeDriver: true,
      }),
      Animated.timing(slideAnim, {
        toValue: 0,
        duration: 800,
        useNativeDriver: true,
      }),
    ]).start();
  }, []);

  const getCategoryColor = (category) => {
    const colors = {
      Science: "rgba(99, 102, 241, 0.8)", // Purple-blue
      Nature: "rgba(34, 197, 94, 0.8)", // Green
      Health: "rgba(239, 68, 68, 0.8)", // Red
      Animals: "rgba(245, 158, 11, 0.8)", // Orange
      History: "rgba(168, 85, 247, 0.8)", // Purple
    };
    return colors[category] || "rgba(156, 163, 175, 0.8)";
  };

  const FactCard = ({ fact, index }) => {
    const cardFadeAnim = useRef(new Animated.Value(0)).current;
    const cardSlideAnim = useRef(new Animated.Value(30)).current;

    useEffect(() => {
      const timer = setTimeout(() => {
        Animated.parallel([
          Animated.timing(cardFadeAnim, {
            toValue: 1,
            duration: 600,
            useNativeDriver: true,
          }),
          Animated.timing(cardSlideAnim, {
            toValue: 0,
            duration: 600,
            useNativeDriver: true,
          }),
        ]).start();
      }, index * 200);

      return () => clearTimeout(timer);
    }, []);

    return (
      <Animated.View
        style={[
          styles.factCard,
          {
            opacity: cardFadeAnim,
            transform: [{ translateY: cardSlideAnim }],
          },
        ]}
      >
        <View style={styles.factHeader}>
          <View
            style={[
              styles.iconContainer,
              { backgroundColor: getCategoryColor(fact.category) },
            ]}
          >
            {fact.iconFamily === "FontAwesome6" ? (
              <FontAwesome6 name={fact.icon} size={20} color="#fff" />
            ) : (
              <Ionicons name={fact.icon} size={24} color="#fff" />
            )}
          </View>
          <View style={styles.categoryContainer}>
            <Text style={styles.category}>{fact.category}</Text>
          </View>
        </View>
        <Text style={styles.factText}>{fact.text}</Text>
      </Animated.View>
    );
  };

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" translucent />
      {/* <Image source={{
        uri: "https://i.pinimg.com/736x/41/97/9e/41979e34253173d29615a3f4bbb42b37.jpg"
      }} style={styles.backgroundImage} resizeMode="cover" /> */}

      {/* Multi-layer Gradient Overlay */}
      <View style={styles.gradientOverlay1} />
      <View style={styles.gradientOverlay2} />
      <View style={styles.gradientOverlay3} />

      <SafeAreaView style={styles.safeArea}>
        {/* Header */}
        <Animated.View
          style={[
            styles.header,
            {
              opacity: fadeAnim,
              transform: [{ translateY: slideAnim }],
            },
          ]}
        >
          <View style={styles.headerContent}>
            <View>
              <Text style={styles.greeting}>Discover</Text>
              <Text style={styles.title}>Amazing Facts</Text>
            </View>
            {/* <TouchableOpacity style={styles.profileButton}>
              <Ionicons name="person-outline" size={24} color="#fff" />
            </TouchableOpacity> */}
          </View>
          <Text style={styles.subtitle}>
            Expand your knowledge with fascinating insights
          </Text>
        </Animated.View>

        {/* Facts List */}
        <ScrollView
          style={styles.scrollView}
          contentContainerStyle={styles.factsList}
          showsVerticalScrollIndicator={false}
        >
          {facts.map((fact, index) => (
            <FactCard key={index} fact={fact} index={index} />
          ))}
        </ScrollView>
      </SafeAreaView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#000",
  },
  backgroundImage: {
    ...StyleSheet.absoluteFillObject,
    width: undefined,
    height: undefined,
  },
  gradientOverlay1: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(0,0,0,0.3)",
  },
  gradientOverlay2: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(0,0,0,0.4)",
    top: height * 0.3,
  },
  gradientOverlay3: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(0,0,0,0.5)",
    top: height * 0.6,
  },
  safeArea: {
    flex: 1,
  },
  header: {
    paddingHorizontal: 20,
    paddingTop: 20,
    paddingBottom: 30,
  },
  headerContent: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    marginBottom: 10,
  },
  greeting: {
    fontSize: 16,
    color: "rgba(255,255,255,0.8)",
    fontWeight: "400",
  },
  title: {
    fontSize: 32,
    fontWeight: "700",
    color: "#fff",
    letterSpacing: -0.5,
  },
  profileButton: {
    width: 46,
    height: 46,
    borderRadius: 23,
    backgroundColor: "rgba(255,255,255,0.15)",
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#000",
    shadowOffset: {
      width: 0,
      height: 4,
    },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
  },
  subtitle: {
    fontSize: 16,
    color: "rgba(255,255,255,0.7)",
    marginTop: 8,
    lineHeight: 22,
  },
  scrollView: {
    flex: 1,
  },
  factsList: {
    paddingHorizontal: 20,
    paddingBottom: 40,
  },
  factCard: {
    backgroundColor: "rgba(255,255,255,0.12)",
    borderRadius: 24,
    padding: 24,
    marginBottom: 20,
    borderWidth: 1.5,
    borderColor: "rgba(255,255,255,0.15)",
    shadowColor: "#000",
    shadowOffset: {
      width: 0,
      height: 8,
    },
    shadowOpacity: 0.25,
    shadowRadius: 16,
    elevation: 10,
  },
  factHeader: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 16,
  },
  iconContainer: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: "center",
    justifyContent: "center",
    marginRight: 16,
    shadowColor: "#000",
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.3,
    shadowRadius: 4,
    elevation: 5,
  },
  categoryContainer: {
    backgroundColor: "rgba(255,255,255,0.1)",
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.2)",
  },
  category: {
    fontSize: 11,
    color: "#fff",
    fontWeight: "700",
    textTransform: "uppercase",
    letterSpacing: 1.2,
  },
  factText: {
    fontSize: 17,
    color: "#fff",
    lineHeight: 26,
    fontWeight: "400",
    letterSpacing: 0.3,
  },
});

export default App;
