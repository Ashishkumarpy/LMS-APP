"use client";
import React from "react";
import AdminShell from "@/app/components/Admin/AdminShell";
import AllUsers from "../../components/Admin/Users/AllUsers";

const page = () => {
  return (
    <AdminShell
      title="Manage Team"
      subtitle="Assign admin roles and manage team permissions"
    >
      <AllUsers isTeam={true} />
    </AdminShell>
  );
};

export default page;
