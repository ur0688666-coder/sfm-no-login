"use client";

import React, { useEffect, useState, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { AppShell } from "@/components/layout/app-shell";
import {
  CreditCard,
  Search,
  CheckCircle2,
  Receipt as ReceiptIcon,
  ChevronLeft,
  ChevronRight,
  Printer,
  DollarSign,
} from "lucide-react";
import { formatMoney, monthName, toNumber } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input, Label, Select } from "@/components/ui/input";
import { StatusBadge } from "@/components/ui/status-badge";
import { Modal } from "@/components/ui/modal";

interface PaymentRecord {
  id: string;
  receiptNumber: string;
  amount: number;
  method: string;
  reference?: string;
  notes?: string;
  paidAt: string;
  student: { id: string; studentId: string; name: string };
  invoice?: { invoiceNumber: string; periodMonth: number; periodYear: number };
  collectedBy: { name: string };
}

interface StudentOption {
  id: string;
  studentId: string;
  name: string;
  fatherName: string;
  class: { name: string };
  section: { name: string };
}

interface InvoiceOption {
  id: string;
  invoiceNumber: string;
  periodMonth: number;
  periodYear: number;
  total: number;
  paidAmount: number;
}

function PaymentsContent() {
  const searchParams = useSearchParams();
  const initialStudentId = searchParams.get("studentId") || "";
  const initialInvoiceId = searchParams.get("invoiceId") || "";

  const [payments, setPayments] = useState<PaymentRecord[]>([]);
  const [totalPayments, setTotalPayments] = useState(0);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);

  // Form State
  const [studentSearch, setStudentSearch] = useState("");
  const [studentsList, setStudentsList] = useState<StudentOption[]>([]);
  const [selectedStudent, setSelectedStudent] = useState<StudentOption | null>(null);
  const [invoicesList, setInvoicesList] = useState<InvoiceOption[]>([]);
  const [selectedInvoiceId, setSelectedInvoiceId] = useState("");
  const [amount, setAmount] = useState("");
  const [method, setMethod] = useState<"CASH" | "BANK" | "CARD" | "ONLINE" | "CHEQUE">("CASH");
  const [reference, setReference] = useState("");
  const [notes, setNotes] = useState("");

  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [lastPayment, setLastPayment] = useState<PaymentRecord | null>(null);
  const [isReceiptModalOpen, setIsReceiptModalOpen] = useState(false);

  const fetchPayments = async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/payments?page=${page}&pageSize=10`);
      if (res.ok) {
        const data = await res.json();
        setPayments(data.items);
        setTotalPayments(data.total);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPayments();
  }, [page]);

  // Search Students for Picker
  useEffect(() => {
    if (!studentSearch && !initialStudentId) return;
    const q = studentSearch || initialStudentId;
    fetch(`/api/students?q=${encodeURIComponent(q)}`)
      .then((res) => {
        if (!res.ok) return null;
        return res.json().catch(() => null);
      })
      .then((data) => {
        if (data?.items) {
          setStudentsList(data.items);
          if (initialStudentId) {
            const found = data.items.find((s: StudentOption) => s.id === initialStudentId);
            if (found) selectStudent(found);
          }
        }
      })
      .catch(() => {});
  }, [studentSearch, initialStudentId]);

  const selectStudent = async (student: StudentOption) => {
    setSelectedStudent(student);
    setStudentsList([]);
    setStudentSearch(`${student.name} (${student.studentId})`);

    // Fetch unpaid invoices for student
    try {
      const res = await fetch(`/api/students/${student.id}`);
      if (res.ok) {
        const detail = await res.json();
        const pendingInvoices = detail.invoices.filter((i: any) => i.status !== "PAID" && i.status !== "CANCELLED");
        setInvoicesList(pendingInvoices);

        if (initialInvoiceId) {
          const target = pendingInvoices.find((i: any) => i.id === initialInvoiceId);
          if (target) {
            setSelectedInvoiceId(target.id);
            setAmount((toNumber(target.total) - toNumber(target.paidAmount)).toString());
          }
        } else if (pendingInvoices.length > 0) {
          setSelectedInvoiceId(pendingInvoices[0].id);
          setAmount((toNumber(pendingInvoices[0].total) - toNumber(pendingInvoices[0].paidAmount)).toString());
        }
      }
    } catch (e) {
      console.error(e);
    }
  };

  const handleInvoiceChange = (invId: string) => {
    setSelectedInvoiceId(invId);
    const target = invoicesList.find((i) => i.id === invId);
    if (target) {
      const due = toNumber(target.total) - toNumber(target.paidAmount);
      setAmount(due.toString());
    }
  };

  const handleCollectPayment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedStudent) {
      setFormError("Please select a student");
      return;
    }

    setFormError(null);
    setSubmitting(true);

    try {
      const res = await fetch("/api/payments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          studentId: selectedStudent.id,
          invoiceId: selectedInvoiceId || undefined,
          amount: Number(amount),
          method,
          reference: reference || undefined,
          notes: notes || undefined,
        }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to collect payment");

      setLastPayment({
        ...data,
        student: selectedStudent,
        collectedBy: { name: "You" },
      });
      setIsReceiptModalOpen(true);

      // Reset Form
      setSelectedStudent(null);
      setStudentSearch("");
      setSelectedInvoiceId("");
      setAmount("");
      setReference("");
      setNotes("");
      fetchPayments();
    } catch (err: any) {
      setFormError(err.message || "Error submitting payment");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-8">
      {/* Page Title */}
      <div>
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white tracking-tight">Fee Collection Portal</h1>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
          Record counter collections, issue receipts, and track payment history
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Collection Form Card */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 rounded-2xl shadow-xs space-y-5">
          <div className="flex items-center gap-2 pb-3 border-b border-slate-100 dark:border-slate-800">
            <CreditCard className="w-5 h-5 text-indigo-500" />
            <h2 className="text-base font-bold text-slate-900 dark:text-white">Record Counter Payment</h2>
          </div>

          {formError && (
            <div className="p-3 rounded-xl bg-rose-950/60 border border-rose-800 text-rose-300 text-xs font-medium">
              {formError}
            </div>
          )}

          <form onSubmit={handleCollectPayment} className="space-y-4">
            {/* Student Search Picker */}
            <div className="space-y-1 relative">
              <Label className="text-xs">Search Student (Name or ID)</Label>
              <Input
                required
                placeholder="Type student name or ID..."
                value={studentSearch}
                onChange={(e) => {
                  setStudentSearch(e.target.value);
                  if (selectedStudent) setSelectedStudent(null);
                }}
              />
              {studentsList.length > 0 && !selectedStudent && (
                <div className="absolute left-0 right-0 top-16 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-xl z-20 max-h-48 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800">
                  {studentsList.map((s) => (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => selectStudent(s)}
                      className="w-full p-2.5 text-left hover:bg-slate-50 dark:hover:bg-slate-800 text-xs flex items-center justify-between"
                    >
                      <div>
                        <span className="font-semibold text-slate-900 dark:text-white block">{s.name}</span>
                        <span className="text-[10px] text-slate-400">ID: {s.studentId} • {s.class.name}-{s.section.name}</span>
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Select Pending Invoice */}
            {selectedStudent && (
              <div className="space-y-1">
                <Label className="text-xs">Select Invoice to Clear</Label>
                <Select value={selectedInvoiceId} onChange={(e) => handleInvoiceChange(e.target.value)}>
                  <option value="">Custom / Advance Payment (No Invoice)</option>
                  {invoicesList.map((inv) => {
                    const due = toNumber(inv.total) - toNumber(inv.paidAmount);
                    return (
                      <option key={inv.id} value={inv.id}>
                        {inv.invoiceNumber} ({monthName(inv.periodMonth)}) — Dues: {formatMoney(due)}
                      </option>
                    );
                  })}
                </Select>
              </div>
            )}

            {/* Amount */}
            <div className="space-y-1">
              <Label className="text-xs">Collection Amount (PKR)</Label>
              <div className="relative">
                <Input
                  type="number"
                  required
                  placeholder="0.00"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  className="font-mono text-base font-semibold"
                />
              </div>
            </div>

            {/* Payment Method */}
            <div className="space-y-1">
              <Label className="text-xs">Payment Method</Label>
              <Select value={method} onChange={(e) => setMethod(e.target.value as any)}>
                <option value="CASH">CASH</option>
                <option value="BANK">BANK TRANSFER</option>
                <option value="CARD">DEBIT/CREDIT CARD</option>
                <option value="ONLINE">ONLINE / EASYPAISA / JAZZCASH</option>
                <option value="CHEQUE">CHEQUE</option>
              </Select>
            </div>

            {/* Reference */}
            {method !== "CASH" && (
              <div className="space-y-1">
                <Label className="text-xs">Transaction Ref / Cheque #</Label>
                <Input
                  placeholder="e.g. TRX-998822"
                  value={reference}
                  onChange={(e) => setReference(e.target.value)}
                />
              </div>
            )}

            <div className="space-y-1">
              <Label className="text-xs">Notes (Optional)</Label>
              <Input
                placeholder="Counter remarks..."
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
              />
            </div>

            <Button
              type="submit"
              disabled={submitting}
              className="w-full h-11 bg-indigo-600 hover:bg-indigo-500 text-white font-medium rounded-xl shadow-md shadow-indigo-600/20"
            >
              {submitting ? "Processing..." : "Collect & Issue Receipt"}
            </Button>
          </form>
        </div>

        {/* Payments History Ledger Table */}
        <div className="lg:col-span-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden shadow-xs flex flex-col justify-between">
          <div>
            <div className="p-6 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
              <h2 className="text-base font-bold text-slate-900 dark:text-white">Recent Payment Receipts</h2>
              <span className="text-xs text-slate-400">Total {totalPayments} collections</span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/50 font-semibold uppercase text-slate-500">
                    <th className="py-3 px-6">Receipt #</th>
                    <th className="py-3 px-6">Date</th>
                    <th className="py-3 px-6">Student</th>
                    <th className="py-3 px-6">Method</th>
                    <th className="py-3 px-6">Amount</th>
                    <th className="py-3 px-6">Collector</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {loading ? (
                    <tr>
                      <td colSpan={6} className="py-12 text-center text-slate-400">
                        <div className="w-6 h-6 border-2 border-indigo-500 border-t-transparent rounded-full animate-spin mx-auto mb-2" />
                        Loading payment history...
                      </td>
                    </tr>
                  ) : payments.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="py-12 text-center text-slate-400">
                        No payments recorded yet.
                      </td>
                    </tr>
                  ) : (
                    payments.map((p) => (
                      <tr key={p.id} className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40">
                        <td className="py-3.5 px-6 font-mono font-bold text-slate-900 dark:text-white">
                          {p.receiptNumber}
                        </td>
                        <td className="py-3.5 px-6 text-slate-500">
                          {new Date(p.paidAt).toLocaleDateString("en-GB")}
                        </td>
                        <td className="py-3.5 px-6 font-semibold text-slate-900 dark:text-white">
                          {p.student.name}
                        </td>
                        <td className="py-3.5 px-6 font-medium text-slate-600 dark:text-slate-400">
                          {p.method}
                        </td>
                        <td className="py-3.5 px-6 font-mono font-bold text-emerald-600 dark:text-emerald-400">
                          {formatMoney(p.amount)}
                        </td>
                        <td className="py-3.5 px-6 text-slate-500">
                          {p.collectedBy?.name || "System"}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* Pagination */}
          <div className="p-4 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between text-xs text-slate-500">
            <span>Page {page}</span>
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
              >
                <ChevronLeft className="w-4 h-4" />
              </Button>
              <Button
                variant="outline"
                size="sm"
                disabled={page * 10 >= totalPayments}
                onClick={() => setPage((p) => p + 1)}
              >
                <ChevronRight className="w-4 h-4" />
              </Button>
            </div>
          </div>
        </div>
      </div>

      {/* Receipt Modal View */}
      {lastPayment && (
        <Modal
          isOpen={isReceiptModalOpen}
          onClose={() => setIsReceiptModalOpen(false)}
          title="Payment Receipt Issued"
          description="Official payment collection acknowledgment slip"
        >
          <div className="space-y-4 text-xs">
            <div className="p-4 rounded-2xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-center space-y-1">
              <CheckCircle2 className="w-8 h-8 text-emerald-600 mx-auto" />
              <h3 className="text-base font-bold text-emerald-900 dark:text-emerald-300">Payment Successfully Recorded</h3>
              <p className="font-mono text-emerald-700 dark:text-emerald-400 font-semibold">{lastPayment.receiptNumber}</p>
            </div>

            <div className="space-y-2 border-y border-slate-100 dark:border-slate-800 py-3">
              <div className="flex justify-between">
                <span className="text-slate-400">Student:</span>
                <span className="font-semibold text-slate-900 dark:text-white">{lastPayment.student.name}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Amount Paid:</span>
                <span className="font-mono font-bold text-emerald-600">{formatMoney(lastPayment.amount)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Payment Method:</span>
                <span className="font-medium">{lastPayment.method}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Date & Time:</span>
                <span>{new Date(lastPayment.paidAt || Date.now()).toLocaleString()}</span>
              </div>
            </div>

            <div className="flex justify-end gap-3 pt-2">
              <Button variant="outline" onClick={() => setIsReceiptModalOpen(false)}>
                Done
              </Button>
              <Button onClick={() => window.print()} className="bg-indigo-600 text-white gap-1.5">
                <Printer className="w-4 h-4" />
                <span>Print Receipt</span>
              </Button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
}

export default function PaymentsPage() {
  return (
    <AppShell>
      <Suspense fallback={<div className="p-8 text-slate-400">Loading payment module...</div>}>
        <PaymentsContent />
      </Suspense>
    </AppShell>
  );
}
