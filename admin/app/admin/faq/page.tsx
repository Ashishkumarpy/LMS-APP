"use client";
import React from "react";
import AdminShell from "@/app/components/Admin/AdminShell";
import EditFaq from "../../../app/components/Admin/Customization/EditFaq";

const page = () => {
  return (
    <AdminShell
      title="FAQ"
      subtitle="Add, edit, and organize frequently asked questions"
    >
      <EditFaq />
    </AdminShell>
  );
};

export default page;
