"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { AppShell } from "@/components/layout/app-shell";
import {
  FileText,
  Search,
  Filter,
  PlusCircle,
  Download,
  CreditCard,
  Printer,
  ChevronLeft,
  ChevronRight,
  CheckCircle2,
} from "lucide-react";
import { formatMoney, monthName } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input, Label, Select } from "@/components/ui/input";
import { StatusBadge } from "@/components/ui/status-badge";
import { Modal } from "@/components/ui/modal";

interface Invoice {
  id: string;
  invoiceNumber: string;
  periodMonth: number;
  periodYear: number;
  dueDate: string;
  subtotal: number;
  discountTotal: number;
  scholarshipTotal: number;
  fineTotal: number;
  total: number;
  paidAmount: number;
  status: string;
  student: {
    id: string;
    studentId: string;
    name: string;
    fatherName: string;
    class: { name: string };
    section: { name: string };
  };
}

interface ClassOption {
  id: string;
  name: string;
}

export default function InvoicesPage() {
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [classes, setClasses] = useState<ClassOption[]>([]);
  const [loading, setLoading] = useState(true);

  // Filters
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [classFilter, setClassFilter] = useState("");
  const [monthFilter, setMonthFilter] = useState(new Date().getMonth() + 1);
  const [yearFilter, setYearFilter] = useState(new Date().getFullYear());

  // Bulk Invoice Modal State
  const [isGenerateModalOpen, setIsGenerateModalOpen] = useState(false);
  const [genMonth, setGenMonth] = useState(new Date().getMonth() + 1);
  const [genYear, setGenYear] = useState(new Date().getFullYear());
  const [genClassId, setGenClassId] = useState("");
  const [generating, setGenerating] = useState(false);
  const [genResult, setGenResult] = useState<{ created: string[]; skipped: string[] } | null>(null);

  const fetchClasses = async () => {
    try {
      const res = await fetch("/api/classes");
      if (res.ok) {
        const data = await res.json();
        setClasses(data);
      }
    } catch (e) {
      console.error(e);
    }
  };

  const fetchInvoices = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (search) params.set("q", search);
      if (statusFilter) params.set("status", statusFilter);
      if (classFilter) params.set("classId", classFilter);
      if (monthFilter) params.set("month", monthFilter.toString());
      if (yearFilter) params.set("year", yearFilter.toString());
      params.set("page", page.toString());
      params.set("pageSize", "10");

      const res = await fetch(`/api/invoices?${params.toString()}`);
      if (res.ok) {
        const data = await res.json();
        setInvoices(data.items);
        setTotal(data.total);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchClasses();
  }, []);

  useEffect(() => {
    fetchInvoices();
  }, [search, statusFilter, classFilter, monthFilter, yearFilter, page]);

  const handleGenerateInvoices = async (e: React.FormEvent) => {
    e.preventDefault();
    setGenerating(true);
    setGenResult(null);

    try {
      const res = await fetch("/api/invoices", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          month: Number(genMonth),
          year: Number(genYear),
          classId: genClassId || undefined,
        }),
      });

      const data = await res.json();
      if (res.ok) {
        setGenResult(data);
        fetchInvoices();
      }
    } catch (e) {
      console.error(e);
    } finally {
      setGenerating(false);
    }
  };

  const handleDownloadBulkPdf = async () => {
    if (invoices.length === 0) return;
    const ids = invoices.map((i) => i.id);
    const res = await fetch("/api/invoices/bulk-slips", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ invoiceIds: ids }),
    });

    if (res.ok) {
      const blob = await res.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `Fee-Slips-${monthName(monthFilter)}-${yearFilter}.pdf`;
      a.click();
    }
  };

  return (
    <AppShell>
      <div className="space-y-6">
        {/* Page Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-slate-900 dark:text-white tracking-tight">Invoices & Fee Slips</h1>
            <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
              Generate monthly fee slips, view payment status, and export bulk PDFs
            </p>
          </div>

          <div className="flex items-center gap-3">
            <Button
              variant="outline"
              onClick={handleDownloadBulkPdf}
              disabled={invoices.length === 0}
              className="gap-2"
            >
              <Download className="w-4 h-4 text-indigo-500" />
              <span>Export Page Slips PDF</span>
            </Button>

            <Button
              onClick={() => {
                setGenResult(null);
                setIsGenerateModalOpen(true);
              }}
              className="bg-indigo-600 hover:bg-indigo-500 text-white gap-2 shadow-md shadow-indigo-600/20"
            >
              <PlusCircle className="w-4 h-4" />
              <span>Generate Monthly Invoices</span>
            </Button>
          </div>
        </div>

        {/* Toolbar & Filters */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 rounded-2xl shadow-xs flex flex-col md:flex-row items-center gap-4">
          <div className="relative flex-1 w-full">
            <Search className="w-4 h-4 absolute left-3.5 top-3 text-slate-400" />
            <Input
              placeholder="Search by student name, ID, or invoice number..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-10"
            />
          </div>

          <div className="flex flex-wrap items-center gap-3 w-full md:w-auto">
            <Select
              value={monthFilter}
              onChange={(e) => setMonthFilter(Number(e.target.value))}
              className="w-32"
            >
              {Array.from({ length: 12 }, (_, i) => i + 1).map((m) => (
                <option key={m} value={m}>
                  {monthName(m)}
                </option>
              ))}
            </Select>

            <Select
              value={yearFilter}
              onChange={(e) => setYearFilter(Number(e.target.value))}
              className="w-28"
            >
              {[2025, 2026, 2027].map((y) => (
                <option key={y} value={y}>
                  {y}
                </option>
              ))}
            </Select>

            <Select
              value={classFilter}
              onChange={(e) => setClassFilter(e.target.value)}
              className="w-36"
            >
              <option value="">All Classes</option>
              {classes.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </Select>

            <Select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="w-32"
            >
              <option value="">All Statuses</option>
              <option value="ISSUED">ISSUED</option>
              <option value="PARTIAL">PARTIAL</option>
              <option value="PAID">PAID</option>
              <option value="OVERDUE">OVERDUE</option>
            </Select>
          </div>
        </div>

        {/* Invoices Listing Table */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden shadow-xs">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/50 font-semibold uppercase text-slate-500">
                  <th className="py-3.5 px-6">Invoice #</th>
                  <th className="py-3.5 px-6">Student</th>
                  <th className="py-3.5 px-6">Class</th>
                  <th className="py-3.5 px-6">Period / Due Date</th>
                  <th className="py-3.5 px-6">Subtotal</th>
                  <th className="py-3.5 px-6">Total Dues</th>
                  <th className="py-3.5 px-6">Paid</th>
                  <th className="py-3.5 px-6">Status</th>
                  <th className="py-3.5 px-6 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {loading ? (
                  <tr>
                    <td colSpan={9} className="py-12 text-center text-slate-400">
                      <div className="w-6 h-6 border-2 border-indigo-500 border-t-transparent rounded-full animate-spin mx-auto mb-2" />
                      Loading invoices...
                    </td>
                  </tr>
                ) : invoices.length === 0 ? (
                  <tr>
                    <td colSpan={9} className="py-12 text-center text-slate-400">
                      No invoices found for this selection.
                    </td>
                  </tr>
                ) : (
                  invoices.map((inv) => {
                    const balance = inv.total - inv.paidAmount;
                    return (
                      <tr key={inv.id} className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition-colors">
                        <td className="py-4 px-6 font-mono font-bold text-slate-900 dark:text-white">
                          {inv.invoiceNumber}
                        </td>
                        <td className="py-4 px-6">
                          <Link href={`/students/${inv.student.id}`} className="font-semibold text-slate-900 dark:text-white hover:text-indigo-600 block">
                            {inv.student.name}
                          </Link>
                          <span className="text-[10px] text-slate-400 font-mono">{inv.student.studentId}</span>
                        </td>
                        <td className="py-4 px-6 text-slate-700 dark:text-slate-300 font-medium">
                          {inv.student.class.name} - {inv.student.section.name}
                        </td>
                        <td className="py-4 px-6">
                          <span className="font-medium text-slate-800 dark:text-slate-200 block">
                            {monthName(inv.periodMonth)} {inv.periodYear}
                          </span>
                          <span className="text-[10px] text-slate-400">
                            Due: {new Date(inv.dueDate).toLocaleDateString("en-GB")}
                          </span>
                        </td>
                        <td className="py-4 px-6 font-mono text-slate-500">
                          {formatMoney(inv.subtotal)}
                        </td>
                        <td className="py-4 px-6 font-mono font-bold text-slate-900 dark:text-white">
                          {formatMoney(inv.total)}
                        </td>
                        <td className="py-4 px-6 font-mono text-emerald-600 dark:text-emerald-400 font-semibold">
                          {formatMoney(inv.paidAmount)}
                        </td>
                        <td className="py-4 px-6">
                          <StatusBadge status={inv.status} />
                        </td>
                        <td className="py-4 px-6 text-right">
                          <div className="flex items-center justify-end gap-2">
                            {inv.status !== "PAID" && (
                              <Link href={`/payments?invoiceId=${inv.id}&studentId=${inv.student.id}`}>
                                <Button size="sm" className="bg-emerald-600 hover:bg-emerald-500 text-white text-xs h-8">
                                  Pay
                                </Button>
                              </Link>
                            )}
                            <a href={`/api/invoices/${inv.id}/slip`} target="_blank" rel="noreferrer">
                              <Button size="sm" variant="outline" className="text-xs h-8 gap-1">
                                <FileText className="w-3.5 h-3.5 text-indigo-500" />
                                <span>Slip</span>
                              </Button>
                            </a>
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>

          {/* Pagination */}
          <div className="p-4 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between text-xs text-slate-500">
            <span>Showing {invoices.length} of {total} invoices</span>
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
              >
                <ChevronLeft className="w-4 h-4" />
              </Button>
              <span className="font-medium">Page {page}</span>
              <Button
                variant="outline"
                size="sm"
                disabled={page * 10 >= total}
                onClick={() => setPage((p) => p + 1)}
              >
                <ChevronRight className="w-4 h-4" />
              </Button>
            </div>
          </div>
        </div>
      </div>

      {/* Generate Monthly Invoices Modal */}
      <Modal
        isOpen={isGenerateModalOpen}
        onClose={() => setIsGenerateModalOpen(false)}
        title="Generate Monthly Student Invoices"
        description="Creates recurring fee invoices for all active students in the selected class"
      >
        <form onSubmit={handleGenerateInvoices} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1">
              <Label className="text-xs">Billing Month</Label>
              <Select value={genMonth} onChange={(e) => setGenMonth(Number(e.target.value))}>
                {Array.from({ length: 12 }, (_, i) => i + 1).map((m) => (
                  <option key={m} value={m}>
                    {monthName(m)}
                  </option>
                ))}
              </Select>
            </div>

            <div className="space-y-1">
              <Label className="text-xs">Billing Year</Label>
              <Select value={genYear} onChange={(e) => setGenYear(Number(e.target.value))}>
                {[2025, 2026, 2027].map((y) => (
                  <option key={y} value={y}>
                    {y}
                  </option>
                ))}
              </Select>
            </div>
          </div>

          <div className="space-y-1">
            <Label className="text-xs">Target Class (Optional)</Label>
            <Select value={genClassId} onChange={(e) => setGenClassId(e.target.value)}>
              <option value="">All Active Classes</option>
              {classes.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </Select>
          </div>

          {genResult && (
            <div className="p-3.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-xs text-emerald-800 dark:text-emerald-300 space-y-1">
              <div className="flex items-center gap-1.5 font-bold">
                <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                <span>Invoices Processing Complete</span>
              </div>
              <p>Created: {genResult.created.length} new invoices.</p>
              <p>Skipped: {genResult.skipped.length} existing invoices.</p>
            </div>
          )}

          <div className="pt-4 flex justify-end gap-3 border-t border-slate-100 dark:border-slate-800">
            <Button type="button" variant="outline" onClick={() => setIsGenerateModalOpen(false)}>
              Close
            </Button>
            <Button type="submit" disabled={generating} className="bg-indigo-600 text-white">
              {generating ? "Generating..." : "Run Billing Generation"}
            </Button>
          </div>
        </form>
      </Modal>
    </AppShell>
  );
}
