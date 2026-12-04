"use client";
import React from "react";
import AdminShell from "@/app/components/Admin/AdminShell";
import AllCourses from "../../components/Admin/Course/AllCourses";

const page = () => {
  return (
    <AdminShell
      title="Live Courses"
      subtitle="Manage published courses, pricing, and enrollments"
    >
      <AllCourses />
    </AdminShell>
  );
};

export default page;
