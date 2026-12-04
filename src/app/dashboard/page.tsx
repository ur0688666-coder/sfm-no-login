"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { AppShell } from "@/components/layout/app-shell";
import {
  Users,
  CreditCard,
  DollarSign,
  TrendingUp,
  AlertTriangle,
  FileText,
  PlusCircle,
  ArrowUpRight,
  Receipt,
} from "lucide-react";
import { formatMoney } from "@/lib/utils";
import { StatusBadge } from "@/components/ui/status-badge";
import { Button } from "@/components/ui/button";

interface DashboardData {
  stats: {
    students: number;
    today: number;
    month: number;
    year: number;
    pending: number;
    defaulters: number;
  };
  monthlyTrend: Array<{ month: string; amount: number }>;
  classWise: Array<{ name: string; collected: number; billed: number }>;
}

export default function DashboardPage() {
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/dashboard")
      .then((res) => res.json())
      .then((res) => setData(res))
      .catch((err) => console.error(err))
      .finally(() => setLoading(false));
  }, []);

  return (
    <AppShell>
      <div className="space-y-8">
        {/* Header Title & Quick Actions */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-slate-900 dark:text-white tracking-tight">Executive Dashboard</h1>
            <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
              Overview of school fee collections, outstanding dues, and active students
            </p>
          </div>

          <div className="flex items-center gap-3">
            <Link href="/payments">
              <Button className="bg-indigo-600 hover:bg-indigo-500 text-white gap-2 shadow-md shadow-indigo-600/20">
                <CreditCard className="w-4 h-4" />
                <span>Collect Fee</span>
              </Button>
            </Link>
            <Link href="/students">
              <Button variant="outline" className="gap-2">
                <PlusCircle className="w-4 h-4" />
                <span>Add Student</span>
              </Button>
            </Link>
          </div>
        </div>

        {/* Loading Skeleton */}
        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="h-32 bg-slate-200 dark:bg-slate-800 rounded-2xl animate-pulse" />
            ))}
          </div>
        ) : data ? (
          <>
            {/* Stat Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
              <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 rounded-2xl shadow-xs">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                    Today's Collection
                  </span>
                  <div className="p-2.5 rounded-xl bg-emerald-50 text-emerald-600 dark:bg-emerald-950/50 dark:text-emerald-400">
                    <DollarSign className="w-5 h-5" />
                  </div>
                </div>
                <div className="mt-4">
                  <span className="text-2xl font-bold text-slate-900 dark:text-white">
                    {formatMoney(data.stats.today)}
                  </span>
                  <span className="block text-xs text-slate-500 mt-1">Recorded today</span>
                </div>
              </div>

              <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 rounded-2xl shadow-xs">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                    Monthly Collection
                  </span>
                  <div className="p-2.5 rounded-xl bg-indigo-50 text-indigo-600 dark:bg-indigo-950/50 dark:text-indigo-400">
                    <TrendingUp className="w-5 h-5" />
                  </div>
                </div>
                <div className="mt-4">
                  <span className="text-2xl font-bold text-slate-900 dark:text-white">
                    {formatMoney(data.stats.month)}
                  </span>
                  <span className="block text-xs text-slate-500 mt-1">This month's revenue</span>
                </div>
              </div>

              <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 rounded-2xl shadow-xs">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                    Pending Fees
                  </span>
                  <div className="p-2.5 rounded-xl bg-amber-50 text-amber-600 dark:bg-amber-950/50 dark:text-amber-400">
                    <AlertTriangle className="w-5 h-5" />
                  </div>
                </div>
                <div className="mt-4">
                  <span className="text-2xl font-bold text-slate-900 dark:text-white">
                    {formatMoney(data.stats.pending)}
                  </span>
                  <span className="block text-xs text-amber-600 dark:text-amber-400 mt-1 font-medium">
                    {data.stats.defaulters} Defaulter Students
                  </span>
                </div>
              </div>

              <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 rounded-2xl shadow-xs">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                    Active Students
                  </span>
                  <div className="p-2.5 rounded-xl bg-blue-50 text-blue-600 dark:bg-blue-950/50 dark:text-blue-400">
                    <Users className="w-5 h-5" />
                  </div>
                </div>
                <div className="mt-4">
                  <span className="text-2xl font-bold text-slate-900 dark:text-white">
                    {data.stats.students}
                  </span>
                  <span className="block text-xs text-slate-500 mt-1">Enrolled students</span>
                </div>
              </div>
            </div>

            {/* Charts & Summaries */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
              {/* Monthly Trend Chart Visualizer */}
              <div className="lg:col-span-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-xs flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between">
                    <div>
                      <h2 className="text-base font-bold text-slate-900 dark:text-white">Monthly Collection Trend</h2>
                      <p className="text-xs text-slate-500">Revenue overview over the past 12 months</p>
                    </div>
                    <Link href="/reports" className="text-xs font-semibold text-indigo-600 hover:text-indigo-500 flex items-center gap-1">
                      <span>Full Reports</span>
                      <ArrowUpRight className="w-3.5 h-3.5" />
                    </Link>
                  </div>

                  <div className="mt-8 flex items-end justify-between gap-3 h-48 pt-6">
                    {data.monthlyTrend.map((item, idx) => {
                      const max = Math.max(...data.monthlyTrend.map((m) => m.amount), 1);
                      const heightPercent = Math.max(8, Math.round((item.amount / max) * 100));
                      return (
                        <div key={idx} className="flex-1 flex flex-col items-center gap-2 group relative">
                          <div className="opacity-0 group-hover:opacity-100 transition-opacity absolute -top-8 bg-slate-900 text-white text-[10px] py-1 px-2 rounded font-mono pointer-events-none z-10 whitespace-nowrap">
                            {formatMoney(item.amount)}
                          </div>
                          <div className="w-full bg-slate-100 dark:bg-slate-800 rounded-t-lg flex flex-col justify-end h-full overflow-hidden">
                            <div
                              style={{ height: `${heightPercent}%` }}
                              className="bg-gradient-to-t from-indigo-600 to-blue-500 w-full rounded-t-lg transition-all duration-300 group-hover:brightness-110"
                            />
                          </div>
                          <span className="text-[11px] font-medium text-slate-500">{item.month}</span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* Class-Wise Collection Card */}
              <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-xs flex flex-col">
                <h2 className="text-base font-bold text-slate-900 dark:text-white">Class-wise Revenue</h2>
                <p className="text-xs text-slate-500 mb-6">Fee collection vs total billed per class</p>

                <div className="space-y-4 flex-1 overflow-y-auto pr-1">
                  {data.classWise.map((klass, idx) => {
                    const percent = klass.billed > 0 ? Math.min(100, Math.round((klass.collected / klass.billed) * 100)) : 0;
                    return (
                      <div key={idx} className="space-y-1.5">
                        <div className="flex items-center justify-between text-xs font-semibold">
                          <span className="text-slate-800 dark:text-slate-200">{klass.name}</span>
                          <span className="text-slate-500">{formatMoney(klass.collected)} / {formatMoney(klass.billed)}</span>
                        </div>
                        <div className="w-full h-2 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                          <div
                            style={{ width: `${percent}%` }}
                            className="h-full bg-indigo-600 rounded-full transition-all duration-300"
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          </>
        ) : null}
      </div>
    </AppShell>
  );
}
