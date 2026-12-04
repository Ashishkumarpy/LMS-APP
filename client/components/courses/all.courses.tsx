import {
  View,
  Text,
  TouchableOpacity,
  FlatList,
  ActivityIndicator,
} from "react-native";
import {
  useFonts,
  Raleway_700Bold,
  Raleway_600SemiBold,
} from "@expo-google-fonts/raleway";
import {
  Nunito_600SemiBold,
  Nunito_500Medium,
  Nunito_700Bold,
} from "@expo-google-fonts/nunito";
import { router } from "expo-router";
import { useEffect, useState } from "react";
import axios from "axios";
import { SERVER_URI } from "@/utils/uri";
import CourseCard from "@/components/cards/course.card";

export default function AllCourses() {
  const [courses, setCourses] = useState<CoursesType[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    axios
      .get(`${SERVER_URI}/get-courses`)
      .then((res: any) => {
        setCourses(res.data?.courses ?? []);
      })
      .catch((error) => {
        console.log(error);
      })
      .finally(() => {
        setLoading(false);
      });
  }, []);

  let [fontsLoaded, fontError] = useFonts({
    Raleway_700Bold,
    Nunito_600SemiBold,
    Raleway_600SemiBold,
    Nunito_500Medium,
    Nunito_700Bold,
  });

  if (!fontsLoaded && !fontError) {
    return null;
  }

  return (
    <View style={{ marginHorizontal: 16, marginTop: 18, paddingBottom: 24 }}>
      <View
        style={{
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "space-between",
          marginBottom: 8,
        }}
      >
        <View>
          <Text
            style={{
              fontSize: 20,
              color: "#0F172A",
              fontFamily: "Raleway_700Bold",
            }}
          >
            Popular Courses
          </Text>
          <Text
            style={{
              fontSize: 12,
              color: "#64748B",
              fontFamily: "Nunito_500Medium",
              marginTop: 2,
            }}
          >
            Top-rated picks for your learning goals
          </Text>
        </View>
        <TouchableOpacity onPress={() => router.push("/(tabs)/courses")}>
          <Text
            style={{
              fontSize: 14,
              color: "#2467EC",
              fontFamily: "Nunito_700Bold",
            }}
          >
            See All
          </Text>
        </TouchableOpacity>
      </View>

      {loading ? (
        <View style={{ paddingVertical: 32 }}>
          <ActivityIndicator size="small" color="#2467EC" />
        </View>
      ) : courses.length === 0 ? (
        <View
          style={{
            backgroundColor: "#FFFFFF",
            borderRadius: 12,
            padding: 24,
            alignItems: "center",
            borderWidth: 1,
            borderColor: "#E2E8F0",
            marginTop: 8,
          }}
        >
          <Text
            style={{
              fontSize: 15,
              color: "#475569",
              fontFamily: "Nunito_600SemiBold",
            }}
          >
            No courses published yet
          </Text>
        </View>
      ) : (
        <FlatList
          data={courses}
          scrollEnabled={false}
          keyExtractor={(item) => item._id.toString()}
          renderItem={({ item }) => <CourseCard item={item} />}
        />
      )}
    </View>
  );
}
