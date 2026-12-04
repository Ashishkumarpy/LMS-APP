"use client";
import React from "react";
import AdminShell from "@/app/components/Admin/AdminShell";
import EditHero from "../../../app/components/Admin/Customization/EditHero";

const page = () => {
  return (
    <AdminShell
      title="Hero Banner"
      subtitle="Customize the landing page headline, subtitle, and hero image"
    >
      <EditHero />
    </AdminShell>
  );
};

export default page;
