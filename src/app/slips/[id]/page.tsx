"use client";

import React, { useEffect, useState, use } from "react";
import { formatMoney, monthName, toNumber } from "@/lib/utils";
import { Printer, CheckCircle, School } from "lucide-react";
import { Button } from "@/components/ui/button";
import { StatusBadge } from "@/components/ui/status-badge";

interface FeeSlipData {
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
    studentId: string;
    name: string;
    fatherName: string;
    class: { name: string };
    section: { name: string };
  };
  items: Array<{ id: string; description: string; amount: number; kind: string }>;
  payments: Array<{ id: string; receiptNumber: string; amount: number; method: string; paidAt: string }>;
}

export default function FeeSlipPublicPage({ params }: { params: Promise<{ id: string }> }) {
  const resolvedParams = use(params);
  const [slip, setSlip] = useState<FeeSlipData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch(`/api/invoices/${resolvedParams.id}`)
      .then((res) => res.json())
      .then((data) => setSlip(data))
      .catch((e) => console.error(e))
      .finally(() => setLoading(false));
  }, [resolvedParams.id]);

  if (loading || !slip) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-100 dark:bg-slate-950 text-slate-400">
        Loading fee slip document...
      </div>
    );
  }

  const balance = toNumber(slip.total) - toNumber(slip.paidAmount);

  return (
    <div className="min-h-screen bg-slate-100 dark:bg-slate-950 py-10 px-4 print:p-0 print:bg-white text-slate-800">
      <div className="max-w-2xl mx-auto bg-white border border-slate-200 rounded-3xl p-8 shadow-xl space-y-6 print:shadow-none print:border-none print:rounded-none">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-200 pb-6">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-indigo-600 text-white flex items-center justify-center font-bold text-xl">
              <School className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-slate-900">Horizon Public School</h1>
              <p className="text-xs text-slate-500">Official Student Fee Voucher</p>
            </div>
          </div>

          <div className="text-right">
            <span className="font-mono font-bold text-lg text-indigo-900 block">{slip.invoiceNumber}</span>
            <StatusBadge status={slip.status} />
          </div>
        </div>

        {/* Student Info Grid */}
        <div className="grid grid-cols-2 gap-4 text-xs bg-slate-50 p-4 rounded-2xl">
          <div>
            <span className="text-slate-400 block">Student Name</span>
            <span className="font-bold text-slate-900 text-sm">{slip.student.name}</span>
          </div>
          <div>
            <span className="text-slate-400 block">Student ID</span>
            <span className="font-mono font-bold text-slate-900">{slip.student.studentId}</span>
          </div>
          <div>
            <span className="text-slate-400 block">Class & Section</span>
            <span className="font-medium text-slate-800">{slip.student.class.name} - Section {slip.student.section.name}</span>
          </div>
          <div>
            <span className="text-slate-400 block">Billing Period</span>
            <span className="font-medium text-slate-800">{monthName(slip.periodMonth)} {slip.periodYear}</span>
          </div>
        </div>

        {/* Particulars Table */}
        <div className="space-y-2">
          <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider">Fee Breakdown</h3>
          <div className="border border-slate-200 rounded-xl overflow-hidden text-xs divide-y divide-slate-100">
            {slip.items.map((item) => (
              <div key={item.id} className="p-3 flex justify-between">
                <span className="font-medium text-slate-800">{item.description}</span>
                <span className="font-mono font-semibold text-slate-900">{formatMoney(item.amount)}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Totals Summary */}
        <div className="border-t border-slate-200 pt-4 space-y-2 text-xs">
          <div className="flex justify-between text-slate-500">
            <span>Subtotal Dues:</span>
            <span className="font-mono">{formatMoney(slip.subtotal)}</span>
          </div>
          {toNumber(slip.scholarshipTotal) > 0 && (
            <div className="flex justify-between text-emerald-600 font-medium">
              <span>Scholarship Concession:</span>
              <span className="font-mono">-{formatMoney(slip.scholarshipTotal)}</span>
            </div>
          )}
          {toNumber(slip.discountTotal) > 0 && (
            <div className="flex justify-between text-emerald-600 font-medium">
              <span>Special Discount:</span>
              <span className="font-mono">-{formatMoney(slip.discountTotal)}</span>
            </div>
          )}
          {toNumber(slip.fineTotal) > 0 && (
            <div className="flex justify-between text-rose-600 font-medium">
              <span>Late Fine:</span>
              <span className="font-mono">+{formatMoney(slip.fineTotal)}</span>
            </div>
          )}
          <div className="flex justify-between text-sm font-bold text-slate-900 pt-2 border-t border-slate-200">
            <span>Net Payable Amount:</span>
            <span className="font-mono text-indigo-900">{formatMoney(slip.total)}</span>
          </div>
          <div className="flex justify-between text-xs text-emerald-700 font-semibold">
            <span>Total Paid Amount:</span>
            <span className="font-mono">{formatMoney(slip.paidAmount)}</span>
          </div>
          <div className="flex justify-between text-sm font-bold text-rose-700 pt-1">
            <span>Remaining Dues Balance:</span>
            <span className="font-mono">{formatMoney(balance)}</span>
          </div>
        </div>

        {/* Footer Actions */}
        <div className="flex justify-end gap-3 pt-4 border-t border-slate-100 print:hidden">
          <Button onClick={() => window.print()} className="bg-indigo-600 text-white gap-2">
            <Printer className="w-4 h-4" />
            <span>Print Fee Slip</span>
          </Button>
        </div>
      </div>
    </div>
  );
}
