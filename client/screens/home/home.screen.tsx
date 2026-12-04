import { ScrollView, View, Text, TouchableOpacity } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { LinearGradient } from "expo-linear-gradient";
import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import Header from "@/components/header/header";
import SearchInput from "@/components/common/search.input";
import HomeBannerSlider from "@/components/home/home.banner.slider";
import AllCourses from "@/components/courses/all.courses";
import useUser from "@/hooks/auth/useUser";

export default function HomeScreen() {
  const { user } = useUser();
  const enrolledCount = user?.courses?.length ?? 0;

  return (
    <LinearGradient colors={["#F8FAFC", "#EFF6FF"]} style={{ flex: 1 }}>
      <SafeAreaView style={{ flex: 1 }} edges={["top"]}>
        <Header />
        <SearchInput homeScreen={true} />
        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{ paddingBottom: 20 }}
        >
          <HomeBannerSlider />

          {enrolledCount > 0 && (
            <TouchableOpacity
              activeOpacity={0.85}
              onPress={() => router.push("/(routes)/enrolled-courses")}
              style={{
                marginHorizontal: 16,
                marginTop: 14,
                backgroundColor: "#0F172A",
                borderRadius: 14,
                padding: 14,
                flexDirection: "row",
                alignItems: "center",
                justifyContent: "space-between",
              }}
            >
              <View style={{ flexDirection: "row", alignItems: "center", gap: 12, flex: 1 }}>
                <View
                  style={{
                    width: 40,
                    height: 40,
                    borderRadius: 10,
                    backgroundColor: "rgba(36, 103, 236, 0.25)",
                    alignItems: "center",
                    justifyContent: "center",
                  }}
                >
                  <Ionicons name="play" size={18} color="#60A5FA" />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={{ color: "#FFFFFF", fontSize: 15, fontWeight: "700" }}>
                    My Learning
                  </Text>
                  <Text style={{ color: "#94A3B8", fontSize: 12, marginTop: 2 }}>
                    {enrolledCount} enrolled{" "}
                    {enrolledCount === 1 ? "course" : "courses"} ready to resume
                  </Text>
                </View>
              </View>
              <Ionicons name="chevron-forward" size={18} color="#94A3B8" />
            </TouchableOpacity>
          )}

          <AllCourses />
        </ScrollView>
      </SafeAreaView>
    </LinearGradient>
  );
}
