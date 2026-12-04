"use client";

import React, { useEffect, useState, use } from "react";
import Link from "next/link";
import { AppShell } from "@/components/layout/app-shell";
import {
  ArrowLeft,
  User,
  Phone,
  MapPin,
  Calendar,
  CreditCard,
  Plus,
  Receipt,
  Award,
  DollarSign,
  FileText,
  Trash2,
  Upload,
  Camera,
} from "lucide-react";
import { formatMoney, monthName, toNumber } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input, Label, Select } from "@/components/ui/input";
import { StatusBadge } from "@/components/ui/status-badge";
import { Modal } from "@/components/ui/modal";

interface StudentDetail {
  id: string;
  studentId: string;
  rollNumber: string;
  name: string;
  fatherName: string;
  motherName: string;
  cnic: string;
  phone: string;
  address: string;
  admissionDate: string;
  status: string;
  photoUrl?: string;
  class: { id: string; name: string };
  section: { id: string; name: string };
  customFees: Array<{ id: string; amount: number; feeType: { name: string } }>;
  scholarships: Array<{ id: string; name: string; type: string; value: number; isActive: boolean }>;
  invoices: Array<{
    id: string;
    invoiceNumber: string;
    periodMonth: number;
    periodYear: number;
    subtotal: number;
    total: number;
    paidAmount: number;
    status: string;
    dueDate: string;
  }>;
  payments: Array<{
    id: string;
    receiptNumber: string;
    amount: number;
    method: string;
    paidAt: string;
  }>;
}

interface FeeTypeOption {
  id: string;
  name: string;
}

