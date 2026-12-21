import React from "react";
import { CustomerMenuClient } from "@/components/customer/CustomerMenuClient";

const STATIC_TABLES = ["T01", "T02", "T03", "T04", "T05", "T06"];

export function generateStaticParams() {
  return STATIC_TABLES.map((tableCode) => ({
    restaurantSlug: "the-daily-roast",
    tableCode,
  }));
}

export default async function CustomerMenuPage({
  params,
}: {
  params: Promise<{ restaurantSlug: string; tableCode: string }>;
}) {
  const { restaurantSlug, tableCode } = await params;
  return (
    <CustomerMenuClient
      restaurantSlug={restaurantSlug}
      tableCode={tableCode}
    />
  );
}
