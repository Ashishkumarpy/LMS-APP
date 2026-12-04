import { StyleSheet } from "react-native";
import {
  widthPercentageToDP as wp,
  heightPercentageToDP as hp,
} from "react-native-responsive-screen";
import {
  responsiveHeight,
  responsiveWidth,
} from "react-native-responsive-dimensions";

export const styles = StyleSheet.create({
  firstContainer: {
    alignItems: "center",
    marginTop: 50,
  },
  logo: {
    width: wp("23%"),
    height: hp("10%"),
    resizeMode: "contain",
  },
  titleWrapper: {
    flexDirection: "row",
    maxWidth: wp("88%"),
    alignItems: "center",
    justifyContent: "center",
  },
  titleTextShape1: {
    position: "absolute",
    left: -18,
    top: -16,
  },
  titleText: {
    fontSize: Math.min(34, hp("3.8%")),
    textAlign: "center",
  },
  titleTextShape2: {
    position: "absolute",
    right: -22,
    top: -16,
  },
  titleShape3: {
    position: "absolute",
    left: 60,
  },
  dscpWrapper: {
    marginTop: 30,
  },
  dscpText: {
    textAlign: "center",
    color: "#575757",
    fontSize: hp("2%"),
  },
  buttonWrapper: {
    backgroundColor: "#2467EC",
    width: wp("90%"),
    maxWidth: 420,
    alignSelf: "center",
    paddingVertical: 16,
    borderRadius: 6,
    marginTop: 32,
  },
  buttonText: {
    color: "white",
    textAlign: "center",
  },
  welcomeButtonStyle: {
    backgroundColor: "#2467EC",
    width: responsiveWidth(88),
    maxWidth: 420,
    height: Math.max(46, responsiveHeight(5.8)),
    alignSelf: "center",
    justifyContent: "center",
    alignItems: "center",
    borderRadius: 6,
  },
});