export default function StudentDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const resolvedParams = use(params);
  const [student, setStudent] = useState<StudentDetail | null>(null);
  const [feeTypes, setFeeTypes] = useState<FeeTypeOption[]>([]);
  const [loading, setLoading] = useState(true);

  // Custom Fee Modal State
  const [isCustomFeeModalOpen, setIsCustomFeeModalOpen] = useState(false);
  const [customFeeType, setCustomFeeType] = useState("");
  const [customFeeAmount, setCustomFeeAmount] = useState("");
  const [customFeeNotes, setCustomFeeNotes] = useState("");

  // Scholarship Modal State
  const [isScholarshipModalOpen, setIsScholarshipModalOpen] = useState(false);
  const [scholarshipName, setScholarshipName] = useState("");
  const [scholarshipType, setScholarshipType] = useState<"PERCENT" | "FIXED">("PERCENT");
  const [scholarshipValue, setScholarshipValue] = useState("");

  // Delete Modal State
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  // Photo Upload State
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [isUploadingPhoto, setIsUploadingPhoto] = useState(false);

  const fetchStudentDetail = async () => {
    try {
      const res = await fetch(`/api/students/${resolvedParams.id}`);
      if (res.ok) {
        const data = await res.json();
        setStudent(data);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const fetchFeeTypes = async () => {
    try {
      const res = await fetch("/api/fee-types");
      if (res.ok) {
        const data = await res.json();
        setFeeTypes(data);
        if (data.length > 0) setCustomFeeType(data[0].id);
      }
    } catch (e) {
      console.error(e);
    }
  };

  useEffect(() => {
    fetchStudentDetail();
    fetchFeeTypes();
  }, [resolvedParams.id]);

  const handleAddCustomFee = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await fetch("/api/custom-fees", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          studentId: resolvedParams.id,
          feeTypeId: customFeeType,
          amount: Number(customFeeAmount),
          notes: customFeeNotes,
        }),
      });
      if (res.ok) {
        setIsCustomFeeModalOpen(false);
        setCustomFeeAmount("");
        fetchStudentDetail();
      }
    } catch (e) {
      console.error(e);
    }
  };

  const handleAddScholarship = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await fetch("/api/adjustments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          kind: "scholarship",
          studentId: resolvedParams.id,
          name: scholarshipName,
          type: scholarshipType,
          value: Number(scholarshipValue),
          startDate: new Date().toISOString(),
        }),
      });
      if (res.ok) {
        setIsScholarshipModalOpen(false);
        setScholarshipName("");
        setScholarshipValue("");
        fetchStudentDetail();
      }
    } catch (e) {
      console.error(e);
    }
  };

  const handleDeleteStudent = async () => {
    setIsDeleting(true);
    try {
      const res = await fetch(`/api/students/${resolvedParams.id}`, {
        method: "DELETE",
      });
      if (res.ok) {
        window.location.href = "/students";
      }
    } catch (e) {
      console.error(e);
    } finally {
      setIsDeleting(false);
    }
  };

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 5 * 1024 * 1024) {
      alert("Photo size must be less than 5MB");
      return;
    }

    if (!["image/jpeg", "image/png", "image/jpg"].includes(file.type)) {
      alert("Photo must be JPG or PNG format");
      return;
    }

    setIsUploadingPhoto(true);
    try {
      const formData = new FormData();
      formData.append("photo", file);

      const res = await fetch(`/api/students/${resolvedParams.id}/photo`, {
        method: "POST",
        body: formData,
      });

      if (res.ok) {
        fetchStudentDetail();
      }
    } catch (e) {
      console.error(e);
    } finally {
      setIsUploadingPhoto(false);
    }
  };

  if (loading || !student) {
    return (
      <AppShell>
        <div className="py-20 text-center text-slate-400">
          <div className="w-8 h-8 border-2 border-indigo-500 border-t-transparent rounded-full animate-spin mx-auto mb-3" />
          Loading student profile...
        </div>
      </AppShell>
    );
  }

  return (
    <AppShell>
      <div className="space-y-8">
        {/* Back Link & Profile Header */}
        <div className="space-y-4">
          <Link href="/students" className="inline-flex items-center gap-1.5 text-xs font-semibold text-indigo-600 hover:text-indigo-500">
            <ArrowLeft className="w-4 h-4" />
            <span>Back to Student Directory</span>
          </Link>

          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 rounded-3xl shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div className="flex items-center gap-4">
              <div className="relative group">
                {student.photoUrl ? (
                  <img
                    src={student.photoUrl}
                    alt={student.name}
                    className="w-16 h-16 rounded-2xl object-cover shadow-lg border-2 border-slate-200 dark:border-slate-700"
                  />
                ) : (
                  <div className="w-16 h-16 rounded-2xl bg-gradient-to-tr from-indigo-600 to-blue-500 text-white font-bold text-2xl flex items-center justify-center shadow-lg shadow-indigo-500/20">
                    {student.name.charAt(0)}
                  </div>
                )}
                <label className="absolute inset-0 rounded-2xl bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer flex items-center justify-center">
                  {isUploadingPhoto ? (
                    <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  ) : (
                    <Camera className="w-5 h-5 text-white" />
                  )}
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/jpg"
                    onChange={handlePhotoUpload}
                    className="hidden"
                    disabled={isUploadingPhoto}
                  />
                </label>
              </div>
              <div>
                <div className="flex items-center gap-3">
                  <h1 className="text-2xl font-bold text-slate-900 dark:text-white">{student.name}</h1>
                  <StatusBadge status={student.status} />
                </div>
                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 mt-1 text-xs text-slate-500">
                  <span className="font-mono font-semibold text-slate-700 dark:text-slate-300">ID: {student.studentId}</span>
                  <span>•</span>
                  <span>Class {student.class.name} - Section {student.section.name} (Roll #{student.rollNumber})</span>
                </div>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <Link href={`/payments?studentId=${student.id}`}>
                <Button className="bg-indigo-600 hover:bg-indigo-500 text-white gap-2 shadow-md shadow-indigo-600/20">
                  <CreditCard className="w-4 h-4" />
                  <span>Collect Payment</span>
                </Button>
              </Link>
              <Button
                variant="outline"
                onClick={() => setIsDeleteModalOpen(true)}
                className="border-rose-200 text-rose-600 hover:bg-rose-50 dark:border-rose-900 dark:text-rose-400 dark:hover:bg-rose-950/20 gap-2"
              >
                <Trash2 className="w-4 h-4" />
                <span>Delete</span>
              </Button>
            </div>
          </div>
        </div>

        {/* Profile Info & Custom Rules */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Details Card */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 rounded-2xl shadow-xs space-y-4">
            <h2 className="text-base font-bold text-slate-900 dark:text-white pb-3 border-b border-slate-100 dark:border-slate-800">
              Personal & Guardian Details
            </h2>

            <div className="space-y-3 text-xs">
              <div>
                <span className="text-slate-400 block mb-0.5">Father's Name</span>
                <span className="font-medium text-slate-800 dark:text-slate-200 text-sm">{student.fatherName}</span>
              </div>

              <div>
                <span className="text-slate-400 block mb-0.5">Mother's Name</span>
                <span className="font-medium text-slate-800 dark:text-slate-200 text-sm">{student.motherName}</span>
              </div>

              <div>
                <span className="text-slate-400 block mb-0.5">B-Form / CNIC</span>
                <span className="font-mono font-medium text-slate-800 dark:text-slate-200 text-sm">{student.cnic}</span>
              </div>

              <div>
                <span className="text-slate-400 block mb-0.5">Phone Number</span>
                <span className="font-medium text-slate-800 dark:text-slate-200 text-sm">{student.phone}</span>
              </div>

              <div>
                <span className="text-slate-400 block mb-0.5">Residential Address</span>
                <span className="font-medium text-slate-800 dark:text-slate-200">{student.address}</span>
              </div>

              <div>
                <span className="text-slate-400 block mb-0.5">Admission Date</span>
                <span className="font-medium text-slate-800 dark:text-slate-200">
                  {new Date(student.admissionDate).toLocaleDateString("en-GB")}
                </span>
              </div>
            </div>
          </div>

          {/* Fee Customizations & Scholarships */}
          <div className="lg:col-span-2 space-y-6">
            {/* Custom Student Fees */}
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 rounded-2xl shadow-xs space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-base font-bold text-slate-900 dark:text-white">Assigned Custom Fees</h2>
                  <p className="text-xs text-slate-500">Transport, hostel, or individual recurring monthly charges</p>
                </div>
                <Button size="sm" variant="outline" onClick={() => setIsCustomFeeModalOpen(true)} className="gap-1 text-xs">
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add Fee</span>
                </Button>
              </div>

              {student.customFees.length === 0 ? (
                <p className="text-xs text-slate-400 py-3">No student-specific custom fees assigned.</p>
              ) : (
                <div className="divide-y divide-slate-100 dark:divide-slate-800">
                  {student.customFees.map((fee) => (
                    <div key={fee.id} className="py-2.5 flex items-center justify-between text-xs">
                      <span className="font-semibold text-slate-800 dark:text-slate-200">{fee.feeType.name}</span>
                      <span className="font-mono font-bold text-slate-900 dark:text-white">{formatMoney(fee.amount)}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Scholarships */}
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 rounded-2xl shadow-xs space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-base font-bold text-slate-900 dark:text-white">Scholarships & Concessions</h2>
                  <p className="text-xs text-slate-500">Active percentage or fixed monthly fee discounts</p>
                </div>
                <Button size="sm" variant="outline" onClick={() => setIsScholarshipModalOpen(true)} className="gap-1 text-xs">
                  <Award className="w-3.5 h-3.5 text-indigo-500" />
                  <span>Grant Concession</span>
                </Button>
              </div>

              {student.scholarships.length === 0 ? (
                <p className="text-xs text-slate-400 py-3">No active scholarships or concessions.</p>
              ) : (
                <div className="divide-y divide-slate-100 dark:divide-slate-800">
                  {student.scholarships.map((s) => (
                    <div key={s.id} className="py-2.5 flex items-center justify-between text-xs">
                      <div>
                        <span className="font-semibold text-slate-800 dark:text-slate-200 block">{s.name}</span>
                        <span className="text-[10px] text-slate-400">{s.type === "PERCENT" ? `${s.value}% off tuition` : `Rs ${s.value} off`}</span>
                      </div>
                      <StatusBadge status={s.isActive ? "ACTIVE" : "INACTIVE"} />
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Invoice & Payment History Tabs */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden shadow-xs">
          <div className="p-6 border-b border-slate-100 dark:border-slate-800">
            <h2 className="text-base font-bold text-slate-900 dark:text-white">Invoices & Fee Slips</h2>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/50 font-semibold uppercase text-slate-500">
                  <th className="py-3 px-6">Invoice #</th>
                  <th className="py-3 px-6">Period</th>
                  <th className="py-3 px-6">Due Date</th>
                  <th className="py-3 px-6">Total Amount</th>
                  <th className="py-3 px-6">Paid</th>
                  <th className="py-3 px-6">Status</th>
                  <th className="py-3 px-6 text-right">Fee Slip</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {student.invoices.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="py-8 text-center text-slate-400">
                      No invoices generated yet for this student.
                    </td>
                  </tr>
                ) : (
                  student.invoices.map((inv) => (
                    <tr key={inv.id} className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40">
                      <td className="py-3.5 px-6 font-mono font-semibold text-slate-900 dark:text-white">
                        {inv.invoiceNumber}
                      </td>
                      <td className="py-3.5 px-6 font-medium text-slate-700 dark:text-slate-300">
                        {monthName(inv.periodMonth)} {inv.periodYear}
                      </td>
                      <td className="py-3.5 px-6 text-slate-500">
                        {new Date(inv.dueDate).toLocaleDateString("en-GB")}
                      </td>
                      <td className="py-3.5 px-6 font-mono font-bold text-slate-900 dark:text-white">
                        {formatMoney(inv.total)}
                      </td>
                      <td className="py-3.5 px-6 font-mono text-emerald-600 dark:text-emerald-400 font-semibold">
                        {formatMoney(inv.paidAmount)}
                      </td>
                      <td className="py-3.5 px-6">
                        <StatusBadge status={inv.status} />
                      </td>
                      <td className="py-3.5 px-6 text-right">
                        <a href={`/api/invoices/${inv.id}/slip`} target="_blank" rel="noreferrer">
                          <Button size="sm" variant="outline" className="gap-1 text-xs">
                            <FileText className="w-3.5 h-3.5 text-indigo-500" />
                            <span>Download PDF</span>
                          </Button>
                        </a>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Add Custom Fee Modal */}
      <Modal
        isOpen={isCustomFeeModalOpen}
        onClose={() => setIsCustomFeeModalOpen(false)}
        title="Assign Custom Fee Rule"
        description="Add a recurring custom fee rule for this specific student"
      >
        <form onSubmit={handleAddCustomFee} className="space-y-4">
          <div className="space-y-1">
            <Label className="text-xs">Select Fee Type</Label>
            <Select value={customFeeType} onChange={(e) => setCustomFeeType(e.target.value)}>
              {feeTypes.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name}
                </option>
              ))}
            </Select>
          </div>

          <div className="space-y-1">
            <Label className="text-xs">Monthly Amount (PKR)</Label>
            <Input
              type="number"
              required
              placeholder="2500"
              value={customFeeAmount}
              onChange={(e) => setCustomFeeAmount(e.target.value)}
            />
          </div>

          <div className="space-y-1">
            <Label className="text-xs">Notes / Route</Label>
            <Input
              placeholder="e.g. Route 3 Transport"
              value={customFeeNotes}
              onChange={(e) => setCustomFeeNotes(e.target.value)}
            />
          </div>

          <div className="pt-4 flex justify-end gap-3 border-t border-slate-100 dark:border-slate-800">
            <Button type="button" variant="outline" onClick={() => setIsCustomFeeModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" className="bg-indigo-600 text-white">
              Save Fee Rule
            </Button>
          </div>
        </form>
      </Modal>

      {/* Add Scholarship Modal */}
      <Modal
        isOpen={isScholarshipModalOpen}
        onClose={() => setIsScholarshipModalOpen(false)}
        title="Grant Scholarship / Concession"
        description="Apply a percentage or fixed monthly fee discount"
      >
        <form onSubmit={handleAddScholarship} className="space-y-4">
          <div className="space-y-1">
            <Label className="text-xs">Scholarship Title</Label>
            <Input
              required
              placeholder="Merit Concession"
              value={scholarshipName}
              onChange={(e) => setScholarshipName(e.target.value)}
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1">
              <Label className="text-xs">Discount Type</Label>
              <Select
                value={scholarshipType}
                onChange={(e) => setScholarshipType(e.target.value as "PERCENT" | "FIXED")}
              >
                <option value="PERCENT">Percentage (%)</option>
                <option value="FIXED">Fixed Amount (Rs)</option>
              </Select>
            </div>

            <div className="space-y-1">
              <Label className="text-xs">Value ({scholarshipType === "PERCENT" ? "%" : "Rs"})</Label>
              <Input
                type="number"
                required
                placeholder={scholarshipType === "PERCENT" ? "25" : "1000"}
                value={scholarshipValue}
                onChange={(e) => setScholarshipValue(e.target.value)}
              />
            </div>
          </div>

          <div className="pt-4 flex justify-end gap-3 border-t border-slate-100 dark:border-slate-800">
            <Button type="button" variant="outline" onClick={() => setIsScholarshipModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" className="bg-indigo-600 text-white">
              Apply Concession
            </Button>
          </div>
        </form>
      </Modal>

      {/* Delete Student Confirmation Modal */}
      <Modal
        isOpen={isDeleteModalOpen}
        onClose={() => setIsDeleteModalOpen(false)}
        title="Delete Student"
        description="This action will mark the student as inactive"
        maxWidth="sm"
      >
        <div className="space-y-4">
          <div className="p-4 rounded-xl bg-amber-950/60 border border-amber-800 text-amber-300 text-sm">
            <p className="font-semibold mb-1">Warning</p>
            <p className="text-xs">
              This will set the student status to INACTIVE. The student record and all associated data 
              (invoices, payments, fees) will be preserved but the student will not appear in active listings.
            </p>
          </div>

          <div className="bg-slate-50 dark:bg-slate-800/50 p-4 rounded-xl">
            <div className="text-sm">
              <p className="font-semibold text-slate-900 dark:text-white mb-1">{student.name}</p>
              <p className="text-xs text-slate-500">ID: {student.studentId}</p>
              <p className="text-xs text-slate-500">Class: {student.class.name} - {student.section.name}</p>
            </div>
          </div>

          <div className="pt-4 flex justify-end gap-3 border-t border-slate-100 dark:border-slate-800">
            <Button type="button" variant="outline" onClick={() => setIsDeleteModalOpen(false)}>
              Cancel
            </Button>
            <Button
              onClick={handleDeleteStudent}
              disabled={isDeleting}
              className="bg-rose-600 hover:bg-rose-500 text-white"
            >
              {isDeleting ? "Deleting..." : "Confirm Delete"}
            </Button>
          </div>
        </div>
      </Modal>
    </AppShell>
  );
}
