"use client";
import React from "react";
import AdminShell from "@/app/components/Admin/AdminShell";
import OrdersAnalytics from "../../components/Admin/Analytics/OrdersAnalytics";

const page = () => {
  return (
    <AdminShell
      title="Orders Analytics"
      subtitle="12-month order volume and purchase velocity"
    >
      <OrdersAnalytics />
    </AdminShell>
  );
};

export default page;
