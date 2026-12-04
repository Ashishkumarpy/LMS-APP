import {
  BaseQueryFn,
  FetchArgs,
  FetchBaseQueryError,
  createApi,
  fetchBaseQuery,
} from "@reduxjs/toolkit/query/react";
import { userLoggedIn, userLoggedOut } from "../auth/authSlice";
import Cookies from "js-cookie";

const rawBaseQuery = fetchBaseQuery({
  baseUrl: process.env.NEXT_PUBLIC_SERVER_URI,
  credentials: "include",
  prepareHeaders: (headers) => {
    const accessToken = Cookies.get("accessToken");
    const refreshToken = Cookies.get("refreshToken");
    const activeTenantId = Cookies.get("activeTenantId");

    if (accessToken) {
      headers.set("access-token", accessToken);
      headers.set("Authorization", `Bearer ${accessToken}`);
    }
    if (refreshToken) {
      headers.set("refresh-token", refreshToken);
    }
    if (activeTenantId && activeTenantId !== "all") {
      headers.set("x-tenant-id", activeTenantId);
    }
    return headers;
  },
});

const baseQueryWithReauth: BaseQueryFn<
  string | FetchArgs,
  unknown,
  FetchBaseQueryError
> = async (args, api, extraOptions) => {
  let result = await rawBaseQuery(args, api, extraOptions);

  if (result.error && result.error.status === 401) {
    const refreshToken = Cookies.get("refreshToken");
    if (refreshToken) {
      const refreshResult: any = await rawBaseQuery(
        { url: "refresh", method: "POST", body: { refreshToken } },
        api,
        extraOptions
      );

      if (refreshResult.data?.success) {
        Cookies.set("accessToken", refreshResult.data.accessToken);
        Cookies.set("refreshToken", refreshResult.data.refreshToken);
        api.dispatch(
          userLoggedIn({
            accessToken: refreshResult.data.accessToken,
            refreshToken: refreshResult.data.refreshToken,
            user: refreshResult.data.user,
          })
        );
        result = await rawBaseQuery(args, api, extraOptions);
      } else {
        Cookies.remove("accessToken");
        Cookies.remove("refreshToken");
        api.dispatch(userLoggedOut());
      }
    }
  }

  return result;
};

export const apiSlice = createApi({
  reducerPath: "api",
  tagTypes: ["Tenants", "Sessions", "AuditLogs", "ConnectedAccounts", "Users", "Courses"],
  baseQuery: baseQueryWithReauth,
  endpoints: (builder) => ({
    refreshToken: builder.query({
      query: () => ({
        url: "refresh",
        method: "GET",
      }),
    }),
    loadUser: builder.query({
      query: () => ({
        url: "me",
        method: "GET",
      }),
      async onQueryStarted(arg, { queryFulfilled, dispatch }) {
        try {
          const result = await queryFulfilled;
          dispatch(
            userLoggedIn({
              accessToken: Cookies.get("accessToken") || "",
              refreshToken: Cookies.get("refreshToken") || "",
              user: result.data.user,
            })
          );
        } catch {
          // User not logged in
        }
      },
    }),
  }),
});

export const { useRefreshTokenQuery, useLoadUserQuery } = apiSlice;
