import {
  View,
  StyleSheet,
  TouchableOpacity,
  TextInput,
  FlatList,
  Text,
  Image,
  ScrollView,
} from "react-native";
import {
  useFonts,
  Nunito_600SemiBold,
  Nunito_700Bold,
} from "@expo-google-fonts/nunito";
import { AntDesign, Ionicons } from "@expo/vector-icons";
import { useEffect, useMemo, useState } from "react";
import axios from "axios";
import { SERVER_URI } from "@/utils/uri";
import { router } from "expo-router";
import CourseCard from "../cards/course.card";

export default function SearchInput({ homeScreen }: { homeScreen?: boolean }) {
  const [value, setValue] = useState("");
  const [courses, setCourses] = useState<CoursesType[]>([]);
  const [filteredCourses, setFilteredCourses] = useState<CoursesType[]>([]);

  useEffect(() => {
    axios
      .get(`${SERVER_URI}/get-courses`)
      .then((res: any) => {
        const list = res.data?.courses ?? [];
        setCourses(list);
        if (!homeScreen) {
          setFilteredCourses(list);
        }
      })
      .catch((error) => {
        console.log(error);
      });
  }, [homeScreen]);

  useEffect(() => {
    const q = value.trim().toLowerCase();
    if (homeScreen && q === "") {
      setFilteredCourses([]);
    } else if (q) {
      const filtered = courses.filter(
        (course: CoursesType) =>
          course.name?.toLowerCase().includes(q) ||
          course.categories?.toLowerCase().includes(q) ||
          course.tags?.toLowerCase().includes(q)
      );
      setFilteredCourses(filtered);
    } else if (!homeScreen) {
      setFilteredCourses(courses);
    }
  }, [value, courses, homeScreen]);

  const quickTopics = useMemo(() => {
    const set = new Set<string>();
    courses.forEach((c) => {
      if (c.categories) set.add(c.categories);
    });
    return Array.from(set).slice(0, 6);
  }, [courses]);

  let [fontsLoaded, fontError] = useFonts({
    Nunito_600SemiBold,
    Nunito_700Bold,
  });

  if (!fontsLoaded && !fontError) {
    return null;
  }

  const renderCourseItem = ({ item }: { item: CoursesType }) => (
    <TouchableOpacity
      style={styles.quickResultRow}
      onPress={() =>
        router.push({
          pathname: "/(routes)/course-details",
          params: { item: JSON.stringify(item) },
        })
      }
    >
      <Image
        source={{ uri: item?.thumbnail?.url }}
        style={{ width: 52, height: 52, borderRadius: 8, backgroundColor: "#E2E8F0" }}
      />
      <View style={{ flex: 1, marginLeft: 12 }}>
        <Text numberOfLines={1} style={styles.quickResultTitle}>
          {item.name}
        </Text>
        <Text style={styles.quickResultMeta}>
          ${item.price || 0} • {item.level || "All levels"}
        </Text>
      </View>
      <Ionicons name="chevron-forward" size={16} color="#94A3B8" />
    </TouchableOpacity>
  );

  return (
    <View style={!homeScreen ? { flex: 1 } : undefined}>
      <View style={styles.filteringContainer}>
        <View style={styles.searchContainer}>
          <Ionicons name="search-outline" size={18} color="#64748B" />
          <TextInput
            style={[styles.input, { fontFamily: "Nunito_600SemiBold" }]}
            placeholder="Search courses, topics, skills..."
            value={value}
            onChangeText={setValue}
            placeholderTextColor="#94A3B8"
          />
          {value.length > 0 && (
            <TouchableOpacity
              onPress={() => setValue("")}
              style={{ padding: 6 }}
            >
              <AntDesign name="close-circle" size={16} color="#94A3B8" />
            </TouchableOpacity>
          )}
          {homeScreen && (
            <TouchableOpacity
              style={styles.searchIconContainer}
              onPress={() => router.push("/(tabs)/courses")}
            >
              <AntDesign name="arrow-right" size={16} color="#fff" />
            </TouchableOpacity>
          )}
        </View>
      </View>

      {!homeScreen && quickTopics.length > 0 && (
        <View style={{ marginTop: 12 }}>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={{ paddingHorizontal: 16, gap: 8 }}
          >
            {quickTopics.map((topic) => {
              const active = value.toLowerCase() === topic.toLowerCase();
              return (
                <TouchableOpacity
                  key={topic}
                  onPress={() => setValue(active ? "" : topic)}
                  style={[
                    styles.topicChip,
                    active && styles.topicChipActive,
                  ]}
                >
                  <Text
                    style={[
                      styles.topicChipText,
                      active && styles.topicChipTextActive,
                    ]}
                  >
                    {topic}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>
        </View>
      )}

      {!homeScreen && (
        <Text style={styles.resultCount}>
          {filteredCourses.length}{" "}
          {filteredCourses.length === 1 ? "course" : "courses"} found
        </Text>
      )}

      <View
        style={[
          { paddingHorizontal: 16 },
          !homeScreen ? { flex: 1 } : undefined,
        ]}
      >
        <FlatList
          data={filteredCourses}
          scrollEnabled={!homeScreen}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={!homeScreen ? { paddingBottom: 24 } : undefined}
          keyExtractor={(item: CoursesType) => item._id}
          renderItem={
            homeScreen
              ? renderCourseItem
              : ({ item }) => <CourseCard item={item} />
          }
          ListEmptyComponent={
            !homeScreen ? (
              <View style={styles.emptyBox}>
                <Ionicons name="search-outline" size={36} color="#94A3B8" />
                <Text style={styles.emptyTitle}>No matching courses</Text>
                <Text style={styles.emptySubtitle}>
                  Try another keyword or clear your search filter.
                </Text>
              </View>
            ) : undefined
          }
        />
      </View>
    </View>
  );
}

export const styles = StyleSheet.create({
  filteringContainer: {
    flexDirection: "row",
    alignItems: "center",
    marginHorizontal: 16,
  },
  searchContainer: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#FFFFFF",
    borderRadius: 12,
    paddingLeft: 12,
    paddingRight: 6,
    borderWidth: 1,
    borderColor: "#E2E8F0",
    shadowColor: "#0F172A",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04,
    shadowRadius: 4,
    elevation: 1,
  },
  searchIconContainer: {
    width: 34,
    height: 34,
    backgroundColor: "#2467EC",
    justifyContent: "center",
    alignItems: "center",
    borderRadius: 8,
  },
  input: {
    flex: 1,
    fontSize: 14,
    color: "#0F172A",
    paddingHorizontal: 8,
    height: 46,
  },
  quickResultRow: {
    backgroundColor: "#FFFFFF",
    padding: 10,
    borderRadius: 12,
    marginTop: 8,
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#E2E8F0",
  },
  quickResultTitle: {
    fontSize: 14,
    fontWeight: "600",
    color: "#0F172A",
  },
  quickResultMeta: {
    fontSize: 12,
    color: "#64748B",
    marginTop: 2,
  },
  topicChip: {
    backgroundColor: "#FFFFFF",
    borderWidth: 1,
    borderColor: "#CBD5E1",
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 20,
  },
  topicChipActive: {
    backgroundColor: "#2467EC",
    borderColor: "#2467EC",
  },
  topicChipText: {
    fontSize: 12,
    fontWeight: "600",
    color: "#334155",
  },
  topicChipTextActive: {
    color: "#FFFFFF",
  },
  resultCount: {
    marginHorizontal: 16,
    marginTop: 12,
    marginBottom: 4,
    fontSize: 12,
    fontWeight: "600",
    color: "#64748B",
  },
  emptyBox: {
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 60,
  },
  emptyTitle: {
    fontSize: 16,
    fontWeight: "700",
    color: "#0F172A",
    marginTop: 12,
  },
  emptySubtitle: {
    fontSize: 13,
    color: "#64748B",
    marginTop: 4,
    textAlign: "center",
  },
});
