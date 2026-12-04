"use client";
import React from "react";
import AdminShell from "@/app/components/Admin/AdminShell";
import CreateCourse from "../../components/Admin/Course/CreateCourse";

const page = () => {
  return (
    <AdminShell
      title="Create Course"
      subtitle="Build and publish a new course with lessons and resources"
    >
      <CreateCourse />
    </AdminShell>
  );
};

export default page;
