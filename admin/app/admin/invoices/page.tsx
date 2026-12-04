"use client";
import React from "react";
import AdminShell from "@/app/components/Admin/AdminShell";
import AllInvoices from "../../../app/components/Admin/Order/AllInvoices";

const page = () => {
  return (
    <AdminShell
      title="Invoices & Orders"
      subtitle="Track course purchases, student billing, and order history"
    >
      <AllInvoices />
    </AdminShell>
  );
};

export default page;
