import Loader from "@/components/loader/loader";
import useUser from "@/hooks/auth/useUser";
import { SERVER_URI } from "@/utils/uri";
import {
  Nunito_400Regular,
  Nunito_500Medium,
  Nunito_600SemiBold,
  Nunito_700Bold,
} from "@expo-google-fonts/nunito";
import {
  Raleway_600SemiBold,
  Raleway_700Bold,
  useFonts,
} from "@expo-google-fonts/raleway";
import { AntDesign, FontAwesome, Ionicons } from "@expo/vector-icons";
import axios from "axios";
import { LinearGradient } from "expo-linear-gradient";
import { router } from "expo-router";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  FlatList,
  Image,
  RefreshControl,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";

export default function EnrolledCoursesScreen() {
  const [courses, setCourses] = useState<CoursesType[]>([]);
  const [fetching, setFetching] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const { loading, user, refetch, setRefetch } = useUser();

  let [fontsLoaded, fontError] = useFonts({
    Raleway_600SemiBold,
    Raleway_700Bold,
    Nunito_400Regular,
    Nunito_500Medium,
    Nunito_600SemiBold,
    Nunito_700Bold,
  });

  const fetchEnrolledCourses = useCallback(
    async (isRefresh = false) => {
      if (isRefresh) {
        setRefreshing(true);
      } else {
        setFetching(true);
      }
      try {
        const res: any = await axios.get(`${SERVER_URI}/get-courses`);
        const allCourses: CoursesType[] = res.data?.courses ?? [];
        const enrolled = allCourses.filter((course: CoursesType) =>
          user?.courses?.some(
            (owned: any) =>
              owned._id === course._id || owned.courseId === course._id
          )
        );
        setCourses(enrolled);
      } catch (error) {
        console.log(error);
      } finally {
        setFetching(false);
        setRefreshing(false);
      }
    },
    [user]
  );

  useEffect(() => {
    if (!loading) {
      fetchEnrolledCourses();
    }
  }, [loading, fetchEnrolledCourses]);

  const onRefresh = () => {
    setRefetch(!refetch);
    fetchEnrolledCourses(true);
  };

  const filteredCourses = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return courses;
    return courses.filter(
      (c) =>
        c.name?.toLowerCase().includes(q) ||
        c.categories?.toLowerCase().includes(q) ||
        c.level?.toLowerCase().includes(q)
    );
  }, [courses, searchQuery]);

  if (!fontsLoaded && !fontError) {
    return null;
  }

  if (loading || (fetching && !refreshing)) {
    return <Loader />;
  }

  return (
    <LinearGradient colors={["#F8FAFC", "#EFF6FF"]} style={{ flex: 1 }}>
      <FlatList
        data={filteredCourses}
        keyExtractor={(item) => item._id.toString()}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.listContent}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
        ListHeaderComponent={
          <View style={styles.headerBlock}>
            <View style={styles.summaryBanner}>
              <View style={styles.summaryIconWrap}>
                <Ionicons name="school-outline" size={22} color="#2467EC" />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.summaryTitle}>My Learning Library</Text>
                <Text style={styles.summarySubtitle}>
                  {courses.length}{" "}
                  {courses.length === 1 ? "course" : "courses"} enrolled
                </Text>
              </View>
            </View>

            {courses.length > 0 && (
              <View style={styles.searchBox}>
                <Ionicons name="search-outline" size={18} color="#64748B" />
                <TextInput
                  style={styles.searchInput}
                  placeholder="Search your enrolled courses..."
                  placeholderTextColor="#94A3B8"
                  value={searchQuery}
                  onChangeText={setSearchQuery}
                />
                {searchQuery.length > 0 && (
                  <TouchableOpacity onPress={() => setSearchQuery("")}>
                    <AntDesign name="closecircle" size={16} color="#94A3B8" />
                  </TouchableOpacity>
                )}
              </View>
            )}
          </View>
        }
        renderItem={({ item }) => (
          <View style={styles.card}>
            <TouchableOpacity
              activeOpacity={0.9}
              onPress={() =>
                router.push({
                  pathname: "/(routes)/course-access",
                  params: { courseData: JSON.stringify(item) },
                })
              }
            >
              <View style={styles.thumbWrap}>
                <Image
                  source={{ uri: item?.thumbnail?.url }}
                  style={styles.thumb}
                  resizeMode="cover"
                />
                {item?.level ? (
                  <View style={styles.levelBadge}>
                    <Text style={styles.levelText}>{item.level}</Text>
                  </View>
                ) : null}
                <View style={styles.enrolledBadge}>
                  <Ionicons name="checkmark-circle" size={12} color="#059669" />
                  <Text style={styles.enrolledText}>Enrolled</Text>
                </View>
              </View>
            </TouchableOpacity>

            <View style={styles.cardBody}>
              <Text numberOfLines={2} style={styles.courseTitle}>
                {item.name}
              </Text>

              <View style={styles.metaRow}>
                <View style={styles.ratingChip}>
                  <FontAwesome name="star" size={12} color="#F59E0B" />
                  <Text style={styles.ratingText}>
                    {Number(item?.ratings || 0).toFixed(1)}
                  </Text>
                </View>
                <View style={styles.metaItem}>
                  <Ionicons
                    name="play-circle-outline"
                    size={15}
                    color="#64748B"
                  />
                  <Text style={styles.metaText}>
                    {item?.courseData?.length || 0} lessons
                  </Text>
                </View>
                {item?.categories ? (
                  <View style={styles.metaItem}>
                    <Ionicons
                      name="folder-outline"
                      size={14}
                      color="#64748B"
                    />
                    <Text style={styles.metaText} numberOfLines={1}>
                      {item.categories}
                    </Text>
                  </View>
                ) : null}
              </View>

              <View style={styles.actionRow}>
                <TouchableOpacity
                  style={styles.continueBtn}
                  activeOpacity={0.85}
                  onPress={() =>
                    router.push({
                      pathname: "/(routes)/course-access",
                      params: { courseData: JSON.stringify(item) },
                    })
                  }
                >
                  <Ionicons name="play" size={15} color="#FFFFFF" />
                  <Text style={styles.continueBtnText}>Continue Learning</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={styles.detailsBtn}
                  activeOpacity={0.8}
                  onPress={() =>
                    router.push({
                      pathname: "/(routes)/course-details",
                      params: { item: JSON.stringify(item) },
                    })
                  }
                >
                  <Ionicons
                    name="information-circle-outline"
                    size={20}
                    color="#475569"
                  />
                </TouchableOpacity>
              </View>
            </View>
          </View>
        )}
        ListEmptyComponent={
          <View style={styles.emptyWrap}>
            <View style={styles.emptyIconCircle}>
              <Ionicons name="book-outline" size={38} color="#2467EC" />
            </View>
            <Text style={styles.emptyTitle}>
              {searchQuery
                ? "No matching courses"
                : "No Enrolled Courses Yet"}
            </Text>
            <Text style={styles.emptySubtitle}>
              {searchQuery
                ? "Try a different keyword to find your course."
                : "Explore our catalog and enroll in your first course to start learning."}
            </Text>
            {!searchQuery && (
              <TouchableOpacity
                style={styles.browseBtn}
                activeOpacity={0.85}
                onPress={() => router.push("/(tabs)/courses")}
              >
                <Text style={styles.browseBtnText}>Browse Courses</Text>
              </TouchableOpacity>
            )}
          </View>
        }
      />
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  listContent: {
    padding: 16,
    paddingBottom: 32,
    flexGrow: 1,
  },
  headerBlock: {
    marginBottom: 12,
    gap: 12,
  },
  summaryBanner: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    backgroundColor: "#FFFFFF",
    borderRadius: 14,
    padding: 14,
    borderWidth: 1,
    borderColor: "#E2E8F0",
  },
  summaryIconWrap: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: "#EFF6FF",
    alignItems: "center",
    justifyContent: "center",
  },
  summaryTitle: {
    fontSize: 16,
    color: "#0F172A",
    fontFamily: "Raleway_700Bold",
  },
  summarySubtitle: {
    fontSize: 13,
    color: "#64748B",
    fontFamily: "Nunito_500Medium",
    marginTop: 2,
  },
  searchBox: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: "#FFFFFF",
    borderWidth: 1,
    borderColor: "#E2E8F0",
    borderRadius: 12,
    paddingHorizontal: 12,
    height: 44,
  },
  searchInput: {
    flex: 1,
    fontSize: 14,
    color: "#0F172A",
    fontFamily: "Nunito_500Medium",
  },
  card: {
    backgroundColor: "#FFFFFF",
    borderRadius: 16,
    overflow: "hidden",
    marginBottom: 14,
    borderWidth: 1,
    borderColor: "#E2E8F0",
    shadowColor: "#0F172A",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  thumbWrap: {
    position: "relative",
    width: "100%",
    aspectRatio: 16 / 9,
    backgroundColor: "#E2E8F0",
  },
  thumb: {
    width: "100%",
    height: "100%",
  },
  levelBadge: {
    position: "absolute",
    top: 10,
    left: 10,
    backgroundColor: "rgba(15, 23, 42, 0.78)",
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 6,
  },
  levelText: {
    color: "#FFFFFF",
    fontSize: 11,
    fontFamily: "Nunito_600SemiBold",
    textTransform: "capitalize",
  },
  enrolledBadge: {
    position: "absolute",
    top: 10,
    right: 10,
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: "#ECFDF5",
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: "#A7F3D0",
  },
  enrolledText: {
    color: "#059669",
    fontSize: 11,
    fontFamily: "Nunito_700Bold",
  },
  cardBody: {
    padding: 14,
  },
  courseTitle: {
    fontSize: 16,
    lineHeight: 22,
    color: "#0F172A",
    fontFamily: "Raleway_700Bold",
  },
  metaRow: {
    flexDirection: "row",
    alignItems: "center",
    flexWrap: "wrap",
    gap: 10,
    marginTop: 10,
  },
  ratingChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: "#FFFBEB",
    borderWidth: 1,
    borderColor: "#FDE68A",
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  ratingText: {
    fontSize: 12,
    color: "#B45309",
    fontFamily: "Nunito_700Bold",
  },
  metaItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  metaText: {
    fontSize: 12,
    color: "#64748B",
    fontFamily: "Nunito_600SemiBold",
  },
  actionRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    marginTop: 14,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: "#F1F5F9",
  },
  continueBtn: {
    flex: 1,
    height: 42,
    backgroundColor: "#2467EC",
    borderRadius: 10,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },
  continueBtnText: {
    color: "#FFFFFF",
    fontSize: 14,
    fontFamily: "Nunito_700Bold",
  },
  detailsBtn: {
    width: 42,
    height: 42,
    borderRadius: 10,
    backgroundColor: "#F8FAFC",
    borderWidth: 1,
    borderColor: "#E2E8F0",
    alignItems: "center",
    justifyContent: "center",
  },
  emptyWrap: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 24,
    paddingVertical: 48,
  },
  emptyIconCircle: {
    width: 76,
    height: 76,
    borderRadius: 38,
    backgroundColor: "#EFF6FF",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 16,
  },
  emptyTitle: {
    fontSize: 20,
    color: "#0F172A",
    fontFamily: "Raleway_700Bold",
    textAlign: "center",
  },
  emptySubtitle: {
    fontSize: 14,
    color: "#64748B",
    fontFamily: "Nunito_400Regular",
    textAlign: "center",
    marginTop: 8,
    lineHeight: 20,
  },
  browseBtn: {
    marginTop: 20,
    backgroundColor: "#2467EC",
    paddingHorizontal: 22,
    paddingVertical: 12,
    borderRadius: 12,
  },
  browseBtnText: {
    color: "#FFFFFF",
    fontSize: 15,
    fontFamily: "Nunito_700Bold",
  },
});
