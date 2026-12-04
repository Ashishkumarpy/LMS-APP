"use client";

import React from "react";
import { motion } from "framer-motion";
import { toast } from "react-hot-toast";
import { format } from "timeago.js";
import AdminShell from "@/app/components/Admin/AdminShell";
import {
  useAdminRevokeSessionMutation,
  useGetAdminSessionsQuery,
  useGetConnectedAccountsQuery,
  useGetMyHistoryQuery,
  useGetMySessionsQuery,
  useRevokeMySessionMutation,
  useRevokeOtherSessionsMutation,
  useUnlinkConnectedAccountMutation,
} from "@/redux/features/superAdmin/superAdminApi";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { FaGithub } from "react-icons/fa";
import {
  History,
  KeyRound,
  Laptop,
  LogOut,
  Monitor,
  ShieldCheck,
  Smartphone,
  Tablet,
  Trash2,
  Unlink,
} from "lucide-react";

function DeviceIcon({ type }: { type?: string }) {
  if (type === "mobile") return <Smartphone className="h-4 w-4" />;
  if (type === "tablet") return <Tablet className="h-4 w-4" />;
  return <Monitor className="h-4 w-4" />;
}

export default function SecurityPage() {
  const { data: mySessionsData, refetch: refetchMySessions } = useGetMySessionsQuery();
  const { data: adminSessionsData, refetch: refetchAdminSessions } =
    useGetAdminSessionsQuery();
  const { data: connectedData, refetch: refetchConnected } =
    useGetConnectedAccountsQuery();
  const { data: historyData } = useGetMyHistoryQuery();

  const [revokeMySession] = useRevokeMySessionMutation();
  const [revokeOtherSessions] = useRevokeOtherSessionsMutation();
  const [adminRevokeSession] = useAdminRevokeSessionMutation();
  const [unlinkAccount] = useUnlinkConnectedAccountMutation();

  const mySessions = mySessionsData?.sessions || [];
  const adminSessions = adminSessionsData?.sessions || [];
  const connectedAccounts = connectedData?.connectedAccounts || [];
  const history = historyData?.history || [];

  const handleRevokeMine = async (sessionId: string) => {
    try {
      await revokeMySession(sessionId).unwrap();
      toast.success("Device session revoked");
      refetchMySessions();
      refetchAdminSessions();
    } catch (err: any) {
      toast.error(err?.data?.message || "Failed to revoke session");
    }
  };

  const handleRevokeOthers = async () => {
    try {
      const res: any = await revokeOtherSessions().unwrap();
      toast.success(res?.message || "Other devices signed out");
      refetchMySessions();
      refetchAdminSessions();
    } catch (err: any) {
      toast.error(err?.data?.message || "Failed to revoke sessions");
    }
  };

  const handleAdminRevoke = async (sessionId: string) => {
    try {
      await adminRevokeSession(sessionId).unwrap();
      toast.success("Session terminated by administrator");
      refetchAdminSessions();
      refetchMySessions();
    } catch (err: any) {
      toast.error(err?.data?.message || "Failed to revoke session");
    }
  };

  const handleUnlink = async (provider: string) => {
    try {
      await unlinkAccount(provider).unwrap();
      toast.success(`${provider} unlinked`);
      refetchConnected();
    } catch (err: any) {
      toast.error(err?.data?.message || "Cannot unlink provider");
    }
  };

  return (
    <AdminShell
      title="Devices & Connected Accounts"
      subtitle="Manage active sessions, OAuth providers, and account security history"
      pageTitle="Security & Devices - Super Admin"
    >
      <div className="p-5 sm:p-6 max-w-7xl mx-auto space-y-6">
        <Tabs defaultValue="my-devices">
          <TabsList className="flex-wrap h-auto">
            <TabsTrigger value="my-devices">
              <Laptop className="h-3.5 w-3.5" />
              My Active Devices ({mySessions.filter((s: any) => !s.isRevoked).length})
            </TabsTrigger>
            <TabsTrigger value="org-devices">
              <ShieldCheck className="h-3.5 w-3.5" />
              All Tenant Devices ({adminSessions.length})
            </TabsTrigger>
            <TabsTrigger value="connected">
              <KeyRound className="h-3.5 w-3.5" />
              Connected Accounts ({connectedAccounts.length})
            </TabsTrigger>
            <TabsTrigger value="history">
              <History className="h-3.5 w-3.5" />
              Activity History
            </TabsTrigger>
          </TabsList>

          {/* My Active Devices */}
          <TabsContent value="my-devices" className="space-y-4">
            <div className="flex items-center justify-between">
              <p className="text-xs text-slate-500">
                Every signed-in browser or mobile app maintains a revocable refresh session.
              </p>
              <Button variant="outline" size="sm" onClick={handleRevokeOthers}>
                <LogOut className="h-3.5 w-3.5" />
                Sign out other devices
              </Button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {mySessions.map((session: any, idx: number) => (
                <motion.div
                  key={session.sessionId}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: idx * 0.04 }}
                >
                  <Card className="p-4 flex items-start justify-between gap-4">
                    <div className="flex items-start gap-3">
                      <div className="h-10 w-10 rounded-lg bg-slate-100 dark:bg-white/[0.06] flex items-center justify-center text-slate-700 dark:text-slate-200 shrink-0">
                        <DeviceIcon type={session.deviceType} />
                      </div>
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <p className="text-sm font-semibold">{session.deviceName}</p>
                          {session.isCurrent && (
                            <Badge variant="success">Current device</Badge>
                          )}
                          {session.isRevoked && (
                            <Badge variant="destructive">Revoked</Badge>
                          )}
                          <Badge variant="indigo">{session.provider}</Badge>
                        </div>
                        <p className="text-xs text-slate-500 font-mono">
                          IP: {session.ip}
                        </p>
                        <p className="text-[11px] text-slate-400">
                          Last active {format(session.lastActiveAt)}
                        </p>
                      </div>
                    </div>

                    {!session.isRevoked && (
                      <Button
                        variant="ghost"
                        size="sm"
                        className="text-rose-600 hover:text-rose-700"
                        onClick={() => handleRevokeMine(session.sessionId)}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    )}
                  </Card>
                </motion.div>
              ))}
            </div>
          </TabsContent>

          {/* All Tenant Devices (Super Admin / Admin) */}
          <TabsContent value="org-devices">
            <Card>
              <CardHeader>
                <CardTitle>Active Fleet Sessions</CardTitle>
                <CardDescription>
                  Live sessions across your scoped tenant (or all tenants for Super Admin).
                </CardDescription>
              </CardHeader>
              <CardContent className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-slate-200/80 dark:border-white/[0.08] text-slate-500">
                      <th className="py-2.5 pr-4 font-medium">User</th>
                      <th className="py-2.5 pr-4 font-medium">Device</th>
                      <th className="py-2.5 pr-4 font-medium">Provider</th>
                      <th className="py-2.5 pr-4 font-medium">IP</th>
                      <th className="py-2.5 pr-4 font-medium">Last Active</th>
                      <th className="py-2.5 text-right font-medium">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200/60 dark:divide-white/[0.06]">
                    {adminSessions.map((s: any) => (
                      <tr key={s.sessionId}>
                        <td className="py-3 pr-4">
                          <p className="font-medium">{s.userId?.name || "Unknown"}</p>
                          <p className="text-[11px] text-slate-500">
                            {s.userId?.email}
                          </p>
                        </td>
                        <td className="py-3 pr-4">
                          <span className="inline-flex items-center gap-1.5">
                            <DeviceIcon type={s.deviceType} />
                            {s.deviceName}
                          </span>
                        </td>
                        <td className="py-3 pr-4">
                          <Badge variant="indigo">{s.provider}</Badge>
                        </td>
                        <td className="py-3 pr-4 font-mono">{s.ip}</td>
                        <td className="py-3 pr-4 text-slate-500">
                          {format(s.lastActiveAt)}
                        </td>
                        <td className="py-3 text-right">
                          <Button
                            variant="destructive"
                            size="sm"
                            onClick={() => handleAdminRevoke(s.sessionId)}
                          >
                            Revoke
                          </Button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Connected Accounts */}
          <TabsContent value="connected">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {connectedAccounts.length === 0 ? (
                <Card className="p-6 col-span-full text-center text-xs text-slate-500">
                  No connected accounts recorded yet. Sign in with Google, GitHub, or email.
                </Card>
              ) : (
                connectedAccounts.map((acc: any) => (
                  <Card key={acc.provider} className="p-5 space-y-4">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2.5">
                        <div className="h-9 w-9 rounded-lg bg-slate-100 dark:bg-white/[0.06] flex items-center justify-center">
                          {acc.provider === "github" ? (
                            <FaGithub className="h-4 w-4" />
                          ) : (
                            <KeyRound className="h-4 w-4" />
                          )}
                        </div>
                        <div>
                          <p className="text-sm font-semibold capitalize">
                            {acc.provider}
                          </p>
                          <p className="text-[11px] text-slate-500">{acc.email}</p>
                        </div>
                      </div>
                      <Badge variant="success">Connected</Badge>
                    </div>

                    <div className="text-[11px] text-slate-500 space-y-1">
                      <p>Linked: {format(acc.linkedAt)}</p>
                      {acc.lastUsedAt && <p>Last used: {format(acc.lastUsedAt)}</p>}
                    </div>

                    {acc.provider !== "credentials" && (
                      <Button
                        variant="outline"
                        size="sm"
                        className="w-full"
                        onClick={() => handleUnlink(acc.provider)}
                      >
                        <Unlink className="h-3.5 w-3.5" />
                        Unlink {acc.provider}
                      </Button>
                    )}
                  </Card>
                ))
              )}
            </div>
          </TabsContent>

          {/* Activity History */}
          <TabsContent value="history">
            <Card>
              <CardHeader>
                <CardTitle>Account Activity History</CardTitle>
                <CardDescription>
                  Recent authentication, session, and profile events for your account.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-2.5">
                {history.map((item: any) => (
                  <div
                    key={item._id}
                    className="flex items-center justify-between rounded-lg border border-slate-200/70 dark:border-white/[0.06] px-4 py-2.5 text-xs"
                  >
                    <div className="space-y-0.5">
                      <p className="font-mono font-medium">{item.action}</p>
                      <p className="text-[11px] text-slate-500">
                        IP: {item.ip} • {new Date(item.createdAt).toLocaleString()}
                      </p>
                    </div>
                    <Badge
                      variant={
                        item.status === "success"
                          ? "success"
                          : item.status === "denied"
                          ? "warning"
                          : "destructive"
                      }
                    >
                      {item.status}
                    </Badge>
                  </div>
                ))}
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </AdminShell>
  );
}
