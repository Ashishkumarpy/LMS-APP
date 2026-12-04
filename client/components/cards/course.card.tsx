import { FontAwesome, Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { View, Text, TouchableOpacity, StyleSheet, Image } from "react-native";

export default function CourseCard({ item }: { item: CoursesType }) {
  const price = Number(item?.price || 0);
  const estimatedPrice = Number(item?.estimatedPrice || 0);
  const hasDiscount = estimatedPrice > price && estimatedPrice > 0;
  const discountPercent = hasDiscount
    ? Math.round(((estimatedPrice - price) / estimatedPrice) * 100)
    : 0;

  return (
    <TouchableOpacity
      activeOpacity={0.9}
      style={styles.container}
      onPress={() =>
        router.push({
          pathname: "/(routes)/course-details",
          params: { item: JSON.stringify(item) },
        })
      }
    >
      <View style={styles.thumbnailWrapper}>
        <Image
          style={styles.thumbnail}
          resizeMode="cover"
          source={{ uri: item?.thumbnail?.url }}
        />
        {item?.level ? (
          <View style={styles.levelBadge}>
            <Text style={styles.levelText}>{item.level}</Text>
          </View>
        ) : null}
      </View>

      <View style={styles.body}>
        <Text numberOfLines={2} style={styles.title}>
          {item.name}
        </Text>

        <View style={styles.metaRow}>
          <View style={styles.ratingBadge}>
            <FontAwesome name="star" size={12} color="#F59E0B" />
            <Text style={styles.ratingText}>
              {Number(item?.ratings || 0).toFixed(1)}
            </Text>
          </View>
          <Text style={styles.metaText}>
            {item?.purchased || 0} students
          </Text>
          <View style={styles.dot} />
          <View style={styles.lecturesWrap}>
            <Ionicons name="play-circle-outline" size={14} color="#64748B" />
            <Text style={styles.metaText}>
              {item?.courseData?.length || 0} lessons
            </Text>
          </View>
        </View>

        <View style={styles.priceRow}>
          <View style={styles.priceGroup}>
            <Text style={styles.price}>
              {price === 0 ? "Free" : `$${price}`}
            </Text>
            {hasDiscount && (
              <Text style={styles.estimatedPrice}>${estimatedPrice}</Text>
            )}
          </View>
          {hasDiscount && (
            <View style={styles.discountBadge}>
              <Text style={styles.discountText}>{discountPercent}% OFF</Text>
            </View>
          )}
        </View>
      </View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: "#FFFFFF",
    borderRadius: 14,
    width: "100%",
    overflow: "hidden",
    marginVertical: 8,
    borderWidth: 1,
    borderColor: "#E2E8F0",
    shadowColor: "#0F172A",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  thumbnailWrapper: {
    position: "relative",
    width: "100%",
    aspectRatio: 16 / 9,
    backgroundColor: "#E2E8F0",
  },
  thumbnail: {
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
    fontWeight: "600",
    textTransform: "capitalize",
  },
  body: {
    padding: 14,
  },
  title: {
    fontSize: 16,
    lineHeight: 22,
    color: "#0F172A",
    fontFamily: "Raleway_700Bold",
  },
  metaRow: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 10,
    flexWrap: "wrap",
    gap: 8,
  },
  ratingBadge: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#FFFBEB",
    borderWidth: 1,
    borderColor: "#FDE68A",
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    gap: 4,
  },
  ratingText: {
    color: "#B45309",
    fontSize: 12,
    fontWeight: "700",
  },
  metaText: {
    color: "#64748B",
    fontSize: 12,
    fontFamily: "Nunito_600SemiBold",
  },
  dot: {
    width: 3,
    height: 3,
    borderRadius: 1.5,
    backgroundColor: "#CBD5E1",
  },
  lecturesWrap: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  priceRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginTop: 12,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: "#F1F5F9",
  },
  priceGroup: {
    flexDirection: "row",
    alignItems: "baseline",
    gap: 8,
  },
  price: {
    fontSize: 18,
    fontWeight: "700",
    color: "#0F172A",
    fontFamily: "Nunito_700Bold",
  },
  estimatedPrice: {
    fontSize: 14,
    color: "#94A3B8",
    textDecorationLine: "line-through",
    fontFamily: "Nunito_500Medium",
  },
  discountBadge: {
    backgroundColor: "#ECFDF5",
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  discountText: {
    color: "#059669",
    fontSize: 11,
    fontWeight: "700",
  },
});
