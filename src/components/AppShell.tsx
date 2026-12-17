"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  Sparkles,
  MessageSquareText,
  ShieldCheck,
  FileText,
  PanelLeftClose,
  PanelLeftOpen,
  Menu,
  X,
  RotateCcw,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useProgramme } from "@/context/ProgrammeContext";
import { Badge } from "./ui/badge";

const NAV_ITEMS = [
  { href: "/", label: "Overview", icon: LayoutDashboard },
  { href: "/intelligence", label: "AI Intelligence", icon: Sparkles },
  { href: "/ask", label: "Ask Your Programme", icon: MessageSquareText },
  { href: "/data-quality", label: "Data Quality", icon: ShieldCheck },
  { href: "/reports", label: "Reports", icon: FileText },
];

export function ImpactLensLogo({ collapsed }: { collapsed?: boolean }) {
  return (
    <div className="flex items-center gap-2.5">
      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-950 via-indigo-900 to-teal-600 text-white shadow-sm">
        <svg
          width="20"
          height="20"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <circle cx="11" cy="11" r="7" />
          <path d="M21 21l-4.35-4.35" />
          <path d="M8 12l2 2 4-4" />
        </svg>
      </div>
      {!collapsed && (
        <div className="flex flex-col">
          <span className="text-sm font-bold tracking-tight text-slate-900">
            ImpactLens <span className="text-teal-600">AI</span>
          </span>
          <span className="text-[10px] font-medium text-slate-500">
            NGO Programme Intelligence
          </span>
        </div>
      )}
    </div>
  );
}

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const {
    metadata,
    selectedCentre,
    setSelectedCentre,
    isCustomDataset,
    resetToSampleData,
    fullMetrics,
  } = useProgramme();

  return (
    <div className="flex min-h-screen bg-[#F8FAFC] text-slate-900">
      {/* Desktop Sidebar */}
      <aside
        className={cn(
          "hidden md:flex flex-col border-r border-slate-200/80 bg-white transition-all duration-200",
          collapsed ? "w-[72px]" : "w-64"
        )}
      >
        <div className="flex h-16 items-center justify-between border-b border-slate-100 px-4">
          <ImpactLensLogo collapsed={collapsed} />
          <button
            onClick={() => setCollapsed((c) => !c)}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 cursor-pointer"
            aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          >
            {collapsed ? (
              <PanelLeftOpen className="h-4 w-4" />
            ) : (
              <PanelLeftClose className="h-4 w-4" />
            )}
          </button>
        </div>

        <nav className="flex-1 space-y-1 p-3">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-all",
                  active
                    ? "bg-indigo-950 text-white shadow-sm"
                    : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                )}
              >
                <Icon className="h-4 w-4 shrink-0" />
                {!collapsed && <span>{item.label}</span>}
              </Link>
            );
          })}
        </nav>

        {!collapsed && (
          <div className="border-t border-slate-100 p-4">
            <div className="rounded-xl bg-slate-50 p-3 border border-slate-200/60">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                Active Programme
              </p>
              <p className="mt-1 text-xs font-semibold text-slate-800">
                {metadata.organisation}
              </p>
              <p className="text-[11px] text-slate-500">
                {metadata.programme}
              </p>
              <p className="mt-1 text-[11px] text-teal-700 font-medium">
                {metadata.location}
              </p>
            </div>
          </div>
        )}
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex md:hidden">
          <div
            className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="relative z-10 flex w-64 flex-col bg-white shadow-xl">
            <div className="flex h-16 items-center justify-between border-b border-slate-100 px-4">
              <ImpactLensLogo />
              <button
                onClick={() => setMobileOpen(false)}
                className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100"
                aria-label="Close menu"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <nav className="flex-1 space-y-1 p-3">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const active = pathname === item.href;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setMobileOpen(false)}
                    className={cn(
                      "flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-all",
                      active
                        ? "bg-indigo-950 text-white"
                        : "text-slate-600 hover:bg-slate-100"
                    )}
                  >
                    <Icon className="h-4 w-4 shrink-0" />
                    <span>{item.label}</span>
                  </Link>
                );
              })}
            </nav>
          </aside>
        </div>
      )}

      {/* Main Content */}
      <div className="flex flex-1 flex-col min-w-0">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-slate-200/80 bg-white/90 px-4 sm:px-6 backdrop-blur-md">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setMobileOpen(true)}
              className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 md:hidden"
              aria-label="Open menu"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="hidden sm:flex items-center gap-2 text-xs text-slate-500">
              <span className="font-semibold text-slate-800">
                {metadata.organisation}
              </span>
              <span>•</span>
              <span>{metadata.duration}</span>
              {isCustomDataset ? (
                <Badge variant="teal">Custom Dataset</Badge>
              ) : (
                <Badge variant="secondary">Demo Dataset</Badge>
              )}
            </div>
          </div>

          <div className="flex items-center gap-3">
            {isCustomDataset && (
              <button
                onClick={resetToSampleData}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Reset Demo
              </button>
            )}
            <div className="flex items-center gap-2">
              <label
                htmlFor="centre-filter"
                className="text-xs font-medium text-slate-500 hidden sm:inline"
              >
                Centre:
              </label>
              <select
                id="centre-filter"
                value={selectedCentre}
                onChange={(e) => setSelectedCentre(e.target.value)}
                className="h-8 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-medium text-slate-700 focus:border-teal-500 focus:outline-none"
              >
                <option value="All">All Centres ({fullMetrics.centreSummaries.length})</option>
                {fullMetrics.centreSummaries.map((c) => (
                  <option key={c.centre} value={c.centre}>
                    {c.centre}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
          {children}
        </main>
      </div>
    </div>
  );
}
