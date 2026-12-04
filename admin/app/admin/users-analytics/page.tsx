"use client";
import React from "react";
import AdminShell from "@/app/components/Admin/AdminShell";
import UserAnalytics from "../../components/Admin/Analytics/UserAnalytics";

const page = () => {
  return (
    <AdminShell
      title="Users Analytics"
      subtitle="12-month learner acquisition and registration trends"
    >
      <UserAnalytics />
    </AdminShell>
  );
};

export default page;
