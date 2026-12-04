"use client";

import React, { useEffect, useState } from "react";
import { AppShell } from "@/components/layout/app-shell";
import { Percent, Plus, Award, AlertCircle, CheckCircle2 } from "lucide-react";
import { formatMoney } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input, Label, Select } from "@/components/ui/input";
import { StatusBadge } from "@/components/ui/status-badge";
import { Modal } from "@/components/ui/modal";

interface StudentOption {
  id: string;
  name: string;
  studentId: string;
}

export default function AdjustmentsPage() {
  const [activeTab, setActiveTab] = useState<"discount" | "fine">("discount");

  const [studentSearch, setStudentSearch] = useState("");
  const [studentsList, setStudentsList] = useState<StudentOption[]>([]);
  const [selectedStudent, setSelectedStudent] = useState<StudentOption | null>(null);

  // Discount Form
  const [discountReason, setDiscountReason] = useState("");
  const [discountType, setDiscountType] = useState<"PERCENT" | "FIXED">("PERCENT");
  const [discountValue, setDiscountValue] = useState("");

  // Fine Form
  const [fineReason, setFineReason] = useState("");
  const [fineAmount, setFineAmount] = useState("");

  const [message, setMessage] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!studentSearch) return;
    fetch(`/api/students?q=${encodeURIComponent(studentSearch)}`)
      .then((res) => res.json())
      .then((data) => {
        if (data.items) setStudentsList(data.items);
      });
  }, [studentSearch]);

  const handleApplyDiscount = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedStudent) return;
    setLoading(true);
    setMessage(null);

    try {
      const res = await fetch("/api/adjustments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          kind: "discount",
          studentId: selectedStudent.id,
          reason: discountReason,
          type: discountType,
          value: Number(discountValue),
        }),
      });

      if (res.ok) {
        setMessage("One-time discount recorded successfully!");
        setDiscountReason("");
        setDiscountValue("");
        setSelectedStudent(null);
        setStudentSearch("");
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const handleApplyFine = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedStudent) return;
    setLoading(true);
    setMessage(null);

    try {
      const res = await fetch("/api/adjustments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          kind: "fine",
          studentId: selectedStudent.id,
          reason: fineReason,
          amount: Number(fineAmount),
        }),
      });

      if (res.ok) {
        setMessage("Fine / Penalty recorded successfully!");
        setFineReason("");
        setFineAmount("");
        setSelectedStudent(null);
        setStudentSearch("");
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  return (
    <AppShell>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white tracking-tight">Adjustments & Fines</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Apply custom fee discounts, issue manual fines, or process waivers
          </p>
        </div>

        {/* Tab Selection */}
        <div className="flex items-center gap-4 border-b border-slate-200 dark:border-slate-800">
          <button
            onClick={() => {
              setActiveTab("discount");
              setMessage(null);
            }}
            className={`pb-3 text-sm font-semibold border-b-2 transition-all ${
              activeTab === "discount"
                ? "border-indigo-600 text-indigo-600 dark:text-indigo-400"
                : "border-transparent text-slate-500 hover:text-slate-800"
            }`}
          >
            Issue Discount
          </button>
          <button
            onClick={() => {
              setActiveTab("fine");
              setMessage(null);
            }}
            className={`pb-3 text-sm font-semibold border-b-2 transition-all ${
              activeTab === "fine"
                ? "border-indigo-600 text-indigo-600 dark:text-indigo-400"
                : "border-transparent text-slate-500 hover:text-slate-800"
            }`}
          >
            Apply Fine / Penalty
          </button>
        </div>

        {message && (
          <div className="p-4 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 text-xs font-semibold text-emerald-800 dark:text-emerald-300 flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
            <span>{message}</span>
          </div>
        )}

        <div className="max-w-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 rounded-2xl shadow-xs space-y-5">
          {/* Student Picker */}
          <div className="space-y-1 relative">
            <Label className="text-xs">Target Student</Label>
            <Input
              placeholder="Search student by name or ID..."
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
                    onClick={() => {
                      setSelectedStudent(s);
                      setStudentSearch(`${s.name} (${s.studentId})`);
                      setStudentsList([]);
                    }}
                    className="w-full p-2.5 text-left hover:bg-slate-50 dark:hover:bg-slate-800 text-xs flex items-center justify-between"
                  >
                    <span className="font-semibold text-slate-900 dark:text-white">{s.name} ({s.studentId})</span>
                  </button>
                ))}
              </div>
            )}
          </div>

          {activeTab === "discount" ? (
            <form onSubmit={handleApplyDiscount} className="space-y-4">
              <div className="space-y-1">
                <Label className="text-xs">Discount Reason</Label>
                <Input
                  required
                  placeholder="e.g. Sibling discount / Staff concession"
                  value={discountReason}
                  onChange={(e) => setDiscountReason(e.target.value)}
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <Label className="text-xs">Type</Label>
                  <Select value={discountType} onChange={(e) => setDiscountType(e.target.value as any)}>
                    <option value="PERCENT">Percentage (%)</option>
                    <option value="FIXED">Fixed Amount (Rs)</option>
                  </Select>
                </div>
                <div className="space-y-1">
                  <Label className="text-xs">Value</Label>
                  <Input
                    type="number"
                    required
                    placeholder={discountType === "PERCENT" ? "15" : "500"}
                    value={discountValue}
                    onChange={(e) => setDiscountValue(e.target.value)}
                  />
                </div>
              </div>

              <Button
                type="submit"
                disabled={loading || !selectedStudent}
                className="w-full bg-indigo-600 hover:bg-indigo-500 text-white font-medium h-10"
              >
                {loading ? "Saving..." : "Apply Discount"}
              </Button>
            </form>
          ) : (
            <form onSubmit={handleApplyFine} className="space-y-4">
              <div className="space-y-1">
                <Label className="text-xs">Fine Reason</Label>
                <Input
                  required
                  placeholder="e.g. Damaged library book / Late fee penalty"
                  value={fineReason}
                  onChange={(e) => setFineReason(e.target.value)}
                />
              </div>

              <div className="space-y-1">
                <Label className="text-xs">Fine Amount (PKR)</Label>
                <Input
                  type="number"
                  required
                  placeholder="500"
                  value={fineAmount}
                  onChange={(e) => setFineAmount(e.target.value)}
                />
              </div>

              <Button
                type="submit"
                disabled={loading || !selectedStudent}
                className="w-full bg-rose-600 hover:bg-rose-500 text-white font-medium h-10"
              >
                {loading ? "Saving..." : "Apply Fine"}
              </Button>
            </form>
          )}
        </div>
      </div>
    </AppShell>
  );
}
