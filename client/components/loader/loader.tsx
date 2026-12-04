import React from "react";
import { View } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import LottieView from "lottie-react-native";

export default function Loader() {
  return (
    <LinearGradient
      colors={["#E5ECF9", "#F6F7F9"]}
      style={{ flex: 1, justifyContent: "center", alignItems: "center" }}
    >
      <View
        style={{
          flex: 1,
          width: "100%",
          justifyContent: "center",
          alignItems: "center",
          backgroundColor: "rgba(255,255,255,0.75)",
        }}
      >
        <LottieView
          source={require("@/assets/animation/Online data Manager.json")}
          autoPlay
          loop
          speed={1.5}
          style={{ width: 250, height: 250 }}
        />
      </View>
    </LinearGradient>
  );
}
