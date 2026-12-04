"use client";
import React from "react";
import AdminShell from "../components/Admin/AdminShell";
import DashboardWidgets from "../components/Admin/Widgets/DashboardWidgets";

const page = () => {
  return (
    <AdminShell
      title="Product Overview"
      subtitle="Real-time learners, revenue, and course performance"
      pageTitle="Academy - Admin"
      isDashboard={true}
    >
      <DashboardWidgets />
    </AdminShell>
  );
};

export default page;
