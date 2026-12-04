"use client";

import React, { useState } from "react";
import { motion } from "framer-motion";
import Cookies from "js-cookie";
import { toast } from "react-hot-toast";
import { useSelector } from "react-redux";
import AdminShell from "@/app/components/Admin/AdminShell";
import {
  useCreateTenantMutation,
  useGetSuperAdminOverviewQuery,
  useGetTenantsQuery,
  useUpdateTenantMutation,
} from "@/redux/features/superAdmin/superAdminApi";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Building2,
  CheckCircle2,
  Globe,
  Loader2,
  Plus,
  ShieldAlert,
  Users,
  BookOpen,
  Laptop,
  ArrowUpRight,
} from "lucide-react";

export default function TenantsPage() {
  const { user } = useSelector((state: any) => state.auth);
  const { data: overviewData } = useGetSuperAdminOverviewQuery();
  const { data: tenantsData, isLoading, refetch } = useGetTenantsQuery();
  const [createTenant, { isLoading: isCreating }] = useCreateTenantMutation();
  const [updateTenant] = useUpdateTenantMutation();

  const [createOpen, setCreateOpen] = useState(false);
  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [domain, setDomain] = useState("");
  const [plan, setPlan] = useState("pro");
  const [activeTenant, setActiveTenant] = useState<string>(
    Cookies.get("activeTenantId") || "all"
  );

  const isSuperAdmin = user?.role === "super_admin";
  const tenants = tenantsData?.tenants || [];
  const overview = overviewData?.overview || {};

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await createTenant({ name, slug, domain: domain || undefined, plan }).unwrap();
      toast.success("Tenant organization created");
      setCreateOpen(false);
      setName("");
      setSlug("");
      setDomain("");
      refetch();
    } catch (err: any) {
      toast.error(err?.data?.message || "Failed to create tenant");
    }
  };

  const handleToggleStatus = async (tenant: any) => {
    const nextStatus = tenant.status === "active" ? "suspended" : "active";
    try {
      await updateTenant({ id: tenant._id, status: nextStatus }).unwrap();
      toast.success(`Tenant ${nextStatus}`);
      refetch();
    } catch (err: any) {
      toast.error(err?.data?.message || "Update failed");
    }
  };

  const handleScopeTenant = (tenantId: string) => {
    if (tenantId === "all") {
      Cookies.remove("activeTenantId");
    } else {
      Cookies.set("activeTenantId", tenantId);
    }
    setActiveTenant(tenantId);
    toast.success(
      tenantId === "all"
        ? "Scoped console to All Tenants"
        : "Scoped console to selected tenant"
    );
    window.location.reload();
  };

  return (
    <AdminShell
      title="Tenants & RBAC"
      subtitle="Multi-tenant organization isolation, quotas, and platform scope"
      pageTitle="Tenants & RBAC - Super Admin"
    >
      <div className="p-5 sm:p-6 space-y-6 max-w-7xl mx-auto">
        {/* Top KPI Strip */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            {
              label: "Total Tenants",
              value: overview.totalTenants ?? tenants.length,
              sub: `${overview.activeTenants ?? 0} active`,
              icon: Building2,
            },
            {
              label: "Scoped Users",
              value: overview.totalUsers ?? 0,
              sub: "Across active boundary",
              icon: Users,
            },
            {
              label: "Active Sessions",
              value: overview.activeSessions ?? 0,
              sub: "Authenticated devices",
              icon: Laptop,
            },
            {
              label: "Failed Auth (24h)",
              value: overview.failedAuth24h ?? 0,
              sub: "Denied or invalid attempts",
              icon: ShieldAlert,
            },
          ].map((stat, idx) => {
            const Icon = stat.icon;
            return (
              <motion.div
                key={stat.label}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: idx * 0.05 }}
              >
                <Card className="p-5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                      {stat.label}
                    </span>
                    <div className="h-8 w-8 rounded-lg bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 flex items-center justify-center">
                      <Icon className="h-4 w-4" />
                    </div>
                  </div>
                  <p className="mt-2 text-2xl font-semibold tabular-nums">
                    {stat.value}
                  </p>
                  <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
                    {stat.sub}
                  </p>
                </Card>
              </motion.div>
            );
          })}
        </div>

        {/* Action Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Badge variant="indigo">Role: {user?.role}</Badge>
            {isSuperAdmin && activeTenant !== "all" && (
              <Button
                variant="outline"
                size="sm"
                onClick={() => handleScopeTenant("all")}
              >
                Reset to Global Scope
              </Button>
            )}
          </div>

          {isSuperAdmin && (
            <Button variant="primary" size="sm" onClick={() => setCreateOpen(true)}>
              <Plus className="h-4 w-4" />
              New Tenant
            </Button>
          )}
        </div>

        {/* Tenants Grid */}
        {isLoading ? (
          <div className="flex items-center justify-center py-16 text-slate-500">
            <Loader2 className="h-5 w-5 animate-spin mr-2" />
            Loading organizations...
          </div>
        ) : tenants.length === 0 ? (
          <Card className="p-10 text-center border-dashed">
            <Building2 className="h-8 w-8 mx-auto text-slate-400" />
            <p className="mt-3 text-sm font-medium">No tenant organizations yet</p>
            <p className="mt-1 text-xs text-slate-500">
              Create your first tenant to enforce isolated courses, users, and audit trails.
            </p>
          </Card>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {tenants.map((tenant: any, idx: number) => {
              const isScoped = activeTenant === tenant._id;
              return (
                <motion.div
                  key={tenant._id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: idx * 0.04 }}
                >
                  <Card
                    className={`h-full flex flex-col justify-between transition-all ${
                      isScoped ? "ring-2 ring-indigo-500" : ""
                    }`}
                  >
                    <CardHeader className="pb-3">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <CardTitle className="flex items-center gap-2">
                            {tenant.name}
                          </CardTitle>
                          <CardDescription className="mt-1 font-mono text-[11px]">
                            /{tenant.slug}
                          </CardDescription>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <Badge
                            variant={
                              tenant.status === "active" ? "success" : "destructive"
                            }
                          >
                            {tenant.status}
                          </Badge>
                          <Badge variant="default">{tenant.plan}</Badge>
                        </div>
                      </div>
                    </CardHeader>

                    <CardContent className="space-y-4">
                      {tenant.domain && (
                        <div className="flex items-center gap-1.5 text-xs text-slate-500">
                          <Globe className="h-3.5 w-3.5" />
                          {tenant.domain}
                        </div>
                      )}

                      <div className="grid grid-cols-3 gap-2 rounded-lg border border-slate-200/70 dark:border-white/[0.06] bg-slate-50/70 dark:bg-white/[0.02] p-3 text-center">
                        <div>
                          <p className="text-sm font-semibold tabular-nums">
                            {tenant.stats?.userCount ?? 0}
                          </p>
                          <p className="text-[11px] text-slate-500 flex items-center justify-center gap-1">
                            <Users className="h-3 w-3" /> Users
                          </p>
                        </div>
                        <div>
                          <p className="text-sm font-semibold tabular-nums">
                            {tenant.stats?.courseCount ?? 0}
                          </p>
                          <p className="text-[11px] text-slate-500 flex items-center justify-center gap-1">
                            <BookOpen className="h-3 w-3" /> Courses
                          </p>
                        </div>
                        <div>
                          <p className="text-sm font-semibold tabular-nums">
                            {tenant.stats?.activeSessionCount ?? 0}
                          </p>
                          <p className="text-[11px] text-slate-500 flex items-center justify-center gap-1">
                            <Laptop className="h-3 w-3" /> Devices
                          </p>
                        </div>
                      </div>

                      {isSuperAdmin && (
                        <div className="flex items-center gap-2 pt-1">
                          <Button
                            variant={isScoped ? "subtle" : "outline"}
                            size="sm"
                            className="flex-1"
                            onClick={() => handleScopeTenant(tenant._id)}
                          >
                            {isScoped ? (
                              <>
                                <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" />
                                Scoped
                              </>
                            ) : (
                              <>
                                Scope Console
                                <ArrowUpRight className="h-3.5 w-3.5" />
                              </>
                            )}
                          </Button>
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => handleToggleStatus(tenant)}
                          >
                            {tenant.status === "active" ? "Suspend" : "Activate"}
                          </Button>
                        </div>
                      )}
                    </CardContent>
                  </Card>
                </motion.div>
              );
            })}
          </div>
        )}
      </div>

      {/* Create Tenant Dialog */}
      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Create Tenant Organization</DialogTitle>
            <DialogDescription>
              Provision an isolated workspace with its own users, courses, and audit logs.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleCreate} className="space-y-4">
            <div className="space-y-1.5">
              <label className="text-xs font-medium">Organization Name</label>
              <Input
                required
                value={name}
                onChange={(e) => {
                  setName(e.target.value);
                  if (!slug) {
                    setSlug(
                      e.target.value
                        .toLowerCase()
                        .replace(/[^a-z0-9]+/g, "-")
                        .replace(/(^-|-$)/g, "")
                    );
                  }
                }}
                placeholder="Acme Engineering"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-medium">Slug</label>
              <Input
                required
                value={slug}
                onChange={(e) => setSlug(e.target.value)}
                placeholder="acme-engineering"
                className="font-mono"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-medium">Custom Domain (optional)</label>
              <Input
                value={domain}
                onChange={(e) => setDomain(e.target.value)}
                placeholder="learn.acme.com"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-medium">Plan</label>
              <select
                value={plan}
                onChange={(e) => setPlan(e.target.value)}
                className="flex h-9 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm dark:border-white/10 dark:bg-[#111622]"
              >
                <option value="starter">Starter</option>
                <option value="pro">Pro</option>
                <option value="enterprise">Enterprise</option>
              </select>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setCreateOpen(false)}
              >
                Cancel
              </Button>
              <Button type="submit" variant="primary" disabled={isCreating}>
                {isCreating && <Loader2 className="h-4 w-4 animate-spin" />}
                Create Tenant
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </AdminShell>
  );
}
