"use client";

import React, { useEffect, useState } from "react";
import { AppShell } from "@/components/layout/app-shell";
import { BarChart3, Download, FileSpreadsheet, FileText, Printer, RefreshCw } from "lucide-react";
import { formatMoney } from "@/lib/utils";
import { Button } from "@/components/ui/button";

interface ReportData {
  title: string;
  rows: Array<Record<string, string | number>>;
  total: number;
  generatedAt: string;
}

export default function ReportsPage() {
  const [reportType, setReportType] = useState<
    "daily" | "monthly" | "yearly" | "pending" | "defaulters" | "class-wise"
  >("daily");

  const [data, setData] = useState<ReportData | null>(null);
  const [loading, setLoading] = useState(true);

  const fetchReport = async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/reports?type=${reportType}&format=json`);
      if (res.ok) {
        setData(await res.json());
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchReport();
  }, [reportType]);

  const handleExport = (format: "xlsx" | "pdf") => {
    window.open(`/api/reports?type=${reportType}&format=${format}`, "_blank");
  };

  const columns = data?.rows && data.rows.length > 0 ? Object.keys(data.rows[0]) : [];

  return (
    <AppShell>
      <div className="space-y-6">
        {/* Page Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-slate-900 dark:text-white tracking-tight">Financial Reports</h1>
            <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
              Audit collections, view pending fee ledgers, and export official spreadsheets
            </p>
          </div>

          <div className="flex items-center gap-3">
            <Button
              variant="outline"
              onClick={() => handleExport("xlsx")}
              className="gap-2 border-emerald-300 dark:border-emerald-800 text-emerald-700 dark:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-950/40"
            >
              <FileSpreadsheet className="w-4 h-4" />
              <span>Export Excel (.xlsx)</span>
            </Button>

            <Button
              variant="outline"
              onClick={() => handleExport("pdf")}
              className="gap-2 border-indigo-300 dark:border-indigo-800 text-indigo-700 dark:text-indigo-400 hover:bg-indigo-50 dark:hover:bg-indigo-950/40"
            >
              <FileText className="w-4 h-4" />
              <span>Export PDF (.pdf)</span>
            </Button>

            <Button variant="outline" onClick={() => window.print()} className="gap-2">
              <Printer className="w-4 h-4" />
              <span>Print</span>
            </Button>
          </div>
        </div>

        {/* Report Category Pills */}
        <div className="flex flex-wrap items-center gap-2 border-b border-slate-200 dark:border-slate-800 pb-3">
          {[
            { id: "daily", label: "Daily Collection" },
            { id: "monthly", label: "Monthly Revenue" },
            { id: "yearly", label: "Yearly Revenue" },
            { id: "pending", label: "Pending Fees" },
            { id: "defaulters", label: "Defaulters List" },
            { id: "class-wise", label: "Class Breakdown" },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setReportType(tab.id as any)}
              className={`px-4 py-2 rounded-xl text-xs font-semibold transition-all ${
                reportType === tab.id
                  ? "bg-indigo-600 text-white shadow-md shadow-indigo-600/20"
                  : "bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 hover:bg-slate-100 border border-slate-200 dark:border-slate-800"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Report Overview Header */}
        {data && (
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 rounded-2xl shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider block">Report Summary</span>
              <h2 className="text-xl font-bold text-slate-900 dark:text-white mt-0.5">{data.title}</h2>
              <span className="text-xs text-slate-400">Generated at {new Date(data.generatedAt).toLocaleString()}</span>
            </div>

            <div className="bg-indigo-50 dark:bg-indigo-950/40 border border-indigo-200 dark:border-indigo-800 px-6 py-3 rounded-2xl text-right">
              <span className="text-xs font-semibold text-indigo-600 dark:text-indigo-400 block uppercase">Total Aggregated</span>
              <span className="text-2xl font-bold text-indigo-900 dark:text-indigo-200 font-mono">
                {formatMoney(data.total)}
              </span>
            </div>
          </div>
        )}

        {/* Data Table */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden shadow-xs">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/50 font-semibold uppercase text-slate-500">
                  {columns.map((col, idx) => (
                    <th key={idx} className="py-3.5 px-6">
                      {col}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {loading ? (
                  <tr>
                    <td colSpan={columns.length || 1} className="py-12 text-center text-slate-400">
                      <div className="w-6 h-6 border-2 border-indigo-500 border-t-transparent rounded-full animate-spin mx-auto mb-2" />
                      Loading report data...
                    </td>
                  </tr>
                ) : !data || data.rows.length === 0 ? (
                  <tr>
                    <td colSpan={columns.length || 1} className="py-12 text-center text-slate-400">
                      No records found for this report.
                    </td>
                  </tr>
                ) : (
                  data.rows.map((row, idx) => (
                    <tr key={idx} className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40">
                      {columns.map((col, cIdx) => {
                        const val = row[col];
                        const isNum = typeof val === "number";
                        return (
                          <td
                            key={cIdx}
                            className={`py-3.5 px-6 ${
                              isNum ? "font-mono font-semibold text-slate-900 dark:text-white" : "text-slate-700 dark:text-slate-300"
                            }`}
                          >
                            {isNum ? formatMoney(val) : String(val)}
                          </td>
                        );
                      })}
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </AppShell>
  );
}
