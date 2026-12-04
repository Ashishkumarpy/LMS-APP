import Loader from "@/components/loader/loader";
import useUser from "@/hooks/auth/useUser";
import {
  AntDesign,
  Feather,
  FontAwesome,
  Ionicons,
  MaterialCommunityIcons,
} from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { View, Text, ScrollView, Image, TouchableOpacity } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import {
  useFonts,
  Raleway_600SemiBold,
  Raleway_700Bold,
} from "@expo-google-fonts/raleway";
import {
  Nunito_400Regular,
  Nunito_600SemiBold,
  Nunito_700Bold,
} from "@expo-google-fonts/nunito";
import { useState } from "react";
import * as ImagePicker from "expo-image-picker";
import AsyncStorage from "@react-native-async-storage/async-storage";
import axios from "axios";
import { SERVER_URI } from "@/utils/uri";
import { router } from "expo-router";

export default function ProfileScreen() {
  const { user, loading, setRefetch, refetch } = useUser();
  const [image, setImage] = useState<string | null>(null);
  const [loader, setLoader] = useState(false);

  let [fontsLoaded, fontError] = useFonts({
    Raleway_600SemiBold,
    Raleway_700Bold,
    Nunito_400Regular,
    Nunito_600SemiBold,
    Nunito_700Bold,
  });

  if (!fontsLoaded && !fontError) {
    return null;
  }

  const logoutHandler = async () => {
    await AsyncStorage.removeItem("access_token");
    await AsyncStorage.removeItem("refresh_token");
    router.replace("/(routes)/login");
  };

  const pickImage = async () => {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ["images"],
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.8,
      base64: true,
    });

    if (!result.canceled && result.assets[0]?.base64) {
      setLoader(true);
      const base64Image = `data:image/jpeg;base64,${result.assets[0].base64}`;
      setImage(base64Image);

      const accessToken = await AsyncStorage.getItem("access_token");
      const refreshToken = await AsyncStorage.getItem("refresh_token");

      try {
        const response = await axios.put(
          `${SERVER_URI}/update-user-avatar`,
          { avatar: base64Image },
          {
            headers: {
              "access-token": accessToken,
              "refresh-token": refreshToken,
            },
          }
        );
        if (response.data) {
          setRefetch(!refetch);
        }
      } catch (error) {
        console.log(error);
      } finally {
        setLoader(false);
      }
    }
  };

  if (loader || loading) {
    return <Loader />;
  }

  const enrolledCount = user?.courses?.length ?? 0;

  return (
    <LinearGradient colors={["#F8FAFC", "#EFF6FF"]} style={{ flex: 1 }}>
      <SafeAreaView style={{ flex: 1 }} edges={["top"]}>
        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{ padding: 16, paddingBottom: 32 }}
        >
          <Text
            style={{
              fontSize: 22,
              color: "#0F172A",
              fontFamily: "Raleway_700Bold",
              marginBottom: 16,
            }}
          >
            Account
          </Text>

          {/* Profile Hero Card */}
          <View
            style={{
              backgroundColor: "#FFFFFF",
              borderRadius: 16,
              padding: 20,
              alignItems: "center",
              borderWidth: 1,
              borderColor: "#E2E8F0",
              shadowColor: "#0F172A",
              shadowOffset: { width: 0, height: 2 },
              shadowOpacity: 0.05,
              shadowRadius: 8,
              elevation: 2,
            }}
          >
            <View style={{ position: "relative" }}>
              <Image
                source={{
                  uri:
                    image ||
                    user?.avatar?.url ||
                    "https://res.cloudinary.com/dshp9jnuy/image/upload/v1665822253/avatars/nrxsg8sd9iy10bbsoenn.png",
                }}
                style={{
                  width: 88,
                  height: 88,
                  borderRadius: 44,
                  borderWidth: 3,
                  borderColor: "#EFF6FF",
                }}
              />
              <TouchableOpacity
                style={{
                  position: "absolute",
                  bottom: 0,
                  right: 0,
                  width: 30,
                  height: 30,
                  backgroundColor: "#2467EC",
                  borderRadius: 15,
                  alignItems: "center",
                  justifyContent: "center",
                  borderWidth: 2,
                  borderColor: "#FFFFFF",
                }}
                onPress={pickImage}
              >
                <Ionicons name="camera-outline" size={16} color="#FFFFFF" />
              </TouchableOpacity>
            </View>

            <Text
              style={{
                fontSize: 20,
                color: "#0F172A",
                fontFamily: "Raleway_700Bold",
                marginTop: 12,
              }}
            >
              {user?.name || "Learner"}
            </Text>
            {user?.email ? (
              <Text
                style={{
                  fontSize: 13,
                  color: "#64748B",
                  fontFamily: "Nunito_400Regular",
                  marginTop: 2,
                }}
              >
                {user.email}
              </Text>
            ) : null}

            <View
              style={{
                marginTop: 10,
                backgroundColor: "#EFF6FF",
                paddingHorizontal: 12,
                paddingVertical: 4,
                borderRadius: 20,
              }}
            >
              <Text
                style={{
                  color: "#2467EC",
                  fontSize: 11,
                  fontFamily: "Nunito_700Bold",
                  textTransform: "uppercase",
                }}
              >
                {(user as any)?.role || "student"}
              </Text>
            </View>

            {/* Stats Row */}
            <View
              style={{
                flexDirection: "row",
                width: "100%",
                marginTop: 18,
                paddingTop: 16,
                borderTopWidth: 1,
                borderTopColor: "#F1F5F9",
              }}
            >
              <View style={{ flex: 1, alignItems: "center" }}>
                <Text
                  style={{
                    fontSize: 18,
                    color: "#0F172A",
                    fontFamily: "Nunito_700Bold",
                  }}
                >
                  {enrolledCount}
                </Text>
                <Text
                  style={{
                    fontSize: 12,
                    color: "#64748B",
                    fontFamily: "Nunito_400Regular",
                  }}
                >
                  Enrolled
                </Text>
              </View>
              <View style={{ width: 1, backgroundColor: "#F1F5F9" }} />
              <View style={{ flex: 1, alignItems: "center" }}>
                <Text
                  style={{
                    fontSize: 18,
                    color: "#059669",
                    fontFamily: "Nunito_700Bold",
                  }}
                >
                  {(user as any)?.isVerified ? "Verified" : "Active"}
                </Text>
                <Text
                  style={{
                    fontSize: 12,
                    color: "#64748B",
                    fontFamily: "Nunito_400Regular",
                  }}
                >
                  Status
                </Text>
              </View>
            </View>
          </View>

          {/* Menu Section */}
          <Text
            style={{
              fontSize: 13,
              color: "#64748B",
              fontFamily: "Nunito_700Bold",
              textTransform: "uppercase",
              marginTop: 22,
              marginBottom: 10,
              marginLeft: 4,
            }}
          >
            Account & Learning
          </Text>

          <View
            style={{
              backgroundColor: "#FFFFFF",
              borderRadius: 14,
              borderWidth: 1,
              borderColor: "#E2E8F0",
              overflow: "hidden",
            }}
          >
            <TouchableOpacity
              onPress={() => router.push("/(routes)/profile-details")}
              style={{
                flexDirection: "row",
                alignItems: "center",
                justifyContent: "space-between",
                padding: 16,
                borderBottomWidth: 1,
                borderBottomColor: "#F1F5F9",
              }}
            >
              <View style={{ flexDirection: "row", alignItems: "center", gap: 14 }}>
                <View
                  style={{
                    width: 42,
                    height: 42,
                    borderRadius: 10,
                    backgroundColor: "#EFF6FF",
                    alignItems: "center",
                    justifyContent: "center",
                  }}
                >
                  <FontAwesome name="user-o" size={18} color="#2467EC" />
                </View>
                <View>
                  <Text
                    style={{
                      fontSize: 15,
                      color: "#0F172A",
                      fontFamily: "Nunito_700Bold",
                    }}
                  >
                    Detail Profile
                  </Text>
                  <Text
                    style={{
                      fontSize: 12,
                      color: "#64748B",
                      fontFamily: "Nunito_400Regular",
                    }}
                  >
                    Account information & settings
                  </Text>
                </View>
              </View>
              <AntDesign name="right" size={16} color="#94A3B8" />
            </TouchableOpacity>

            <TouchableOpacity
              onPress={() => router.push("/(routes)/enrolled-courses")}
              style={{
                flexDirection: "row",
                alignItems: "center",
                justifyContent: "space-between",
                padding: 16,
                borderBottomWidth: 1,
                borderBottomColor: "#F1F5F9",
              }}
            >
              <View style={{ flexDirection: "row", alignItems: "center", gap: 14 }}>
                <View
                  style={{
                    width: 42,
                    height: 42,
                    borderRadius: 10,
                    backgroundColor: "#ECFDF5",
                    alignItems: "center",
                    justifyContent: "center",
                  }}
                >
                  <MaterialCommunityIcons
                    name="book-account-outline"
                    size={20}
                    color="#059669"
                  />
                </View>
                <View>
                  <Text
                    style={{
                      fontSize: 15,
                      color: "#0F172A",
                      fontFamily: "Nunito_700Bold",
                    }}
                  >
                    Enrolled Courses
                  </Text>
                  <Text
                    style={{
                      fontSize: 12,
                      color: "#64748B",
                      fontFamily: "Nunito_400Regular",
                    }}
                  >
                    Continue your active courses
                  </Text>
                </View>
              </View>
              <AntDesign name="right" size={16} color="#94A3B8" />
            </TouchableOpacity>

            <TouchableOpacity
              onPress={() => router.push("/(routes)/cart")}
              style={{
                flexDirection: "row",
                alignItems: "center",
                justifyContent: "space-between",
                padding: 16,
              }}
            >
              <View style={{ flexDirection: "row", alignItems: "center", gap: 14 }}>
                <View
                  style={{
                    width: 42,
                    height: 42,
                    borderRadius: 10,
                    backgroundColor: "#FEF3C7",
                    alignItems: "center",
                    justifyContent: "center",
                  }}
                >
                  <Feather name="shopping-bag" size={18} color="#D97706" />
                </View>
                <View>
                  <Text
                    style={{
                      fontSize: 15,
                      color: "#0F172A",
                      fontFamily: "Nunito_700Bold",
                    }}
                  >
                    Shopping Cart
                  </Text>
                  <Text
                    style={{
                      fontSize: 12,
                      color: "#64748B",
                      fontFamily: "Nunito_400Regular",
                    }}
                  >
                    Review saved courses & checkout
                  </Text>
                </View>
              </View>
              <AntDesign name="right" size={16} color="#94A3B8" />
            </TouchableOpacity>
          </View>

          {/* Logout Card */}
          <TouchableOpacity
            onPress={logoutHandler}
            style={{
              marginTop: 16,
              backgroundColor: "#FFFFFF",
              borderRadius: 14,
              borderWidth: 1,
              borderColor: "#FECACA",
              padding: 16,
              flexDirection: "row",
              alignItems: "center",
              justifyContent: "space-between",
            }}
          >
            <View style={{ flexDirection: "row", alignItems: "center", gap: 14 }}>
              <View
                style={{
                  width: 42,
                  height: 42,
                  borderRadius: 10,
                  backgroundColor: "#FEF2F2",
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                <Ionicons name="log-out-outline" size={20} color="#DC2626" />
              </View>
              <Text
                style={{
                  fontSize: 15,
                  color: "#DC2626",
                  fontFamily: "Nunito_700Bold",
                }}
              >
                Log Out
              </Text>
            </View>
            <AntDesign name="right" size={16} color="#FCA5A5" />
          </TouchableOpacity>
        </ScrollView>
      </SafeAreaView>
    </LinearGradient>
  );
}
