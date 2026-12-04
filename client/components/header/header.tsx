import { View, Text, StyleSheet, TouchableOpacity, Image } from "react-native";
import { Raleway_700Bold } from "@expo-google-fonts/raleway";
import { Nunito_600SemiBold } from "@expo-google-fonts/nunito";
import { useFonts } from "expo-font";
import useUser from "@/hooks/auth/useUser";
import { Feather } from "@expo/vector-icons";
import { router, useFocusEffect } from "expo-router";
import { useCallback, useState } from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";

export default function Header() {
  const [cartItems, setCartItems] = useState<any[]>([]);
  const { user } = useUser();

  useFocusEffect(
    useCallback(() => {
      let active = true;
      const loadCart = async () => {
        try {
          const cart = await AsyncStorage.getItem("cart");
          if (active) {
            setCartItems(cart ? JSON.parse(cart) : []);
          }
        } catch {
          if (active) setCartItems([]);
        }
      };
      loadCart();
      return () => {
        active = false;
      };
    }, [])
  );

  let [fontsLoaded, fontError] = useFonts({
    Raleway_700Bold,
    Nunito_600SemiBold,
  });
  if (!fontsLoaded && !fontError) {
    return null;
  }

  return (
    <View style={styles.container}>
      <View style={styles.headerWrapper}>
        <TouchableOpacity
          onPress={() => router.push("/(tabs)/profile")}
          activeOpacity={0.8}
        >
          <Image
            source={
              user?.avatar?.url
                ? { uri: user.avatar.url }
                : require("@/assets/icons/User.png")
            }
            style={styles.image}
          />
        </TouchableOpacity>
        <View style={{ flexShrink: 1 }}>
          <Text style={[styles.helloText, { fontFamily: "Nunito_600SemiBold" }]}>
            Welcome back,
          </Text>
          <Text
            numberOfLines={1}
            style={[styles.text, { fontFamily: "Raleway_700Bold" }]}
          >
            {user?.name || "Learner"}
          </Text>
        </View>
      </View>

      <TouchableOpacity
        style={styles.bellButton}
        onPress={() => router.push("/(routes)/cart")}
        activeOpacity={0.8}
      >
        <Feather name="shopping-bag" size={20} color="#0F172A" />
        {cartItems.length > 0 && (
          <View style={styles.badge}>
            <Text style={styles.badgeText}>{cartItems.length}</Text>
          </View>
        )}
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginHorizontal: 16,
    marginTop: 8,
    marginBottom: 14,
  },
  headerWrapper: {
    flexDirection: "row",
    alignItems: "center",
    flex: 1,
    marginRight: 12,
  },
  image: {
    width: 46,
    height: 46,
    marginRight: 12,
    borderRadius: 23,
    borderWidth: 2,
    borderColor: "#FFFFFF",
    backgroundColor: "#E2E8F0",
  },
  helloText: {
    color: "#64748B",
    fontSize: 13,
  },
  text: {
    fontSize: 18,
    color: "#0F172A",
  },
  bellButton: {
    borderWidth: 1,
    borderColor: "#E2E8F0",
    backgroundColor: "#FFFFFF",
    width: 44,
    height: 44,
    justifyContent: "center",
    alignItems: "center",
    borderRadius: 12,
    shadowColor: "#0F172A",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  badge: {
    minWidth: 18,
    height: 18,
    paddingHorizontal: 4,
    backgroundColor: "#2467EC",
    position: "absolute",
    borderRadius: 9,
    right: -4,
    top: -4,
    alignItems: "center",
    justifyContent: "center",
  },
  badgeText: {
    color: "#FFFFFF",
    fontSize: 11,
    fontWeight: "700",
  },
});
