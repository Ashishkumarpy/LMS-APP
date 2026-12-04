"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import { useSelector } from "react-redux";
import {
  ArrowRight,
  BookOpen,
  Building2,
  CheckCircle2,
  ChevronDown,
  Globe2,
  Layers,
  Lock,
  PlayCircle,
  Search,
  ShieldCheck,
  Sparkles,
  Star,
  Users,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { ThemeSwitcher } from "./utils/ThemeSwitcher";
import { AuthModal } from "./components/Auth/AuthModal";
import { useGetUsersAllCoursesQuery } from "@/redux/features/courses/coursesApi";
import { useGetHeroDataQuery } from "@/redux/features/layout/layoutApi";
import { useLazyLogOutQuery } from "@/redux/features/auth/authApi";

const SECURITY_PILLARS = [
  {
    icon: Building2,
    title: "Multi-Tenant Isolation",
    desc: "Strict organization-level data boundaries across courses, learners, orders, and analytics.",
  },
  {
    icon: Lock,
    title: "RBAC & OAuth Verification",
    desc: "Granular roles (Super Admin, Tenant Admin, Instructor, Learner) with verified Google & GitHub OAuth.",
  },
  {
    icon: ShieldCheck,
    title: "Active Device Control",
    desc: "Real-time session tracking with IP, OS/browser fingerprinting, and instant remote revocation.",
  },
  {
    icon: Layers,
    title: "Immutable Audit Trail",
    desc: "Every sign-in, role change, tenant update, and order is logged with actor, IP, and status.",
  },
];

const DEFAULT_FAQS = [
  {
    question: "How does multi-tenant isolation work?",
    answer:
      "Each organization operates inside its own scoped tenant boundary. Tenant Admins only see their users, courses, and audit logs, while Super Admins can govern all tenants from a unified console.",
  },
  {
    question: "Can learners sign in with Google or GitHub?",
    answer:
      "Yes. Both Google and GitHub OAuth tokens are verified server-side, linked to Connected Accounts, and tracked per active device session.",
  },
  {
    question: "How are active devices and sessions managed?",
    answer:
      "Every login creates a tracked session with device metadata and hashed refresh-token rotation. Users and administrators can revoke individual devices or all other sessions instantly.",
  },
];

export default function HomePage() {
  const { user } = useSelector((state: any) => state.auth);
  const { data: coursesData } = useGetUsersAllCoursesQuery({});
  const { data: faqData } = useGetHeroDataQuery("FAQ");
  const [triggerLogout] = useLazyLogOutQuery();

  const [authOpen, setAuthOpen] = useState(false);
  const [authTab, setAuthTab] = useState<"login" | "register">("login");
  const [selectedCategory, setSelectedCategory] = useState("All");
  const [searchQuery, setSearchQuery] = useState("");
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  const courses: any[] = coursesData?.courses || [];
  const faqs: Array<{ question: string; answer: string }> =
    faqData?.layout?.faq?.length ? faqData.layout.faq : DEFAULT_FAQS;

  const categories = useMemo(() => {
    const set = new Set<string>(["All"]);
    courses.forEach((c) => {
      if (c.categories) set.add(c.categories);
    });
    return Array.from(set);
  }, [courses]);

  const filteredCourses = useMemo(() => {
    return courses.filter((c) => {
      const matchCat =
        selectedCategory === "All" || c.categories === selectedCategory;
      const matchSearch =
        !searchQuery ||
        c.name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        c.tags?.toLowerCase().includes(searchQuery.toLowerCase());
      return matchCat && matchSearch;
    });
  }, [courses, selectedCategory, searchQuery]);

  const isConsoleUser =
    user &&
    ["admin", "tenant_admin", "super_admin", "instructor"].includes(user.role);

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 dark:bg-[#090d16] dark:text-slate-100">
      {/* Navigation */}
      <header className="sticky top-0 z-40 border-b border-slate-200/80 bg-white/80 backdrop-blur-xl dark:border-white/[0.08] dark:bg-[#090d16]/80">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <Link href="/" className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-600 text-sm font-bold text-white shadow-sm shadow-indigo-600/30">
              A
            </div>
            <span className="font-Poppins text-base font-semibold tracking-tight">
              Academy
            </span>
            <Badge variant="indigo" className="hidden sm:inline-flex">
              Enterprise LMS
            </Badge>
          </Link>

          <nav className="hidden md:flex items-center gap-7 text-sm text-slate-600 dark:text-slate-300">
            <a href="#courses" className="hover:text-slate-950 dark:hover:text-white transition-colors">
              Courses
            </a>
            <a href="#architecture" className="hover:text-slate-950 dark:hover:text-white transition-colors">
              Architecture
            </a>
            <a href="#faq" className="hover:text-slate-950 dark:hover:text-white transition-colors">
              FAQ
            </a>
          </nav>

          <div className="flex items-center gap-2.5">
            <ThemeSwitcher />
            {user ? (
              <>
                {isConsoleUser && (
                  <Link href="/admin">
                    <Button variant="primary" size="sm">
                      Super Admin Console
                      <ArrowRight className="h-3.5 w-3.5" />
                    </Button>
                  </Link>
                )}
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => triggerLogout(undefined)}
                >
                  Sign out
                </Button>
              </>
            ) : (
              <>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    setAuthTab("login");
                    setAuthOpen(true);
                  }}
                >
                  Sign in
                </Button>
                <Button
                  variant="primary"
                  size="sm"
                  onClick={() => {
                    setAuthTab("register");
                    setAuthOpen(true);
                  }}
                >
                  Get started
                </Button>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="relative overflow-hidden border-b border-slate-200/80 dark:border-white/[0.06]">
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top,rgba(79,70,229,0.12),transparent_60%)]" />
        <div className="mx-auto grid max-w-7xl grid-cols-1 items-center gap-12 px-4 py-16 sm:px-6 lg:grid-cols-12 lg:py-24 lg:px-8">
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, ease: "easeOut" }}
            className="lg:col-span-7 space-y-6"
          >
            <div className="inline-flex items-center gap-2 rounded-full border border-indigo-500/20 bg-indigo-500/10 px-3 py-1 text-xs font-medium text-indigo-700 dark:text-indigo-300">
              <Sparkles className="h-3.5 w-3.5" />
              Multi-Tenant Learning Infrastructure & Control Plane
            </div>

            <h1 className="font-Poppins text-4xl font-semibold tracking-tight text-slate-950 sm:text-5xl lg:text-[54px] lg:leading-[1.08] dark:text-white">
              Deliver courses at scale with{" "}
              <span className="text-indigo-600 dark:text-indigo-400">
                enterprise governance
              </span>
              .
            </h1>

            <p className="max-w-xl text-base leading-relaxed text-slate-600 dark:text-slate-400 sm:text-lg">
              A unified learning platform combining DRM-protected video courses,
              verified Google & GitHub SSO, tenant-isolated RBAC, active device
              controls, and real-time audit trails.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <a href="#courses">
                <Button variant="primary" size="lg">
                  Explore Catalog
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </a>
              {isConsoleUser ? (
                <Link href="/admin">
                  <Button variant="outline" size="lg">
                    Open Super Admin
                  </Button>
                </Link>
              ) : (
                <Button
                  variant="outline"
                  size="lg"
                  onClick={() => {
                    setAuthTab("login");
                    setAuthOpen(true);
                  }}
                >
                  Admin & Learner Sign In
                </Button>
              )}
            </div>

            <div className="grid grid-cols-3 gap-6 border-t border-slate-200/80 pt-6 dark:border-white/[0.08]">
              <div>
                <p className="text-2xl font-semibold tabular-nums">
                  {courses.length > 0 ? `${courses.length}+` : "24+"}
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Published Courses
                </p>
              </div>
              <div>
                <p className="text-2xl font-semibold tabular-nums">99.9%</p>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Tenant Isolation
                </p>
              </div>
              <div>
                <p className="text-2xl font-semibold tabular-nums">SOC-Ready</p>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Audit & Device Logs
                </p>
              </div>
            </div>
          </motion.div>

          {/* Right Live Console Preview Card */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, delay: 0.1 }}
            className="lg:col-span-5"
          >
            <Card className="overflow-hidden border-slate-200/90 shadow-xl shadow-slate-900/5 dark:border-white/10 dark:bg-[#0f1523]">
              <div className="flex items-center justify-between border-b border-slate-200/80 bg-slate-100/70 px-4 py-3 dark:border-white/[0.07] dark:bg-white/[0.03]">
                <div className="flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-full bg-rose-400/80" />
                  <span className="h-2.5 w-2.5 rounded-full bg-amber-400/80" />
                  <span className="h-2.5 w-2.5 rounded-full bg-emerald-400/80" />
                </div>
                <span className="text-[11px] font-mono text-slate-500 dark:text-slate-400">
                  control-plane / security
                </span>
              </div>
              <CardContent className="space-y-4 p-5">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      Active Security Posture
                    </p>
                    <p className="text-lg font-semibold">Zero-Trust RBAC</p>
                  </div>
                  <Badge variant="success">Verified</Badge>
                </div>

                <div className="space-y-2.5">
                  {[
                    {
                      label: "JWT Signature Verification",
                      meta: "HS256 + Session Revocation",
                    },
                    {
                      label: "OAuth Providers",
                      meta: "Google & GitHub Token Exchange",
                    },
                    {
                      label: "Tenant Boundary Guard",
                      meta: "Org-scoped Queries & Headers",
                    },
                    {
                      label: "Audit & Device Telemetry",
                      meta: "IP, OS/Browser, Action Trail",
                    },
                  ].map((row, idx) => (
                    <motion.div
                      key={row.label}
                      initial={{ opacity: 0, x: -8 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: 0.25 + idx * 0.08 }}
                      className="flex items-center justify-between rounded-lg border border-slate-200/70 bg-slate-50/70 px-3 py-2.5 dark:border-white/[0.06] dark:bg-white/[0.02]"
                    >
                      <div className="flex items-center gap-2.5">
                        <CheckCircle2 className="h-4 w-4 text-emerald-500 shrink-0" />
                        <div>
                          <p className="text-xs font-medium">{row.label}</p>
                          <p className="text-[11px] text-slate-500 dark:text-slate-400">
                            {row.meta}
                          </p>
                        </div>
                      </div>
                    </motion.div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </motion.div>
        </div>
      </section>

      {/* Course Catalog */}
      <section id="courses" className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
              Curriculum
            </p>
            <h2 className="mt-1 font-Poppins text-2xl font-semibold tracking-tight sm:text-3xl">
              Featured Courses
            </h2>
          </div>

          <div className="relative w-full sm:w-72">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
            <Input
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search courses..."
              className="pl-9"
            />
          </div>
        </div>

        {/* Animated Category Pills */}
        <div className="mt-6 flex flex-wrap gap-2">
          {categories.map((cat) => {
            const active = selectedCategory === cat;
            return (
              <button
                key={cat}
                onClick={() => setSelectedCategory(cat)}
                className={`relative rounded-full px-4 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                  active
                    ? "text-white"
                    : "text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="courseCategoryPill"
                    transition={{ type: "spring", stiffness: 380, damping: 30 }}
                    className="absolute inset-0 rounded-full bg-indigo-600"
                  />
                )}
                <span className="relative z-10">{cat}</span>
              </button>
            );
          })}
        </div>

        {filteredCourses.length === 0 ? (
          <Card className="mt-8 border-dashed p-10 text-center">
            <BookOpen className="mx-auto h-8 w-8 text-slate-400" />
            <p className="mt-3 text-sm font-medium">No courses match your filter</p>
            <p className="mt-1 text-xs text-slate-500">
              Sign in as an administrator to publish courses from the console.
            </p>
          </Card>
        ) : (
          <div className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {filteredCourses.map((course, idx) => (
              <motion.div
                key={course._id}
                initial={{ opacity: 0, y: 12 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: "-40px" }}
                transition={{ duration: 0.25, delay: Math.min(idx * 0.05, 0.25) }}
              >
                <Card className="group h-full overflow-hidden transition-all duration-200 hover:-translate-y-0.5 hover:shadow-lg dark:hover:border-white/20">
                  <div className="relative aspect-video w-full overflow-hidden bg-slate-200 dark:bg-slate-800">
                    {course.thumbnail?.url ? (
                      <img
                        src={course.thumbnail.url}
                        alt={course.name}
                        className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                      />
                    ) : (
                      <div className="flex h-full items-center justify-center text-slate-400">
                        <PlayCircle className="h-10 w-10" />
                      </div>
                    )}
                    <Badge className="absolute left-3 top-3 bg-white/90 text-slate-900 backdrop-blur dark:bg-slate-950/80 dark:text-white">
                      {course.level || "All Levels"}
                    </Badge>
                  </div>
                  <CardContent className="flex flex-col justify-between p-5 space-y-4">
                    <div>
                      <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                        <span>{course.categories || "General"}</span>
                        <span className="inline-flex items-center gap-1 text-amber-500 font-medium">
                          <Star className="h-3.5 w-3.5 fill-amber-500" />
                          {(course.ratings || 0).toFixed(1)}
                        </span>
                      </div>
                      <h3 className="mt-1.5 line-clamp-2 text-base font-semibold tracking-tight">
                        {course.name}
                      </h3>
                    </div>

                    <div className="flex items-center justify-between border-t border-slate-200/70 pt-3 dark:border-white/[0.06]">
                      <div className="flex items-baseline gap-2">
                        <span className="text-lg font-semibold tabular-nums">
                          {course.price === 0 ? "Free" : `£${course.price}`}
                        </span>
                        {course.estimatedPrice > course.price && (
                          <span className="text-xs text-slate-400 line-through">
                            £{course.estimatedPrice}
                          </span>
                        )}
                      </div>
                      <span className="inline-flex items-center gap-1 text-xs text-slate-500">
                        <Users className="h-3.5 w-3.5" />
                        {course.purchased || 0}
                      </span>
                    </div>
                  </CardContent>
                </Card>
              </motion.div>
            ))}
          </div>
        )}
      </section>

      {/* Architecture & Security */}
      <section
        id="architecture"
        className="border-y border-slate-200/80 bg-white py-16 dark:border-white/[0.06] dark:bg-[#0c111d]"
      >
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
              Platform Security
            </p>
            <h2 className="mt-1 font-Poppins text-2xl font-semibold tracking-tight sm:text-3xl">
              Built for multi-organization governance
            </h2>
            <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
              Every API route, WebSocket room, and admin view enforces strict
              tenant boundaries, role permissions, and session auditing.
            </p>
          </div>

          <div className="mt-10 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {SECURITY_PILLARS.map((item, i) => {
              const Icon = item.icon;
              return (
                <motion.div
                  key={item.title}
                  initial={{ opacity: 0, y: 12 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ delay: i * 0.06 }}
                >
                  <Card className="h-full p-5">
                    <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-indigo-500/10 text-indigo-600 dark:text-indigo-400">
                      <Icon className="h-5 w-5" />
                    </div>
                    <h3 className="mt-4 text-sm font-semibold">{item.title}</h3>
                    <p className="mt-1.5 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                      {item.desc}
                    </p>
                  </Card>
                </motion.div>
              );
            })}
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section id="faq" className="mx-auto max-w-4xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="text-center">
          <p className="text-xs font-semibold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
            Questions
          </p>
          <h2 className="mt-1 font-Poppins text-2xl font-semibold tracking-tight sm:text-3xl">
            Frequently Asked Questions
          </h2>
        </div>

        <div className="mt-8 space-y-3">
          {faqs.map((faq, idx) => {
            const isOpen = openFaq === idx;
            return (
              <Card key={idx} className="overflow-hidden">
                <button
                  type="button"
                  onClick={() => setOpenFaq(isOpen ? null : idx)}
                  className="flex w-full items-center justify-between px-5 py-4 text-left text-sm font-medium cursor-pointer"
                >
                  <span>{faq.question}</span>
                  <ChevronDown
                    className={`h-4 w-4 text-slate-400 transition-transform duration-200 ${
                      isOpen ? "rotate-180" : ""
                    }`}
                  />
                </button>
                <AnimatePresence initial={false}>
                  {isOpen && (
                    <motion.div
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: "auto", opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      transition={{ duration: 0.2 }}
                      className="overflow-hidden"
                    >
                      <div className="border-t border-slate-200/70 px-5 py-3.5 text-xs leading-relaxed text-slate-600 dark:border-white/[0.06] dark:text-slate-400">
                        {faq.answer}
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </Card>
            );
          })}
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-slate-200/80 bg-white py-8 dark:border-white/[0.06] dark:bg-[#090d16]">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-4 px-4 text-xs text-slate-500 sm:flex-row sm:px-6 lg:px-8">
          <div className="flex items-center gap-2">
            <Globe2 className="h-4 w-4 text-indigo-500" />
            <span>Academy Multi-Tenant LMS Platform</span>
          </div>
          <p>© {new Date().getFullYear()} Academy. All rights reserved.</p>
        </div>
      </footer>

      <AuthModal
        open={authOpen}
        onOpenChange={setAuthOpen}
        defaultTab={authTab}
      />
    </div>
  );
}
