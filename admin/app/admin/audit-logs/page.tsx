"use client";

import React, { useState } from "react";
import { motion } from "framer-motion";
import AdminShell from "@/app/components/Admin/AdminShell";
import { useGetAuditLogsQuery } from "@/redux/features/superAdmin/superAdminApi";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Download, Loader2, Search, ChevronLeft, ChevronRight } from "lucide-react";

export default function AuditLogsPage() {
  const [action, setAction] = useState("");
  const [status, setStatus] = useState("");
  const [actorEmail, setActorEmail] = useState("");
  const [page, setPage] = useState(1);

  const { data, isLoading } = useGetAuditLogsQuery({
    action: action || undefined,
    status: status || undefined,
    actorEmail: actorEmail || undefined,
    page,
    limit: 20,
  });

  const logs = data?.logs || [];
  const pagination = data?.pagination || { page: 1, pages: 1, total: 0 };

  const exportCsv = () => {
    const header = ["Timestamp", "Actor", "Role", "Action", "Resource", "Status", "IP"];
    const rows = logs.map((l: any) => [
      new Date(l.createdAt).toISOString(),
      l.actorEmail || "system",
      l.actorRole || "-",
      l.action,
      l.resource,
      l.status,
      l.ip,
    ]);
    const csv = [header, ...rows].map((r) => r.join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `audit-logs-page-${page}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <AdminShell
      title="Audit Logs"
      subtitle="Immutable security & compliance trail across tenants, auth, and orders"
      pageTitle="Audit Logs - Super Admin"
    >
      <div className="p-5 sm:p-6 max-w-7xl mx-auto space-y-5">
        <Card>
          <CardHeader className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <CardTitle>Event Stream ({pagination.total})</CardTitle>
              <CardDescription>
                Filter by action, actor email, or outcome status.
              </CardDescription>
            </div>
            <Button variant="outline" size="sm" onClick={exportCsv}>
              <Download className="h-3.5 w-3.5" />
              Export CSV
            </Button>
          </CardHeader>

          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="relative">
                <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                <Input
                  value={actorEmail}
                  onChange={(e) => {
                    setActorEmail(e.target.value);
                    setPage(1);
                  }}
                  placeholder="Filter by actor email..."
                  className="pl-9"
                />
              </div>

              <Input
                value={action}
                onChange={(e) => {
                  setAction(e.target.value);
                  setPage(1);
                }}
                placeholder="Filter action (e.g. auth.login, tenant)..."
              />

              <select
                value={status}
                onChange={(e) => {
                  setStatus(e.target.value);
                  setPage(1);
                }}
                className="flex h-9 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm dark:border-white/10 dark:bg-[#111622]"
              >
                <option value="">All Statuses</option>
                <option value="success">Success</option>
                <option value="failure">Failure</option>
                <option value="denied">Denied</option>
              </select>
            </div>

            {isLoading ? (
              <div className="flex items-center justify-center py-12 text-slate-500 text-xs">
                <Loader2 className="h-4 w-4 animate-spin mr-2" />
                Loading audit trail...
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-slate-200/80 dark:border-white/[0.08] text-slate-500">
                      <th className="py-2.5 pr-4 font-medium">Time</th>
                      <th className="py-2.5 pr-4 font-medium">Actor</th>
                      <th className="py-2.5 pr-4 font-medium">Action</th>
                      <th className="py-2.5 pr-4 font-medium">Resource</th>
                      <th className="py-2.5 pr-4 font-medium">Tenant</th>
                      <th className="py-2.5 pr-4 font-medium">IP</th>
                      <th className="py-2.5 text-right font-medium">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200/60 dark:divide-white/[0.06]">
                    {logs.map((log: any, idx: number) => (
                      <motion.tr
                        key={log._id}
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        transition={{ delay: Math.min(idx * 0.02, 0.2) }}
                      >
                        <td className="py-3 pr-4 whitespace-nowrap text-slate-500">
                          {new Date(log.createdAt).toLocaleString()}
                        </td>
                        <td className="py-3 pr-4">
                          <p className="font-medium">{log.actorEmail || "system"}</p>
                          <p className="text-[11px] text-slate-500">
                            {log.actorRole || "-"}
                          </p>
                        </td>
                        <td className="py-3 pr-4 font-mono">{log.action}</td>
                        <td className="py-3 pr-4">{log.resource}</td>
                        <td className="py-3 pr-4">
                          {log.tenantId?.name || "Global"}
                        </td>
                        <td className="py-3 pr-4 font-mono">{log.ip}</td>
                        <td className="py-3 text-right">
                          <Badge
                            variant={
                              log.status === "success"
                                ? "success"
                                : log.status === "denied"
                                ? "warning"
                                : "destructive"
                            }
                          >
                            {log.status}
                          </Badge>
                        </td>
                      </motion.tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {/* Pagination */}
            <div className="flex items-center justify-between pt-2 text-xs text-slate-500">
              <span>
                Page {pagination.page} of {Math.max(1, pagination.pages)}
              </span>
              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  disabled={page <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                >
                  <ChevronLeft className="h-3.5 w-3.5" />
                  Prev
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  disabled={page >= pagination.pages}
                  onClick={() => setPage((p) => p + 1)}
                >
                  Next
                  <ChevronRight className="h-3.5 w-3.5" />
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </AdminShell>
  );
}
