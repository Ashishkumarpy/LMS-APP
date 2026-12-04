import { SERVER_URI } from "@/utils/uri";
import axios from "axios";
import { useEffect, useMemo, useState } from "react";
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  FlatList,
  RefreshControl,
  TextInput,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import {
  useFonts,
  Raleway_700Bold,
  Raleway_600SemiBold,
} from "@expo-google-fonts/raleway";
import {
  Nunito_400Regular,
  Nunito_700Bold,
  Nunito_500Medium,
  Nunito_600SemiBold,
} from "@expo-google-fonts/nunito";
import Loader from "@/components/loader/loader";
import { LinearGradient } from "expo-linear-gradient";
import CourseCard from "@/components/cards/course.card";
import { AntDesign, Ionicons } from "@expo/vector-icons";

export default function CoursesScreen() {
  const [originalCourses, setOriginalCourses] = useState<CoursesType[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [categories, setCategories] = useState<any[]>([]);
  const [activeCategory, setActiveCategory] = useState("All");
  const [searchQuery, setSearchQuery] = useState("");

  const fetchCatalog = async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    try {
      const [layoutRes, coursesRes] = await Promise.all([
        axios.get(`${SERVER_URI}/get-layout/Categories`),
        axios.get(`${SERVER_URI}/get-courses`),
      ]);
      setCategories(layoutRes.data?.layout?.categories ?? []);
      setOriginalCourses(coursesRes.data?.courses ?? []);
    } catch (error) {
      console.log(error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchCatalog();
  }, []);

  const filteredCourses = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return originalCourses.filter((course: CoursesType) => {
      const matchesCategory =
        activeCategory === "All" || course.categories === activeCategory;
      const matchesQuery =
        !q ||
        course.name?.toLowerCase().includes(q) ||
        course.categories?.toLowerCase().includes(q) ||
        course.tags?.toLowerCase().includes(q);
      return matchesCategory && matchesQuery;
    });
  }, [originalCourses, activeCategory, searchQuery]);

  let [fontsLoaded, fontError] = useFonts({
    Raleway_700Bold,
    Nunito_400Regular,
    Nunito_700Bold,
    Nunito_500Medium,
    Nunito_600SemiBold,
    Raleway_600SemiBold,
  });

  if (!fontsLoaded && !fontError) {
    return null;
  }

  if (loading) {
    return <Loader />;
  }

  return (
    <LinearGradient colors={["#F8FAFC", "#EFF6FF"]} style={{ flex: 1 }}>
      <SafeAreaView style={{ flex: 1 }} edges={["top"]}>
        <View
          style={{
            paddingHorizontal: 16,
            paddingTop: 10,
            paddingBottom: 10,
          }}
        >
          <Text
            style={{
              fontSize: 22,
              color: "#0F172A",
              fontFamily: "Raleway_700Bold",
            }}
          >
            Explore Courses
          </Text>
          <Text
            style={{
              fontSize: 13,
              color: "#64748B",
              fontFamily: "Nunito_500Medium",
              marginTop: 2,
            }}
          >
            {filteredCourses.length}{" "}
            {filteredCourses.length === 1 ? "course" : "courses"} available
          </Text>
        </View>

        {/* Search Bar */}
        <View
          style={{
            marginHorizontal: 16,
            marginBottom: 8,
            flexDirection: "row",
            alignItems: "center",
            backgroundColor: "#FFFFFF",
            borderRadius: 12,
            paddingHorizontal: 12,
            borderWidth: 1,
            borderColor: "#E2E8F0",
            shadowColor: "#0F172A",
            shadowOffset: { width: 0, height: 1 },
            shadowOpacity: 0.04,
            shadowRadius: 4,
            elevation: 1,
          }}
        >
          <Ionicons name="search-outline" size={18} color="#64748B" />
          <TextInput
            style={{
              flex: 1,
              height: 44,
              fontSize: 14,
              color: "#0F172A",
              paddingHorizontal: 8,
              fontFamily: "Nunito_600SemiBold",
            }}
            placeholder="Search courses, topics, skills..."
            placeholderTextColor="#94A3B8"
            value={searchQuery}
            onChangeText={setSearchQuery}
          />
          {searchQuery.length > 0 && (
            <TouchableOpacity
              onPress={() => setSearchQuery("")}
              style={{ padding: 6 }}
            >
              <AntDesign name="close-circle" size={16} color="#94A3B8" />
            </TouchableOpacity>
          )}
        </View>

        {/* Category Filter Pills */}
        <View style={{ paddingVertical: 8 }}>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={{ paddingHorizontal: 16, gap: 8 }}
          >
            <TouchableOpacity
              style={{
                paddingVertical: 8,
                paddingHorizontal: 18,
                backgroundColor:
                  activeCategory === "All" ? "#2467EC" : "#FFFFFF",
                borderRadius: 20,
                borderWidth: 1,
                borderColor: activeCategory === "All" ? "#2467EC" : "#CBD5E1",
              }}
              onPress={() => setActiveCategory("All")}
            >
              <Text
                style={{
                  color: activeCategory === "All" ? "#FFFFFF" : "#334155",
                  fontSize: 13,
                  fontFamily: "Nunito_700Bold",
                }}
              >
                All
              </Text>
            </TouchableOpacity>
            {categories?.map((i: any, index: number) => {
              const isSelected = activeCategory === i?.title;
              return (
                <TouchableOpacity
                  key={i?._id || index}
                  style={{
                    paddingVertical: 8,
                    paddingHorizontal: 18,
                    backgroundColor: isSelected ? "#2467EC" : "#FFFFFF",
                    borderRadius: 20,
                    borderWidth: 1,
                    borderColor: isSelected ? "#2467EC" : "#CBD5E1",
                  }}
                  onPress={() => setActiveCategory(i?.title)}
                >
                  <Text
                    style={{
                      color: isSelected ? "#FFFFFF" : "#334155",
                      fontSize: 13,
                      fontFamily: "Nunito_700Bold",
                    }}
                  >
                    {i?.title}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>
        </View>

        <FlatList
          data={filteredCourses}
          keyExtractor={(item, idx) => item._id || String(idx)}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 24 }}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => fetchCatalog(true)}
              tintColor="#2467EC"
            />
          }
          renderItem={({ item }) => <CourseCard item={item} />}
          ListEmptyComponent={
            <View style={{ alignItems: "center", paddingVertical: 60 }}>
              <Ionicons name="book-outline" size={38} color="#94A3B8" />
              <Text
                style={{
                  textAlign: "center",
                  marginTop: 12,
                  fontSize: 16,
                  color: "#0F172A",
                  fontFamily: "Nunito_700Bold",
                }}
              >
                No matching courses
              </Text>
              <Text
                style={{
                  textAlign: "center",
                  marginTop: 4,
                  fontSize: 13,
                  color: "#64748B",
                  fontFamily: "Nunito_400Regular",
                }}
              >
                Try clearing your search or switching to All.
              </Text>
            </View>
          }
        />
      </SafeAreaView>
    </LinearGradient>
  );
}
