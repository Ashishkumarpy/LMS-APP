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
import { Feather, FontAwesome, Ionicons } from "@expo/vector-icons";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { useStripe } from "@stripe/stripe-react-native";
import axios from "axios";
import { LinearGradient } from "expo-linear-gradient";
import { router } from "expo-router";
import { useEffect, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  Image,
  RefreshControl,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Toast } from "react-native-toast-notifications";

export default function CartScreen() {
  const insets = useSafeAreaInsets();
  const [cartItems, setCartItems] = useState<CoursesType[]>([]);
  const [refreshing, setRefreshing] = useState(false);
  const [processingPayment, setProcessingPayment] = useState(false);
  const [orderSuccess, setOrderSuccess] = useState(false);
  const { initPaymentSheet, presentPaymentSheet } = useStripe();

  let [fontsLoaded, fontError] = useFonts({
    Raleway_600SemiBold,
    Raleway_700Bold,
    Nunito_400Regular,
    Nunito_500Medium,
    Nunito_600SemiBold,
    Nunito_700Bold,
  });

  useEffect(() => {
    const loadCart = async () => {
      const cart = await AsyncStorage.getItem("cart");
      setCartItems(cart ? JSON.parse(cart) : []);
    };
    loadCart();
  }, []);

  if (!fontsLoaded && !fontError) {
    return null;
  }

  const onRefresh = async () => {
    setRefreshing(true);
    const cart = await AsyncStorage.getItem("cart");
    setCartItems(cart ? JSON.parse(cart) : []);
    setRefreshing(false);
  };

  const subtotalPrice = cartItems.reduce(
    (total, item) => total + Number(item.price || 0),
    0
  );

  const totalSavings = cartItems.reduce((total, item) => {
    const price = Number(item.price || 0);
    const est = Number(item.estimatedPrice || 0);
    return est > price ? total + (est - price) : total;
  }, 0);

  const handleCourseDetails = (courseDetails: CoursesType) => {
    router.push({
      pathname: "/(routes)/course-details",
      params: { item: JSON.stringify(courseDetails) },
    });
  };

  const handleRemoveItem = async (item: CoursesType) => {
    const existingCartData = await AsyncStorage.getItem("cart");
    const cartData = existingCartData ? JSON.parse(existingCartData) : [];
    const updatedCartData = cartData.filter(
      (i: CoursesType) => i._id !== item._id
    );
    await AsyncStorage.setItem("cart", JSON.stringify(updatedCartData));
    setCartItems(updatedCartData);
    Toast.show("Removed from cart", { type: "normal" });
  };

  const handleClearCart = async () => {
    await AsyncStorage.removeItem("cart");
    setCartItems([]);
    Toast.show("Cart cleared", { type: "normal" });
  };

  const createOrder = async (paymentResponse: any) => {
    const accessToken = await AsyncStorage.getItem("access_token");
    const refreshToken = await AsyncStorage.getItem("refresh_token");
    const headers = {
      "access-token": accessToken,
      "refresh-token": refreshToken,
    };

    try {
      for (const course of cartItems) {
        await axios.post(
          `${SERVER_URI}/create-mobile-order`,
          {
            courseId: course._id,
            payment_info: paymentResponse,
          },
          { headers }
        );
      }
      await AsyncStorage.removeItem("cart");
      setCartItems([]);
      setOrderSuccess(true);
    } catch (error: any) {
      Toast.show(
        error?.response?.data?.message || "Order creation failed",
        { type: "danger" }
      );
    }
  };

  const handlePayment = async () => {
    if (cartItems.length === 0 || processingPayment) return;
    setProcessingPayment(true);
    try {
      const accessToken = await AsyncStorage.getItem("access_token");
      const refreshToken = await AsyncStorage.getItem("refresh_token");
      const amount = Math.round(subtotalPrice * 100);

      const paymentIntentResponse = await axios.post(
        `${SERVER_URI}/payment`,
        { amount },
        {
          headers: {
            "access-token": accessToken,
            "refresh-token": refreshToken,
          },
        }
      );

      const { client_secret: clientSecret } = paymentIntentResponse.data;

      const initSheetResponse = await initPaymentSheet({
        merchantDisplayName: "Academy Private Ltd.",
        paymentIntentClientSecret: clientSecret,
      });

      if (initSheetResponse.error) {
        Toast.show(initSheetResponse.error.message, { type: "danger" });
        return;
      }

      const paymentResponse = await presentPaymentSheet();

      if (paymentResponse.error) {
        if (paymentResponse.error.code !== "Canceled") {
          Toast.show(paymentResponse.error.message, { type: "danger" });
        }
      } else {
        await createOrder(paymentResponse);
      }
    } catch (error: any) {
      Toast.show(
        error?.response?.data?.message || "Payment could not be completed",
        { type: "danger" }
      );
    } finally {
      setProcessingPayment(false);
    }
  };

  if (orderSuccess) {
    return (
      <LinearGradient colors={["#F8FAFC", "#EFF6FF"]} style={styles.successWrap}>
        <View style={styles.successCard}>
          <Image
            source={require("@/assets/images/account_confirmation.png")}
            style={styles.successImage}
          />
          <Text style={styles.successTitle}>Payment Successful!</Text>
          <Text style={styles.successSubtitle}>
            Thank you for your purchase. Your courses are now unlocked and a
            confirmation email is on its way.
          </Text>

          <TouchableOpacity
            style={styles.primaryCta}
            activeOpacity={0.85}
            onPress={() => router.replace("/(routes)/enrolled-courses")}
          >
            <Ionicons name="school-outline" size={18} color="#FFFFFF" />
            <Text style={styles.primaryCtaText}>Go to Enrolled Courses</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.secondaryCta}
            activeOpacity={0.85}
            onPress={() => router.replace("/(tabs)/courses")}
          >
            <Text style={styles.secondaryCtaText}>Continue Browsing</Text>
          </TouchableOpacity>
        </View>
      </LinearGradient>
    );
  }

  return (
    <LinearGradient colors={["#F8FAFC", "#EFF6FF"]} style={{ flex: 1 }}>
      <FlatList
        data={cartItems}
        keyExtractor={(item) => item._id.toString()}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.listContent}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
        ListHeaderComponent={
          cartItems.length > 0 ? (
            <View style={styles.cartHeader}>
              <Text style={styles.cartCountText}>
                {cartItems.length}{" "}
                {cartItems.length === 1 ? "Course" : "Courses"} in Cart
              </Text>
              <TouchableOpacity onPress={handleClearCart}>
                <Text style={styles.clearAllText}>Clear All</Text>
              </TouchableOpacity>
            </View>
          ) : null
        }
        renderItem={({ item }) => {
          const price = Number(item?.price || 0);
          const estimatedPrice = Number(item?.estimatedPrice || 0);
          const hasDiscount = estimatedPrice > price && estimatedPrice > 0;

          return (
            <View style={styles.cartCard}>
              <TouchableOpacity
                activeOpacity={0.85}
                onPress={() => handleCourseDetails(item)}
              >
                <Image
                  source={{ uri: item.thumbnail?.url }}
                  style={styles.thumbnail}
                  resizeMode="cover"
                />
              </TouchableOpacity>

              <View style={styles.cardContent}>
                <View style={styles.titleRow}>
                  <TouchableOpacity
                    style={{ flex: 1 }}
                    onPress={() => handleCourseDetails(item)}
                  >
                    <Text numberOfLines={2} style={styles.courseName}>
                      {item?.name}
                    </Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={styles.removeBtn}
                    onPress={() => handleRemoveItem(item)}
                    hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                  >
                    <Feather name="trash-2" size={16} color="#DC2626" />
                  </TouchableOpacity>
                </View>

                <View style={styles.metaRow}>
                  {item?.level ? (
                    <View style={styles.levelChip}>
                      <Text style={styles.levelText}>{item.level}</Text>
                    </View>
                  ) : null}
                  <View style={styles.ratingWrap}>
                    <FontAwesome name="star" size={11} color="#F59E0B" />
                    <Text style={styles.ratingText}>
                      {Number(item?.ratings || 0).toFixed(1)}
                    </Text>
                  </View>
                </View>

                <View style={styles.priceRow}>
                  <Text style={styles.priceText}>
                    {price === 0 ? "Free" : `$${price.toFixed(2)}`}
                  </Text>
                  {hasDiscount && (
                    <Text style={styles.estimatedPriceText}>
                      ${estimatedPrice.toFixed(2)}
                    </Text>
                  )}
                </View>
              </View>
            </View>
          );
        }}
        ListEmptyComponent={
          <View style={styles.emptyWrap}>
            <Image
              source={require("@/assets/empty_cart.png")}
              style={styles.emptyImage}
            />
            <Text style={styles.emptyTitle}>Your Cart is Empty</Text>
            <Text style={styles.emptySubtitle}>
              Looks like you haven&apos;t added any courses yet. Browse our
              catalog to find something you&apos;ll love.
            </Text>
            <TouchableOpacity
              style={styles.browseBtn}
              activeOpacity={0.85}
              onPress={() => router.push("/(tabs)/courses")}
            >
              <Text style={styles.browseBtnText}>Explore Courses</Text>
            </TouchableOpacity>
          </View>
        }
      />

      {cartItems.length > 0 && (
        <View
          style={[
            styles.checkoutDock,
            { paddingBottom: Math.max(insets.bottom, 16) },
          ]}
        >
          <View style={styles.summaryRows}>
            {totalSavings > 0 && (
              <View style={styles.summaryRow}>
                <Text style={styles.summaryLabel}>Discount Savings</Text>
                <Text style={styles.savingsValue}>
                  -${totalSavings.toFixed(2)}
                </Text>
              </View>
            )}
            <View style={styles.summaryRow}>
              <Text style={styles.totalLabel}>Total</Text>
              <Text style={styles.totalValue}>${subtotalPrice.toFixed(2)}</Text>
            </View>
          </View>

          <TouchableOpacity
            style={[
              styles.checkoutBtn,
              processingPayment && { opacity: 0.7 },
            ]}
            activeOpacity={0.85}
            onPress={handlePayment}
            disabled={processingPayment}
          >
            {processingPayment ? (
              <ActivityIndicator size="small" color="#FFFFFF" />
            ) : (
              <>
                <Ionicons name="card-outline" size={18} color="#FFFFFF" />
                <Text style={styles.checkoutBtnText}>
                  Proceed to Checkout
                </Text>
              </>
            )}
          </TouchableOpacity>
        </View>
      )}
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  listContent: {
    padding: 16,
    paddingBottom: 24,
    flexGrow: 1,
  },
  cartHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 12,
    paddingHorizontal: 2,
  },
  cartCountText: {
    fontSize: 14,
    color: "#475569",
    fontFamily: "Nunito_700Bold",
  },
  clearAllText: {
    fontSize: 13,
    color: "#DC2626",
    fontFamily: "Nunito_700Bold",
  },
  cartCard: {
    flexDirection: "row",
    backgroundColor: "#FFFFFF",
    borderRadius: 14,
    padding: 12,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: "#E2E8F0",
    shadowColor: "#0F172A",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 6,
    elevation: 2,
    gap: 12,
  },
  thumbnail: {
    width: 96,
    height: 96,
    borderRadius: 10,
    backgroundColor: "#E2E8F0",
  },
  cardContent: {
    flex: 1,
    justifyContent: "space-between",
  },
  titleRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 8,
  },
  courseName: {
    fontSize: 15,
    lineHeight: 20,
    color: "#0F172A",
    fontFamily: "Raleway_700Bold",
  },
  removeBtn: {
    width: 30,
    height: 30,
    borderRadius: 8,
    backgroundColor: "#FEF2F2",
    alignItems: "center",
    justifyContent: "center",
  },
  metaRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginTop: 6,
  },
  levelChip: {
    backgroundColor: "#EFF6FF",
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 6,
  },
  levelText: {
    fontSize: 11,
    color: "#2467EC",
    fontFamily: "Nunito_700Bold",
    textTransform: "capitalize",
  },
  ratingWrap: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  ratingText: {
    fontSize: 12,
    color: "#475569",
    fontFamily: "Nunito_700Bold",
  },
  priceRow: {
    flexDirection: "row",
    alignItems: "baseline",
    gap: 8,
    marginTop: 8,
  },
  priceText: {
    fontSize: 17,
    color: "#0F172A",
    fontFamily: "Nunito_700Bold",
  },
  estimatedPriceText: {
    fontSize: 13,
    color: "#94A3B8",
    fontFamily: "Nunito_500Medium",
    textDecorationLine: "line-through",
  },
  emptyWrap: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 24,
    paddingVertical: 40,
  },
  emptyImage: {
    width: 180,
    height: 180,
    resizeMode: "contain",
  },
  emptyTitle: {
    fontSize: 21,
    marginTop: 16,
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
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 12,
  },
  browseBtnText: {
    color: "#FFFFFF",
    fontSize: 15,
    fontFamily: "Nunito_700Bold",
  },
  checkoutDock: {
    backgroundColor: "#FFFFFF",
    borderTopWidth: 1,
    borderTopColor: "#E2E8F0",
    paddingHorizontal: 16,
    paddingTop: 14,
    shadowColor: "#0F172A",
    shadowOffset: { width: 0, height: -4 },
    shadowOpacity: 0.06,
    shadowRadius: 10,
    elevation: 8,
  },
  summaryRows: {
    gap: 6,
    marginBottom: 14,
  },
  summaryRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  summaryLabel: {
    fontSize: 13,
    color: "#64748B",
    fontFamily: "Nunito_600SemiBold",
  },
  savingsValue: {
    fontSize: 13,
    color: "#059669",
    fontFamily: "Nunito_700Bold",
  },
  totalLabel: {
    fontSize: 16,
    color: "#0F172A",
    fontFamily: "Raleway_700Bold",
  },
  totalValue: {
    fontSize: 20,
    color: "#0F172A",
    fontFamily: "Nunito_700Bold",
  },
  checkoutBtn: {
    backgroundColor: "#2467EC",
    borderRadius: 12,
    height: 48,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },
  checkoutBtnText: {
    color: "#FFFFFF",
    fontSize: 16,
    fontFamily: "Nunito_700Bold",
  },
  successWrap: {
    flex: 1,
    justifyContent: "center",
    padding: 20,
  },
  successCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 20,
    padding: 24,
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#E2E8F0",
  },
  successImage: {
    width: 170,
    height: 170,
    resizeMode: "contain",
    marginBottom: 16,
  },
  successTitle: {
    fontSize: 22,
    color: "#0F172A",
    fontFamily: "Raleway_700Bold",
    textAlign: "center",
  },
  successSubtitle: {
    fontSize: 14,
    color: "#64748B",
    fontFamily: "Nunito_400Regular",
    textAlign: "center",
    marginTop: 8,
    lineHeight: 20,
    marginBottom: 22,
  },
  primaryCta: {
    width: "100%",
    height: 46,
    backgroundColor: "#2467EC",
    borderRadius: 12,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },
  primaryCtaText: {
    color: "#FFFFFF",
    fontSize: 15,
    fontFamily: "Nunito_700Bold",
  },
  secondaryCta: {
    width: "100%",
    height: 46,
    marginTop: 10,
    backgroundColor: "#EFF6FF",
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  secondaryCtaText: {
    color: "#2467EC",
    fontSize: 15,
    fontFamily: "Nunito_700Bold",
  },
});
