"use client";
import React from "react";
import AdminShell from "@/app/components/Admin/AdminShell";
import CourseAnalytics from "../../components/Admin/Analytics/CourseAnalytics";

const page = () => {
  return (
    <AdminShell
      title="Courses Analytics"
      subtitle="12-month course creation and catalog growth"
    >
      <CourseAnalytics />
    </AdminShell>
  );
};

export default page;
