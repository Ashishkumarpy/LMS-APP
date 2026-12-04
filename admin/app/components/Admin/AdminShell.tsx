"use client";
import React, { FC, ReactNode, useState } from "react";
import AdminProtected from "@/app/hooks/adminProtected";
import Heading from "@/app/utils/Heading";
import AdminSidebar from "./sidebar/AdminSidebar";
import DashboardHeader from "./DashboardHeader";

type AdminShellProps = {
  title: string;
  subtitle?: string;
  pageTitle?: string;
  isDashboard?: boolean;
  children: ReactNode;
};

const AdminShell: FC<AdminShellProps> = ({
  title,
  subtitle,
  pageTitle,
  isDashboard = false,
  children,
}) => {
  const [notifOpen, setNotifOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  return (
    <AdminProtected>
      <Heading
        title={pageTitle || `${title} - Academy Admin`}
        description="Academy is a platform for students to learn and get help from teachers"
        keywords="Programming,MERN,Redux,Machine Learning"
      />
      <div className="flex min-h-screen bg-slate-50 dark:bg-[#0b1437]">
        <AdminSidebar
          mobileOpen={mobileMenuOpen}
          onCloseMobile={() => setMobileMenuOpen(false)}
        />
        <div className="flex-1 min-w-0 flex flex-col">
          <DashboardHeader
            open={notifOpen}
            setOpen={setNotifOpen}
            isDashboard={isDashboard}
            title={title}
            subtitle={subtitle}
            onMenuClick={() => setMobileMenuOpen(true)}
          />
          <main className="flex-1 min-w-0">{children}</main>
        </div>
      </div>
    </AdminProtected>
  );
};

export default AdminShell;
