import { useEffect, useState } from "react";
import axios from "axios";
import { SERVER_URI } from "@/utils/uri";
import AsyncStorage from "@react-native-async-storage/async-storage";

export default function useUser() {
  const [loading, setLoading] = useState(true);
  const [user, setUser] = useState<User>();
  const [error, setError] = useState("");
  const [refetch, setRefetch] = useState(false);

  useEffect(() => {
    const subscription = async () => {
      try {
        const accessToken = await AsyncStorage.getItem("access_token");
        const refreshToken = await AsyncStorage.getItem("refresh_token");

        if (!accessToken || !refreshToken) {
          setUser(undefined);
          setLoading(false);
          return;
        }

        const res: any = await axios.get(`${SERVER_URI}/me`, {
          timeout: 8000,
          headers: {
            "access-token": accessToken,
            "refresh-token": refreshToken,
          },
        });
        setUser(res.data.user);
      } catch (err: any) {
        setError(err?.message || "Failed to fetch user");
      } finally {
        setLoading(false);
      }
    };
    subscription();
  }, [refetch]);

  return { loading, user, error, setRefetch, refetch };
}
