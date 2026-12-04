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
import { Feather, Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import AsyncStorage from "@react-native-async-storage/async-storage";
import axios from "axios";
import { LinearGradient } from "expo-linear-gradient";
import * as ImagePicker from "expo-image-picker";
import { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Image,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { Toast } from "react-native-toast-notifications";

export default function ProfileDetailsScreen() {
  const { user, loading, refetch, setRefetch } = useUser();
  const [name, setName] = useState("");
  const [avatarPreview, setAvatarPreview] = useState<string | null>(null);
  const [updatingAvatar, setUpdatingAvatar] = useState(false);
  const [savingProfile, setSavingProfile] = useState(false);

  const [oldPassword, setOldPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showOldPassword, setShowOldPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [updatingPassword, setUpdatingPassword] = useState(false);

  useEffect(() => {
    if (user?.name) {
      setName(user.name);
    }
  }, [user?.name]);

  let [fontsLoaded, fontError] = useFonts({
    Raleway_600SemiBold,
    Raleway_700Bold,
    Nunito_400Regular,
    Nunito_500Medium,
    Nunito_600SemiBold,
    Nunito_700Bold,
  });

  if (!fontsLoaded && !fontError) {
    return null;
  }

  if (loading) {
    return <Loader />;
  }

  const getAuthHeaders = async () => {
    const accessToken = await AsyncStorage.getItem("access_token");
    const refreshToken = await AsyncStorage.getItem("refresh_token");
    return {
      "access-token": accessToken,
      "refresh-token": refreshToken,
    };
  };

  const handlePickAvatar = async () => {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ["images"],
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.8,
      base64: true,
    });

    if (!result.canceled && result.assets[0]?.base64) {
      const base64Image = `data:image/jpeg;base64,${result.assets[0].base64}`;
      setAvatarPreview(base64Image);
      setUpdatingAvatar(true);

      try {
        const headers = await getAuthHeaders();
        await axios.put(
          `${SERVER_URI}/update-user-avatar`,
          { avatar: base64Image },
          { headers }
        );
        Toast.show("Profile photo updated", { type: "success" });
        setRefetch(!refetch);
      } catch (error: any) {
        Toast.show(
          error?.response?.data?.message || "Failed to update photo",
          { type: "danger" }
        );
      } finally {
        setUpdatingAvatar(false);
      }
    }
  };

  const handleUpdateName = async () => {
    const trimmed = name.trim();
    if (!trimmed) {
      Toast.show("Name cannot be empty", { type: "warning" });
      return;
    }
    if (trimmed === user?.name) {
      Toast.show("No changes to save", { type: "normal" });
      return;
    }

    setSavingProfile(true);
    try {
      const headers = await getAuthHeaders();
      await axios.put(
        `${SERVER_URI}/update-user-info`,
        { name: trimmed },
        { headers }
      );
      Toast.show("Profile details updated", { type: "success" });
      setRefetch(!refetch);
    } catch (error: any) {
      Toast.show(
        error?.response?.data?.message || "Could not update profile",
        { type: "danger" }
      );
    } finally {
      setSavingProfile(false);
    }
  };

  const handleUpdatePassword = async () => {
    if (!oldPassword || !newPassword || !confirmPassword) {
      Toast.show("Please fill in all password fields", { type: "warning" });
      return;
    }
    if (newPassword.length < 6) {
      Toast.show("New password must be at least 6 characters", {
        type: "warning",
      });
      return;
    }
    if (newPassword !== confirmPassword) {
      Toast.show("New passwords do not match", { type: "warning" });
      return;
    }

    setUpdatingPassword(true);
    try {
      const headers = await getAuthHeaders();
      await axios.put(
        `${SERVER_URI}/update-user-password`,
        { oldPassword, newPassword },
        { headers }
      );
      Toast.show("Password updated successfully", { type: "success" });
      setOldPassword("");
      setNewPassword("");
      setConfirmPassword("");
    } catch (error: any) {
      Toast.show(
        error?.response?.data?.message || "Failed to update password",
        { type: "danger" }
      );
    } finally {
      setUpdatingPassword(false);
    }
  };

  const memberSince = user?.createdAt
    ? new Date(user.createdAt).toLocaleDateString("en-US", {
        month: "short",
        year: "numeric",
      })
    : "—";

  const enrolledCount = user?.courses?.length ?? 0;

  return (
    <LinearGradient colors={["#F8FAFC", "#EFF6FF"]} style={{ flex: 1 }}>
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
        >
          {/* Identity Summary Card */}
          <View style={styles.card}>
            <View style={styles.identityRow}>
              <View style={styles.avatarWrap}>
                <Image
                  source={{
                    uri:
                      avatarPreview ||
                      user?.avatar?.url ||
                      "https://res.cloudinary.com/dshp9jnuy/image/upload/v1665822253/avatars/nrxsg8sd9iy10bbsoenn.png",
                  }}
                  style={styles.avatar}
                />
                <TouchableOpacity
                  style={styles.cameraBtn}
                  onPress={handlePickAvatar}
                  disabled={updatingAvatar}
                >
                  {updatingAvatar ? (
                    <ActivityIndicator size="small" color="#FFFFFF" />
                  ) : (
                    <Ionicons name="camera-outline" size={14} color="#FFFFFF" />
                  )}
                </TouchableOpacity>
              </View>

              <View style={styles.identityInfo}>
                <Text style={styles.userName} numberOfLines={1}>
                  {user?.name || "Learner"}
                </Text>
                <Text style={styles.userEmail} numberOfLines={1}>
                  {user?.email || ""}
                </Text>
                <View style={styles.badgeRow}>
                  <View style={styles.rolePill}>
                    <Text style={styles.roleText}>
                      {(user as any)?.role || "student"}
                    </Text>
                  </View>
                  <View style={styles.verifiedPill}>
                    <Ionicons
                      name="checkmark-circle"
                      size={12}
                      color="#059669"
                    />
                    <Text style={styles.verifiedText}>
                      {(user as any)?.isVerified ? "Verified" : "Active"}
                    </Text>
                  </View>
                </View>
              </View>
            </View>

            <View style={styles.metaStrip}>
              <View style={styles.metaCell}>
                <Text style={styles.metaLabel}>Member Since</Text>
                <Text style={styles.metaValue}>{memberSince}</Text>
              </View>
              <View style={styles.metaDivider} />
              <View style={styles.metaCell}>
                <Text style={styles.metaLabel}>Enrolled Courses</Text>
                <Text style={styles.metaValue}>{enrolledCount}</Text>
              </View>
            </View>
          </View>

          {/* Personal Information Card */}
          <Text style={styles.sectionHeading}>Personal Information</Text>
          <View style={styles.card}>
            <View style={styles.fieldGroup}>
              <Text style={styles.fieldLabel}>Full Name</Text>
              <View style={styles.inputRow}>
                <Feather name="user" size={17} color="#64748B" />
                <TextInput
                  style={styles.input}
                  value={name}
                  onChangeText={setName}
                  placeholder="Enter your full name"
                  placeholderTextColor="#94A3B8"
                />
              </View>
            </View>

            <View style={styles.fieldGroup}>
              <Text style={styles.fieldLabel}>Email Address</Text>
              <View style={[styles.inputRow, styles.inputDisabled]}>
                <Feather name="mail" size={17} color="#94A3B8" />
                <Text style={styles.disabledValue} numberOfLines={1}>
                  {user?.email || "—"}
                </Text>
                <View style={styles.lockTag}>
                  <Text style={styles.lockTagText}>Primary</Text>
                </View>
              </View>
            </View>

            <TouchableOpacity
              style={[
                styles.primaryBtn,
                savingProfile && styles.btnDisabled,
              ]}
              onPress={handleUpdateName}
              disabled={savingProfile}
              activeOpacity={0.85}
            >
              {savingProfile ? (
                <ActivityIndicator size="small" color="#FFFFFF" />
              ) : (
                <>
                  <Feather name="check" size={16} color="#FFFFFF" />
                  <Text style={styles.primaryBtnText}>Save Changes</Text>
                </>
              )}
            </TouchableOpacity>
          </View>

          {/* Security / Password Card */}
          <Text style={styles.sectionHeading}>Security & Password</Text>
          <View style={styles.card}>
            <View style={styles.fieldGroup}>
              <Text style={styles.fieldLabel}>Current Password</Text>
              <View style={styles.inputRow}>
                <MaterialCommunityIcons
                  name="lock-outline"
                  size={18}
                  color="#64748B"
                />
                <TextInput
                  style={styles.input}
                  value={oldPassword}
                  onChangeText={setOldPassword}
                  placeholder="Enter current password"
                  placeholderTextColor="#94A3B8"
                  secureTextEntry={!showOldPassword}
                />
                <TouchableOpacity
                  onPress={() => setShowOldPassword(!showOldPassword)}
                >
                  <Ionicons
                    name={showOldPassword ? "eye-off-outline" : "eye-outline"}
                    size={18}
                    color="#64748B"
                  />
                </TouchableOpacity>
              </View>
            </View>

            <View style={styles.fieldGroup}>
              <Text style={styles.fieldLabel}>New Password</Text>
              <View style={styles.inputRow}>
                <MaterialCommunityIcons
                  name="lock-reset"
                  size={18}
                  color="#64748B"
                />
                <TextInput
                  style={styles.input}
                  value={newPassword}
                  onChangeText={setNewPassword}
                  placeholder="Minimum 6 characters"
                  placeholderTextColor="#94A3B8"
                  secureTextEntry={!showNewPassword}
                />
                <TouchableOpacity
                  onPress={() => setShowNewPassword(!showNewPassword)}
                >
                  <Ionicons
                    name={showNewPassword ? "eye-off-outline" : "eye-outline"}
                    size={18}
                    color="#64748B"
                  />
                </TouchableOpacity>
              </View>
            </View>

            <View style={styles.fieldGroup}>
              <Text style={styles.fieldLabel}>Confirm New Password</Text>
              <View style={styles.inputRow}>
                <MaterialCommunityIcons
                  name="lock-check-outline"
                  size={18}
                  color="#64748B"
                />
                <TextInput
                  style={styles.input}
                  value={confirmPassword}
                  onChangeText={setConfirmPassword}
                  placeholder="Re-enter new password"
                  placeholderTextColor="#94A3B8"
                  secureTextEntry={!showConfirmPassword}
                />
                <TouchableOpacity
                  onPress={() => setShowConfirmPassword(!showConfirmPassword)}
                >
                  <Ionicons
                    name={
                      showConfirmPassword ? "eye-off-outline" : "eye-outline"
                    }
                    size={18}
                    color="#64748B"
                  />
                </TouchableOpacity>
              </View>
            </View>

            <TouchableOpacity
              style={[
                styles.secondaryBtn,
                updatingPassword && styles.btnDisabled,
              ]}
              onPress={handleUpdatePassword}
              disabled={updatingPassword}
              activeOpacity={0.85}
            >
              {updatingPassword ? (
                <ActivityIndicator size="small" color="#2467EC" />
              ) : (
                <>
                  <Ionicons name="shield-checkmark-outline" size={17} color="#2467EC" />
                  <Text style={styles.secondaryBtnText}>Update Password</Text>
                </>
              )}
            </TouchableOpacity>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  scrollContent: {
    padding: 16,
    paddingBottom: 36,
  },
  card: {
    backgroundColor: "#FFFFFF",
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: "#E2E8F0",
    shadowColor: "#0F172A",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  identityRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
  },
  avatarWrap: {
    position: "relative",
  },
  avatar: {
    width: 72,
    height: 72,
    borderRadius: 36,
    borderWidth: 2,
    borderColor: "#EFF6FF",
  },
  cameraBtn: {
    position: "absolute",
    bottom: 0,
    right: 0,
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: "#2467EC",
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 2,
    borderColor: "#FFFFFF",
  },
  identityInfo: {
    flex: 1,
  },
  userName: {
    fontSize: 18,
    color: "#0F172A",
    fontFamily: "Raleway_700Bold",
  },
  userEmail: {
    fontSize: 13,
    color: "#64748B",
    fontFamily: "Nunito_400Regular",
    marginTop: 2,
  },
  badgeRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginTop: 8,
  },
  rolePill: {
    backgroundColor: "#EFF6FF",
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: 12,
  },
  roleText: {
    fontSize: 11,
    color: "#2467EC",
    fontFamily: "Nunito_700Bold",
    textTransform: "uppercase",
  },
  verifiedPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: "#ECFDF5",
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: 12,
  },
  verifiedText: {
    fontSize: 11,
    color: "#059669",
    fontFamily: "Nunito_700Bold",
  },
  metaStrip: {
    flexDirection: "row",
    marginTop: 16,
    paddingTop: 14,
    borderTopWidth: 1,
    borderTopColor: "#F1F5F9",
  },
  metaCell: {
    flex: 1,
    alignItems: "center",
  },
  metaDivider: {
    width: 1,
    backgroundColor: "#F1F5F9",
  },
  metaLabel: {
    fontSize: 12,
    color: "#64748B",
    fontFamily: "Nunito_400Regular",
  },
  metaValue: {
    fontSize: 15,
    color: "#0F172A",
    fontFamily: "Nunito_700Bold",
    marginTop: 2,
  },
  sectionHeading: {
    fontSize: 12,
    color: "#64748B",
    fontFamily: "Nunito_700Bold",
    textTransform: "uppercase",
    letterSpacing: 0.5,
    marginTop: 22,
    marginBottom: 10,
    marginLeft: 4,
  },
  fieldGroup: {
    marginBottom: 14,
  },
  fieldLabel: {
    fontSize: 13,
    color: "#334155",
    fontFamily: "Nunito_600SemiBold",
    marginBottom: 6,
  },
  inputRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    backgroundColor: "#F8FAFC",
    borderWidth: 1,
    borderColor: "#E2E8F0",
    borderRadius: 12,
    paddingHorizontal: 12,
    height: 46,
  },
  inputDisabled: {
    backgroundColor: "#F1F5F9",
  },
  input: {
    flex: 1,
    fontSize: 14,
    color: "#0F172A",
    fontFamily: "Nunito_600SemiBold",
  },
  disabledValue: {
    flex: 1,
    fontSize: 14,
    color: "#64748B",
    fontFamily: "Nunito_500Medium",
  },
  lockTag: {
    backgroundColor: "#E2E8F0",
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 6,
  },
  lockTagText: {
    fontSize: 11,
    color: "#475569",
    fontFamily: "Nunito_700Bold",
  },
  primaryBtn: {
    marginTop: 4,
    backgroundColor: "#2467EC",
    borderRadius: 12,
    height: 46,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },
  primaryBtnText: {
    color: "#FFFFFF",
    fontSize: 15,
    fontFamily: "Nunito_700Bold",
  },
  secondaryBtn: {
    marginTop: 4,
    backgroundColor: "#EFF6FF",
    borderWidth: 1,
    borderColor: "#BFDBFE",
    borderRadius: 12,
    height: 46,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },
  secondaryBtnText: {
    color: "#2467EC",
    fontSize: 15,
    fontFamily: "Nunito_700Bold",
  },
  btnDisabled: {
    opacity: 0.65,
  },
});
