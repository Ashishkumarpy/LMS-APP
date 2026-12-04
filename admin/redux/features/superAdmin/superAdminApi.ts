import { apiSlice } from "../api/apiSlice";

export const superAdminApi = apiSlice.injectEndpoints({
  endpoints: (builder) => ({
    getSuperAdminOverview: builder.query<any, void>({
      query: () => ({
        url: "super-admin/overview",
        method: "GET",
      }),
      providesTags: ["Tenants", "Sessions", "AuditLogs"],
    }),
    getTenants: builder.query<any, void>({
      query: () => ({
        url: "super-admin/tenants",
        method: "GET",
      }),
      providesTags: ["Tenants"],
    }),
    createTenant: builder.mutation<
      any,
      { name: string; slug: string; domain?: string; plan?: string }
    >({
      query: (body) => ({
        url: "super-admin/tenants",
        method: "POST",
        body,
      }),
      invalidatesTags: ["Tenants"],
    }),
    updateTenant: builder.mutation<
      any,
      { id: string; status?: string; plan?: string; name?: string; settings?: any }
    >({
      query: ({ id, ...body }) => ({
        url: `super-admin/tenants/${id}`,
        method: "PATCH",
        body,
      }),
      invalidatesTags: ["Tenants"],
    }),
    getAuditLogs: builder.query<
      any,
      {
        action?: string;
        status?: string;
        actorEmail?: string;
        page?: number;
        limit?: number;
      } | void
    >({
      query: (params) => {
        const search = new URLSearchParams();
        if (params?.action) search.set("action", params.action);
        if (params?.status) search.set("status", params.status);
        if (params?.actorEmail) search.set("actorEmail", params.actorEmail);
        if (params?.page) search.set("page", String(params.page));
        if (params?.limit) search.set("limit", String(params.limit));
        const qs = search.toString();
        return {
          url: `super-admin/audit-logs${qs ? `?${qs}` : ""}`,
          method: "GET",
        };
      },
      providesTags: ["AuditLogs"],
    }),
    getAdminSessions: builder.query<any, { includeRevoked?: boolean } | void>({
      query: (params) => ({
        url: `super-admin/sessions${
          params?.includeRevoked ? "?includeRevoked=true" : ""
        }`,
        method: "GET",
      }),
      providesTags: ["Sessions"],
    }),
    adminRevokeSession: builder.mutation<any, string>({
      query: (sessionId) => ({
        url: `super-admin/sessions/${sessionId}`,
        method: "DELETE",
      }),
      invalidatesTags: ["Sessions", "AuditLogs"],
    }),
    getMySessions: builder.query<any, void>({
      query: () => ({
        url: "auth/sessions",
        method: "GET",
      }),
      providesTags: ["Sessions"],
    }),
    revokeMySession: builder.mutation<any, string>({
      query: (sessionId) => ({
        url: `auth/sessions/${sessionId}`,
        method: "DELETE",
      }),
      invalidatesTags: ["Sessions", "AuditLogs"],
    }),
    revokeOtherSessions: builder.mutation<any, void>({
      query: () => ({
        url: "auth/sessions",
        method: "DELETE",
      }),
      invalidatesTags: ["Sessions", "AuditLogs"],
    }),
    getConnectedAccounts: builder.query<any, void>({
      query: () => ({
        url: "auth/connected-accounts",
        method: "GET",
      }),
      providesTags: ["ConnectedAccounts"],
    }),
    linkConnectedAccount: builder.mutation<
      any,
      { provider: "google" | "github"; idToken?: string; accessToken?: string }
    >({
      query: (body) => ({
        url: "auth/connected-accounts/link",
        method: "POST",
        body,
      }),
      invalidatesTags: ["ConnectedAccounts", "AuditLogs"],
    }),
    unlinkConnectedAccount: builder.mutation<any, string>({
      query: (provider) => ({
        url: `auth/connected-accounts/${provider}`,
        method: "DELETE",
      }),
      invalidatesTags: ["ConnectedAccounts", "AuditLogs"],
    }),
    getMyHistory: builder.query<any, void>({
      query: () => ({
        url: "auth/history",
        method: "GET",
      }),
      providesTags: ["AuditLogs"],
    }),
  }),
});

export const {
  useGetSuperAdminOverviewQuery,
  useGetTenantsQuery,
  useCreateTenantMutation,
  useUpdateTenantMutation,
  useGetAuditLogsQuery,
  useGetAdminSessionsQuery,
  useAdminRevokeSessionMutation,
  useGetMySessionsQuery,
  useRevokeMySessionMutation,
  useRevokeOtherSessionsMutation,
  useGetConnectedAccountsQuery,
  useLinkConnectedAccountMutation,
  useUnlinkConnectedAccountMutation,
  useGetMyHistoryQuery,
} = superAdminApi;
