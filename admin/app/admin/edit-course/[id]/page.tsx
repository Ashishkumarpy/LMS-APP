"use client";
import React from "react";
import AdminShell from "@/app/components/Admin/AdminShell";
import EditCourse from "../../../components/Admin/Course/EditCourse";

const page = ({ params }: any) => {
  const id = params?.id;

  return (
    <AdminShell
      title="Edit Course"
      subtitle="Update course curriculum, metadata, and pricing"
    >
      <EditCourse id={id} />
    </AdminShell>
  );
};

export default page;
