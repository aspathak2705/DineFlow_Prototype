"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { QRCodeSVG } from "qrcode.react";
import {
  ArrowRight,
  ChefHat,
  ClipboardList,
  Coffee,
  MapPin,
  Phone,
  QrCode,
  RotateCcw,
  Smartphone,
  Clock,
} from "lucide-react";
import { Button } from "@/components/ui/Button";
import { TagPill } from "@/components/ui/Badge";
import { useTableFlow } from "@/hooks/useTableFlow";
import { IS_STATIC_DEMO, resetDemoState } from "@/lib/clientStore";

const WALKTHROUGH_STEPS = [
  { num: "01", title: "Scan QR", desc: "Open Table 04 menu on phone or browser." },
  { num: "02", title: "Order", desc: "Add items, modifiers, and submit order." },
  { num: "03", title: "Manage", desc: "See live order inside Manager console." },
  { num: "04", title: "Cook", desc: "Kitchen moves ticket New → Preparing → Ready." },
  { num: "05", title: "Track", desc: "Customer tracker updates in real time." },
];

export default function DemoPage() {
  const { data, refresh } = useTableFlow(4000);
  const [selectedTable, setSelectedTable] = useState("T04");
  const [baseUrl, setBaseUrl] = useState("http://localhost:3000");
  const [resetting, setResetting] = useState(false);
  const [resetMsg, setResetMsg] = useState<string | null>(null);

  useEffect(() => {
    if (typeof window !== "undefined") {
      const suffix = IS_STATIC_DEMO ? "/DineFlow_Prototype" : "";
      setBaseUrl(`${window.location.origin}${suffix}`);
    }
  }, []);

  const slug = data?.restaurant.slug ?? "the-daily-roast";
  const tables = data?.tables ?? [
    { id: "tbl-01", code: "T01", label: "Table 01", seats: 2, zone: "Window" },
    { id: "tbl-02", code: "T02", label: "Table 02", seats: 2, zone: "Window" },
    { id: "tbl-03", code: "T03", label: "Table 03", seats: 4, zone: "Main Hall" },
    { id: "tbl-04", code: "T04", label: "Table 04", seats: 4, zone: "Main Hall" },
    { id: "tbl-05", code: "T05", label: "Table 05", seats: 6, zone: "Courtyard" },
    { id: "tbl-06", code: "T06", label: "Table 06", seats: 4, zone: "Courtyard" },
  ];

  const cleanBase = baseUrl.trim().replace(/\/+$/, "");
  const menuPath = `/menu/${slug}/table/${selectedTable}`;
  const fullQrUrl = `${cleanBase}${menuPath}`;

  const activeOrders =
    data?.orders.filter((o) => o.status !== "served" && o.status !== "rejected")
      .length ?? 0;
  const newOrders =
    data?.orders.filter((o) => o.status === "received").length ?? 0;

  async function handleResetDemo() {
    setResetting(true);
    setResetMsg(null);
    try {
      const ok = await resetDemoState();
      if (!ok) throw new Error("Failed");
      await refresh();
      setResetMsg("Demo data reset to fresh seeded state.");
    } catch {
      setResetMsg("Could not reset demo data.");
    } finally {
      setResetting(false);
    }
  }

  return (
    <div className="min-h-screen bg-oat text-cocoa">
      {/* Top Bar */}
      <header className="border-b-[3px] border-cocoa bg-green text-oat">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-[3px] border-2 border-oat bg-orange text-oat-light shadow-[3px_3px_0_#FEF3C4]">
              <Coffee className="h-5 w-5" />
            </div>
            <div>
              <span className="font-display text-2xl tracking-tight text-oat">
                TableFlow
              </span>
              <span className="ml-2 inline-block rounded-[2px] border border-oat/40 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-widest text-oat-deep">
                Pilot 0.1
              </span>
            </div>
          </div>

          <nav className="flex flex-wrap items-center gap-2">
            <Link
              href={menuPath}
              className="rounded-[2px] border-2 border-oat bg-transparent px-3 py-2 text-xs font-bold uppercase tracking-wider text-oat transition-colors hover:bg-oat hover:text-green"
            >
              Customer
            </Link>
            <Link
              href="/manager"
              className="rounded-[2px] border-2 border-oat bg-transparent px-3 py-2 text-xs font-bold uppercase tracking-wider text-oat transition-colors hover:bg-oat hover:text-green"
            >
              Manager
            </Link>
            <Link
              href="/kitchen"
              className="rounded-[2px] border-2 border-oat bg-orange px-3 py-2 text-xs font-bold uppercase tracking-wider text-oat-light transition-colors hover:bg-orange-dark"
            >
              Kitchen KDS
            </Link>
          </nav>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-12">
        {/* Hero Split */}
        <section className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-start">
          <div className="lg:col-span-7">
            <TagPill tone="orange" className="mb-4">
              Interactive Restaurant Pilot
            </TagPill>
            <h1 className="font-display text-[clamp(3.2rem,8.5vw,6.2rem)] text-cocoa">
              Scan. Order.
              <br />
              Fire The
              <br />
              <span className="text-orange">Kitchen.</span>
            </h1>
            <p className="mt-5 max-w-xl text-base leading-relaxed font-medium text-cocoa/85 sm:text-lg">
              One connected ordering loop for independent cafes and restaurants.
              Customers order right from the table QR — no app download, no
              signup. Managers and kitchen staff stay synced on the same live
              ticket.
            </p>

            {/* Sample Restaurant Info Strip */}
            <div className="mt-7 rounded-[4px] border-[3px] border-cocoa bg-oat-light p-5 shadow-brutal">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-widest text-green">
                    Demo Restaurant
                  </p>
                  <h2 className="font-display mt-1 text-3xl text-cocoa">
                    {data?.restaurant.name ?? "The Daily Roast"}
                  </h2>
                  <p className="mt-1.5 text-sm font-medium text-cocoa/80">
                    {data?.restaurant.description ??
                      "Independent all-day cafe & casual kitchen serving specialty roasts, crisp small plates, and comfort bowls made fresh to order."}
                  </p>
                </div>
                <div className="flex gap-2">
                  <TagPill tone="green">{activeOrders} Active</TagPill>
                  {newOrders > 0 && (
                    <TagPill tone="orange">{newOrders} New</TagPill>
                  )}
                </div>
              </div>
              <div className="mt-4 grid grid-cols-1 gap-2 border-t-2 border-cocoa/15 pt-3 text-xs font-semibold text-cocoa/80 sm:grid-cols-3">
                <div className="flex items-center gap-1.5">
                  <MapPin className="h-3.5 w-3.5 shrink-0 text-orange" />
                  <span className="truncate">
                    {data?.restaurant.address ?? "Indiranagar, Bengaluru"}
                  </span>
                </div>
                <div className="flex items-center gap-1.5">
                  <Clock className="h-3.5 w-3.5 shrink-0 text-orange" />
                  <span>{data?.restaurant.hours ?? "8 AM – 11 PM"}</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <Phone className="h-3.5 w-3.5 shrink-0 text-orange" />
                  <span>{data?.restaurant.phone ?? "+91 80 4123 8890"}</span>
                </div>
              </div>
            </div>
          </div>

          {/* QR Code Showcase Card */}
          <div className="lg:col-span-5">
            <div className="rounded-[4px] border-[3px] border-cocoa bg-green p-6 text-oat shadow-brutal-lg">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-widest text-oat-deep">
                  <QrCode className="h-4 w-4" /> Live Table QR
                </span>
                <span className="rounded-[2px] border-2 border-oat bg-orange px-2.5 py-0.5 font-display text-lg text-oat-light">
                  {selectedTable}
                </span>
              </div>

              <div className="mt-4 flex flex-col items-center rounded-[4px] border-[3px] border-cocoa bg-oat-light p-5 shadow-brutal">
                <QRCodeSVG
                  value={fullQrUrl}
                  size={196}
                  bgColor="#FFF9E1"
                  fgColor="#42302D"
                  level="M"
                  includeMargin={false}
                />
                <p className="mt-3 text-center text-xs font-bold uppercase tracking-wider text-cocoa">
                  Point phone camera to open {selectedTable}
                </p>
                <p className="mt-1 max-w-full truncate font-mono text-[11px] text-cocoa/70">
                  {fullQrUrl}
                </p>
              </div>

              {/* Table Selector */}
              <div className="mt-5">
                <p className="mb-2 text-[11px] font-bold uppercase tracking-widest text-oat-deep">
                  Select Sample Table
                </p>
                <div className="grid grid-cols-3 gap-2 sm:grid-cols-6 lg:grid-cols-3">
                  {tables.map((tbl) => {
                    const active = tbl.code === selectedTable;
                    return (
                      <button
                        key={tbl.id}
                        type="button"
                        onClick={() => setSelectedTable(tbl.code)}
                        className={[
                          "min-h-[44px] rounded-[3px] border-2 px-2 py-2 text-center font-bold uppercase tracking-wider cursor-pointer brutal-press",
                          active
                            ? "border-cocoa bg-orange text-oat-light shadow-brutal-sm"
                            : "border-oat/50 bg-green-dark text-oat hover:border-oat",
                        ].join(" ")}
                      >
                        <span className="block text-sm">{tbl.code}</span>
                        <span className="block text-[10px] opacity-80">
                          {tbl.seats} seats
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Optional Base URL edit for Wi-Fi LAN testing */}
              <div className="mt-4">
                <label
                  htmlFor="qr-base-url"
                  className="mb-1 block text-[11px] font-bold uppercase tracking-wider text-oat-deep"
                >
                  QR Host URL (use laptop LAN IP for phone testing)
                </label>
                <input
                  id="qr-base-url"
                  type="url"
                  value={baseUrl}
                  onChange={(e) => setBaseUrl(e.target.value)}
                  className="min-h-[44px] w-full rounded-[3px] border-2 border-cocoa bg-oat-light px-3 text-sm font-medium text-cocoa"
                />
              </div>

              <Link href={menuPath} className="mt-4 block">
                <Button variant="primary" size="lg" fullWidth>
                  Open {selectedTable} Menu <ArrowRight className="h-4 w-4" />
                </Button>
              </Link>
            </div>
          </div>
        </section>

        {/* Three Experience Cards */}
        <section className="mt-12">
          <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
            <h2 className="font-display text-4xl text-cocoa sm:text-5xl">
              Three Connected Views
            </h2>
            <p className="text-xs font-bold uppercase tracking-widest text-cocoa/70">
              Open in separate tabs or devices to test live sync
            </p>
          </div>

          <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
            {/* Customer Card */}
            <article className="flex flex-col justify-between rounded-[4px] border-[3px] border-cocoa bg-oat-light p-6 shadow-brutal">
              <div>
                <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-[3px] border-2 border-cocoa bg-orange text-oat-light shadow-brutal-sm">
                  <Smartphone className="h-6 w-6" />
                </div>
                <p className="text-[11px] font-bold uppercase tracking-widest text-orange">
                  Role 01 · Mobile-First
                </p>
                <h3 className="font-display mt-1 text-3xl text-cocoa">
                  Customer QR Menu
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-cocoa/80">
                  Browse categories, customize dishes with modifiers, build a
                  cart, place table-linked orders, and track real kitchen status
                  live.
                </p>
              </div>
              <Link href={menuPath} className="mt-6 block">
                <Button variant="primary" fullWidth>
                  Launch {selectedTable} <ArrowRight className="h-4 w-4" />
                </Button>
              </Link>
            </article>

            {/* Manager Card */}
            <article className="flex flex-col justify-between rounded-[4px] border-[3px] border-cocoa bg-oat-light p-6 shadow-brutal">
              <div>
                <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-[3px] border-2 border-cocoa bg-green text-oat shadow-brutal-sm">
                  <ClipboardList className="h-6 w-6" />
                </div>
                <p className="text-[11px] font-bold uppercase tracking-widest text-green">
                  Role 02 · Demo Access
                </p>
                <h3 className="font-display mt-1 text-3xl text-cocoa">
                  Manager Dashboard
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-cocoa/80">
                  Accept or reject orders, mark dishes served, monitor table
                  occupancy (T01–T06), and toggle menu availability or pricing
                  instantly.
                </p>
              </div>
              <Link href="/manager" className="mt-6 block">
                <Button variant="secondary" fullWidth>
                  Open Manager <ArrowRight className="h-4 w-4" />
                </Button>
              </Link>
            </article>

            {/* Kitchen Card */}
            <article className="flex flex-col justify-between rounded-[4px] border-[3px] border-cocoa bg-cocoa p-6 text-oat shadow-brutal">
              <div>
                <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-[3px] border-2 border-oat bg-orange text-oat-light">
                  <ChefHat className="h-6 w-6" />
                </div>
                <p className="text-[11px] font-bold uppercase tracking-widest text-oat-deep">
                  Role 03 · Tablet / Desktop
                </p>
                <h3 className="font-display mt-1 text-3xl text-oat">
                  Kitchen Display
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-oat/85">
                  High-contrast ticket columns (New, Preparing, Ready) with live
                  elapsed timers, bold quantities, and oversized touch controls.
                </p>
              </div>
              <Link href="/kitchen" className="mt-6 block">
                <Button variant="outline" fullWidth>
                  Open Kitchen KDS <ArrowRight className="h-4 w-4" />
                </Button>
              </Link>
            </article>
          </div>
        </section>

        {/* 5-Step Pilot Walkthrough */}
        <section className="mt-12 rounded-[4px] border-[3px] border-cocoa bg-oat-deep p-6 shadow-brutal">
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
            <h2 className="font-display text-3xl text-cocoa">
              3-Minute Owner Walkthrough
            </h2>
            <Button
              variant="outline"
              size="sm"
              onClick={handleResetDemo}
              disabled={resetting}
            >
              <RotateCcw className="h-4 w-4" />
              {resetting ? "Resetting..." : "Reset Demo Data"}
            </Button>
          </div>

          {resetMsg && (
            <p className="mb-4 rounded-[3px] border-2 border-cocoa bg-oat-light px-3 py-2 text-xs font-bold uppercase tracking-wider text-green">
              {resetMsg}
            </p>
          )}

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
            {WALKTHROUGH_STEPS.map((step) => (
              <div
                key={step.num}
                className="rounded-[3px] border-2 border-cocoa bg-oat-light p-4"
              >
                <span className="font-display text-3xl text-orange">
                  {step.num}
                </span>
                <h3 className="mt-1 text-sm font-bold uppercase tracking-wider text-cocoa">
                  {step.title}
                </h3>
                <p className="mt-1 text-xs leading-relaxed text-cocoa/80">
                  {step.desc}
                </p>
              </div>
            ))}
          </div>
        </section>

        <footer className="mt-10 flex flex-wrap items-center justify-between gap-3 border-t-2 border-cocoa/20 pt-5 text-xs font-semibold text-cocoa/70">
          <span>
            {IS_STATIC_DEMO
              ? "TableFlow Pilot Prototype 0.1 · Static GitHub Pages demo (syncs across tabs in this browser via localStorage + BroadcastChannel; not across separate devices)"
              : "TableFlow Pilot Prototype 0.1 · Local JSON store with 2.5s live polling (no cloud creds required)"}
          </span>
          <span>Payment flows are demo/unpaid only.</span>
        </footer>
      </main>
    </div>
  );
}
