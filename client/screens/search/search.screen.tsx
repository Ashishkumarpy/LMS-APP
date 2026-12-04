import { View, Text } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { LinearGradient } from "expo-linear-gradient";
import SearchInput from "@/components/common/search.input";

export default function SearchScreen() {
  return (
    <LinearGradient colors={["#F8FAFC", "#EFF6FF"]} style={{ flex: 1 }}>
      <SafeAreaView style={{ flex: 1 }} edges={["top"]}>
        <View style={{ paddingHorizontal: 16, paddingTop: 10, paddingBottom: 12 }}>
          <Text style={{ fontSize: 22, fontWeight: "700", color: "#0F172A" }}>
            Search
          </Text>
          <Text style={{ fontSize: 13, color: "#64748B", marginTop: 2 }}>
            Find courses by title, category, or skill
          </Text>
        </View>
        <SearchInput />
      </SafeAreaView>
    </LinearGradient>
  );
}
