"use client";
import React from "react";
import AdminShell from "@/app/components/Admin/AdminShell";
import EditCategories from "../../../app/components/Admin/Customization/EditCategories";

const page = () => {
  return (
    <AdminShell
      title="Categories"
      subtitle="Configure course categories shown across the platform"
    >
      <EditCategories />
    </AdminShell>
  );
};

export default page;
