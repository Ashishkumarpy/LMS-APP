"use client";
import React, { FC, ReactNode, useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { useSelector } from "react-redux";
import Cookies from "js-cookie";
import {
  HomeOutlinedIcon,
  ArrowBackIosIcon,
  ArrowForwardIosIcon,
  PeopleOutlinedIcon,
  ReceiptOutlinedIcon,
  BarChartOutlinedIcon,
  MapOutlinedIcon,
  GroupsIcon,
  OndemandVideoIcon,
  VideoCallIcon,
  WebIcon,
  QuizIcon,
  WysiwygIcon,
  ManageHistoryIcon,
  ExitToAppIcon,
} from "./Icon";
import avatarDefault from "../../../../public/assests/avatar.png";
import { Building2, ShieldCheck, ScrollText } from "lucide-react";

type NavItem = {
  title: string;
  to: string;
  icon: ReactNode;
};

type NavGroup = {
  label: string;
  items: NavItem[];
};

const NAV_GROUPS: NavGroup[] = [
  {
    label: "Overview",
    items: [
      {
        title: "Dashboard",
        to: "/admin",
        icon: <HomeOutlinedIcon fontSize="small" />,
      },
    ],
  },
  {
    label: "Data",
    items: [
      {
        title: "Users",
        to: "/admin/users",
        icon: <GroupsIcon fontSize="small" />,
      },
      {
        title: "Invoices",
        to: "/admin/invoices",
        icon: <ReceiptOutlinedIcon fontSize="small" />,
      },
    ],
  },
  {
    label: "Content",
    items: [
      {
        title: "Create Course",
        to: "/admin/create-course",
        icon: <VideoCallIcon fontSize="small" />,
      },
      {
        title: "Live Courses",
        to: "/admin/courses",
        icon: <OndemandVideoIcon fontSize="small" />,
      },
    ],
  },
  {
    label: "Customization",
    items: [
      {
        title: "Hero",
        to: "/admin/hero",
        icon: <WebIcon fontSize="small" />,
      },
      {
        title: "FAQ",
        to: "/admin/faq",
        icon: <QuizIcon fontSize="small" />,
      },
      {
        title: "Categories",
        to: "/admin/categories",
        icon: <WysiwygIcon fontSize="small" />,
      },
    ],
  },
  {
    label: "Controllers",
    items: [
      {
        title: "Manage Team",
        to: "/admin/team",
        icon: <PeopleOutlinedIcon fontSize="small" />,
      },
    ],
  },
  {
    label: "Analytics",
    items: [
      {
        title: "Courses Analytics",
        to: "/admin/courses-analytics",
        icon: <BarChartOutlinedIcon fontSize="small" />,
      },
      {
        title: "Orders Analytics",
        to: "/admin/orders-analytics",
        icon: <MapOutlinedIcon fontSize="small" />,
      },
      {
        title: "Users Analytics",
        to: "/admin/users-analytics",
        icon: <ManageHistoryIcon fontSize="small" />,
      },
    ],
  },
  {
    label: "Super Admin & Security",
    items: [
      {
        title: "Tenants & RBAC",
        to: "/admin/tenants",
        icon: <Building2 className="h-4 w-4" />,
      },
      {
        title: "Devices & Accounts",
        to: "/admin/security",
        icon: <ShieldCheck className="h-4 w-4" />,
      },
      {
        title: "Audit Logs",
        to: "/admin/audit-logs",
        icon: <ScrollText className="h-4 w-4" />,
      },
    ],
  },
];

type AdminSidebarProps = {
  mobileOpen?: boolean;
  onCloseMobile?: () => void;
};

const AdminSidebar: FC<AdminSidebarProps> = ({
  mobileOpen = false,
  onCloseMobile,
}) => {
  const { user } = useSelector((state: any) => state.auth);
  const pathname = usePathname();
  const [isCollapsed, setIsCollapsed] = useState(false);
  const [mounted, setMounted] = useState(false);

  useEffect(() => setMounted(true), []);

  if (!mounted) {
    return (
      <aside className="hidden lg:block w-[250px] shrink-0 border-r border-slate-200/80 dark:border-slate-800 bg-white dark:bg-[#111C43]" />
    );
  }

  const logoutHandler = () => {
    Cookies.remove("accessToken");
    Cookies.remove("refreshToken");
    Cookies.remove("activeTenantId");
    window.location.href = "/";
  };

  const isRouteActive = (to: string) => {
    if (to === "/admin") {
      return pathname === "/admin";
    }
    return pathname === to || pathname?.startsWith(`${to}/`);
  };

  const sidebarContent = (
    <div className="flex flex-col h-full bg-white dark:bg-[#111C43] border-r border-slate-200/80 dark:border-slate-800 select-none">
      {/* Brand Header */}
      <div className="flex items-center justify-between px-4 h-[65px] border-b border-slate-200/80 dark:border-slate-800 shrink-0">
        {!isCollapsed && (
          <Link href="/" className="flex items-center gap-2.5 group">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-indigo-600 to-violet-600 flex items-center justify-center text-white font-bold text-sm shadow-sm">
              A
            </div>
            <span className="text-lg font-bold font-Poppins tracking-tight text-slate-900 dark:text-white group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition-colors">
              Academy
            </span>
          </Link>
        )}

        <button
          type="button"
          aria-label={isCollapsed ? "Expand sidebar" : "Collapse sidebar"}
          onClick={() => setIsCollapsed(!isCollapsed)}
          className={`hidden lg:flex items-center justify-center w-8 h-8 rounded-lg text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800/70 transition-colors ${
            isCollapsed ? "mx-auto" : ""
          }`}
        >
          {isCollapsed ? (
            <ArrowForwardIosIcon style={{ fontSize: 15 }} />
          ) : (
            <ArrowBackIosIcon style={{ fontSize: 15 }} />
          )}
        </button>

        {onCloseMobile && (
          <button
            type="button"
            aria-label="Close navigation"
            onClick={onCloseMobile}
            className="lg:hidden px-2 py-1 text-xs font-medium text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
          >
            Close
          </button>
        )}
      </div>

      {/* Navigation Groups */}
      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-5">
        {NAV_GROUPS.map((group) => (
          <div key={group.label}>
            {!isCollapsed && (
              <p className="px-3 mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                {group.label}
              </p>
            )}
            <ul className="space-y-1">
              {group.items.map((item) => {
                const active = isRouteActive(item.to);
                return (
                  <li key={item.to}>
                    <Link
                      href={item.to}
                      onClick={() => onCloseMobile?.()}
                      title={isCollapsed ? item.title : undefined}
                      className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all ${
                        isCollapsed ? "justify-center px-2" : ""
                      } ${
                        active
                          ? "bg-indigo-50 text-indigo-700 dark:bg-indigo-500/15 dark:text-indigo-300 shadow-xs"
                          : "text-slate-600 dark:text-slate-300 hover:bg-slate-100/80 dark:hover:bg-slate-800/60 hover:text-slate-900 dark:hover:text-white"
                      }`}
                    >
                      <span
                        className={`shrink-0 flex items-center justify-center ${
                          active
                            ? "text-indigo-600 dark:text-indigo-400"
                            : "text-slate-400 dark:text-slate-400"
                        }`}
                      >
                        {item.icon}
                      </span>
                      {!isCollapsed && (
                        <span className="truncate font-Poppins text-[13.5px]">
                          {item.title}
                        </span>
                      )}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </nav>

      {/* Profile & Logout Footer */}
      <div className="p-3 border-t border-slate-200/80 dark:border-slate-800 shrink-0">
        {!isCollapsed && (
          <div className="flex items-center gap-3 px-2.5 py-2 mb-2 rounded-lg bg-slate-50 dark:bg-slate-800/50">
            <Image
              alt="profile-user"
              width={36}
              height={36}
              src={user?.avatar?.url ? user.avatar.url : avatarDefault}
              className="w-9 h-9 rounded-full object-cover border-2 border-indigo-500/70 shrink-0"
            />
            <div className="min-w-0 flex-1">
              <p className="text-xs font-semibold text-slate-900 dark:text-white truncate">
                {user?.name || "Admin User"}
              </p>
              <span className="inline-block text-[10px] font-medium uppercase tracking-wide text-indigo-600 dark:text-emerald-400">
                {user?.role || "admin"}
              </span>
            </div>
          </div>
        )}

        <button
          type="button"
          onClick={logoutHandler}
          title={isCollapsed ? "Logout" : undefined}
          className={`w-full flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-500/10 transition-colors ${
            isCollapsed ? "justify-center px-2" : ""
          }`}
        >
          <ExitToAppIcon fontSize="small" />
          {!isCollapsed && <span className="font-Poppins text-[13.5px]">Logout</span>}
        </button>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop Sticky Sidebar */}
      <aside
        className={`hidden lg:block sticky top-0 h-screen shrink-0 transition-all duration-200 ${
          isCollapsed ? "w-[76px]" : "w-[250px]"
        }`}
      >
        {sidebarContent}
      </aside>

      {/* Mobile Drawer Overlay */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-950/50 backdrop-blur-xs"
            onClick={onCloseMobile}
          />
          <aside className="relative z-10 w-[260px] h-full shadow-2xl">
            {sidebarContent}
          </aside>
        </div>
      )}
    </>
  );
};

export default AdminSidebar;
