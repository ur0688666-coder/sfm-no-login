"use client";

import React, { useEffect, useState } from "react";
import { AppShell } from "@/components/layout/app-shell";
import { Sliders, Plus, Check, Edit2, ShieldAlert } from "lucide-react";
import { formatMoney } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input, Label, Select } from "@/components/ui/input";
import { StatusBadge } from "@/components/ui/status-badge";
import { Modal } from "@/components/ui/modal";

interface FeeType {
  id: string;
  name: string;
  category: "MONTHLY" | "ADMISSION" | "EXAM" | "TRANSPORT" | "HOSTEL" | "CUSTOM";
  description?: string;
  isRecurring: boolean;
  isActive: boolean;
}

interface FeeStructure {
  id: string;
  feeTypeId: string;
  classId: string;
  academicYearId: string;
  amount: number;
  dueDay: number;
  feeType: FeeType;
  class: { name: string };
}

interface AcademicYear {
  id: string;
  name: string;
  isActive: boolean;
}

interface ClassItem {
  id: string;
  name: string;
}

export default function FeeStructuresPage() {
  const [activeTab, setActiveTab] = useState<"structures" | "types">("structures");

  const [feeTypes, setFeeTypes] = useState<FeeType[]>([]);
  const [structures, setStructures] = useState<FeeStructure[]>([]);
  const [academicYears, setAcademicYears] = useState<AcademicYear[]>([]);
  const [classes, setClasses] = useState<ClassItem[]>([]);
  const [selectedYearId, setSelectedYearId] = useState("");
  const [loading, setLoading] = useState(true);

  // Modal State for New Fee Type
  const [isTypeModalOpen, setIsTypeModalOpen] = useState(false);
  const [typeName, setTypeName] = useState("");
  const [typeCategory, setTypeCategory] = useState<FeeType["category"]>("MONTHLY");
  const [typeDescription, setTypeDescription] = useState("");
  const [typeRecurring, setTypeRecurring] = useState(true);

  // Modal State for Fee Structure Entry
  const [isStructureModalOpen, setIsStructureModalOpen] = useState(false);
  const [structFeeTypeId, setStructFeeTypeId] = useState("");
  const [structClassId, setStructClassId] = useState("");
  const [structAmount, setStructAmount] = useState("");
  const [structDueDay, setStructDueDay] = useState("10");

  const fetchData = async () => {
    setLoading(true);
    try {
      const [typesRes, yearsRes, classesRes] = await Promise.all([
        fetch("/api/fee-types"),
        fetch("/api/academic-years"),
        fetch("/api/classes"),
      ]);

      if (typesRes.ok) setFeeTypes(await typesRes.json());
      if (yearsRes.ok) {
        const years = await yearsRes.json();
        setAcademicYears(years);
        const active = years.find((y: AcademicYear) => y.isActive);
        if (active) setSelectedYearId(active.id);
        else if (years.length > 0) setSelectedYearId(years[0].id);
      }
      if (classesRes.ok) setClasses(await classesRes.json());
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const fetchStructures = async () => {
    if (!selectedYearId) return;
    try {
      const res = await fetch(`/api/fee-structures?academicYearId=${selectedYearId}`);
      if (res.ok) setStructures(await res.json());
    } catch (e) {
      console.error(e);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  useEffect(() => {
    fetchStructures();
  }, [selectedYearId]);

  const handleCreateFeeType = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await fetch("/api/fee-types", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: typeName,
          category: typeCategory,
          description: typeDescription || undefined,
          isRecurring: typeRecurring,
        }),
      });

      if (res.ok) {
        setIsTypeModalOpen(false);
        setTypeName("");
        fetchData();
      }
    } catch (e) {
      console.error(e);
    }
  };

  const handleCreateStructure = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await fetch("/api/fee-structures", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          feeTypeId: structFeeTypeId,
          classId: structClassId,
          academicYearId: selectedYearId,
          amount: Number(structAmount),
          dueDay: Number(structDueDay),
        }),
      });

      if (res.ok) {
        setIsStructureModalOpen(false);
        setStructAmount("");
        fetchStructures();
      }
    } catch (e) {
      console.error(e);
    }
  };

  return (
    <AppShell>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-slate-900 dark:text-white tracking-tight">Fee Setup & Rules</h1>
            <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
              Configure fee categories, tuition structures per class, and billing due dates
            </p>
          </div>

          <div className="flex items-center gap-3">
            {activeTab === "structures" ? (
              <Button
                onClick={() => {
                  if (feeTypes.length > 0) setStructFeeTypeId(feeTypes[0].id);
                  if (classes.length > 0) setStructClassId(classes[0].id);
                  setIsStructureModalOpen(true);
                }}
                className="bg-indigo-600 hover:bg-indigo-500 text-white gap-2 shadow-md shadow-indigo-600/20"
              >
                <Plus className="w-4 h-4" />
                <span>Add Class Fee Structure</span>
              </Button>
            ) : (
              <Button
                onClick={() => setIsTypeModalOpen(true)}
                className="bg-indigo-600 hover:bg-indigo-500 text-white gap-2 shadow-md shadow-indigo-600/20"
              >
                <Plus className="w-4 h-4" />
                <span>Add New Fee Type</span>
              </Button>
            )}
          </div>
        </div>

        {/* Tab Navigation */}
        <div className="flex items-center gap-4 border-b border-slate-200 dark:border-slate-800">
          <button
            onClick={() => setActiveTab("structures")}
            className={`pb-3 text-sm font-semibold border-b-2 transition-all ${
              activeTab === "structures"
                ? "border-indigo-600 text-indigo-600 dark:text-indigo-400"
                : "border-transparent text-slate-500 hover:text-slate-800"
            }`}
          >
            Class Fee Structures
          </button>
          <button
            onClick={() => setActiveTab("types")}
            className={`pb-3 text-sm font-semibold border-b-2 transition-all ${
              activeTab === "types"
                ? "border-indigo-600 text-indigo-600 dark:text-indigo-400"
                : "border-transparent text-slate-500 hover:text-slate-800"
            }`}
          >
            Fee Categories & Types
          </button>
        </div>

        {/* Structures View */}
        {activeTab === "structures" && (
          <div className="space-y-6">
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 rounded-2xl shadow-xs flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-500">Active Academic Year Session</span>
              <Select
                value={selectedYearId}
                onChange={(e) => setSelectedYearId(e.target.value)}
                className="w-48"
              >
                {academicYears.map((y) => (
                  <option key={y.id} value={y.id}>
                    {y.name} {y.isActive ? "(Active)" : ""}
                  </option>
                ))}
              </Select>
            </div>

            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden shadow-xs">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/50 font-semibold uppercase text-slate-500">
                      <th className="py-3.5 px-6">Class</th>
                      <th className="py-3.5 px-6">Fee Type</th>
                      <th className="py-3.5 px-6">Category</th>
                      <th className="py-3.5 px-6">Monthly Amount</th>
                      <th className="py-3.5 px-6">Due Day</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {structures.length === 0 ? (
                      <tr>
                        <td colSpan={5} className="py-12 text-center text-slate-400">
                          No fee structures configured for this academic year yet.
                        </td>
                      </tr>
                    ) : (
                      structures.map((s) => (
                        <tr key={s.id} className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40">
                          <td className="py-4 px-6 font-bold text-slate-900 dark:text-white">{s.class.name}</td>
                          <td className="py-4 px-6 font-semibold text-slate-800 dark:text-slate-200">{s.feeType.name}</td>
                          <td className="py-4 px-6">
                            <StatusBadge status={s.feeType.category} />
                          </td>
                          <td className="py-4 px-6 font-mono font-bold text-indigo-600 dark:text-indigo-400">
                            {formatMoney(s.amount)}
                          </td>
                          <td className="py-4 px-6 text-slate-500 font-mono">Day {s.dueDay} of month</td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* Fee Types View */}
        {activeTab === "types" && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {feeTypes.map((type) => (
              <div key={type.id} className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 rounded-2xl shadow-xs space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="font-bold text-base text-slate-900 dark:text-white">{type.name}</h3>
                  <StatusBadge status={type.category} />
                </div>
                <p className="text-xs text-slate-500">{type.description || "Standard billing fee component"}</p>
                <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs text-slate-400">
                  <span>Recurring: {type.isRecurring ? "Yes (Monthly)" : "No (One-time)"}</span>
                  <StatusBadge status={type.isActive ? "ACTIVE" : "INACTIVE"} />
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* New Fee Type Modal */}
      <Modal
        isOpen={isTypeModalOpen}
        onClose={() => setIsTypeModalOpen(false)}
        title="Create Fee Category"
        description="Define new fee category (e.g. Tuition, Transport, Hostel, Lab)"
      >
        <form onSubmit={handleCreateFeeType} className="space-y-4">
          <div className="space-y-1">
            <Label className="text-xs">Fee Name</Label>
            <Input
              required
              placeholder="e.g. Computer Lab Fee"
              value={typeName}
              onChange={(e) => setTypeName(e.target.value)}
            />
          </div>

          <div className="space-y-1">
            <Label className="text-xs">Category</Label>
            <Select value={typeCategory} onChange={(e) => setTypeCategory(e.target.value as any)}>
              <option value="MONTHLY">MONTHLY TUITION</option>
              <option value="ADMISSION">ADMISSION FEE</option>
              <option value="EXAM">EXAM FEE</option>
              <option value="TRANSPORT">TRANSPORT FEE</option>
              <option value="HOSTEL">HOSTEL FEE</option>
              <option value="CUSTOM">CUSTOM / OTHER</option>
            </Select>
          </div>

          <div className="space-y-1">
            <Label className="text-xs">Description</Label>
            <Input
              placeholder="Description of fee applicability..."
              value={typeDescription}
              onChange={(e) => setTypeDescription(e.target.value)}
            />
          </div>

          <div className="flex items-center gap-2 pt-2">
            <input
              type="checkbox"
              id="recurring"
              checked={typeRecurring}
              onChange={(e) => setTypeRecurring(e.target.checked)}
              className="rounded border-slate-300"
            />
            <Label htmlFor="recurring" className="text-xs">Recurring Monthly Fee</Label>
          </div>

          <div className="pt-4 flex justify-end gap-3 border-t border-slate-100 dark:border-slate-800">
            <Button type="button" variant="outline" onClick={() => setIsTypeModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" className="bg-indigo-600 text-white">
              Create Fee Type
            </Button>
          </div>
        </form>
      </Modal>

      {/* New Structure Modal */}
      <Modal
        isOpen={isStructureModalOpen}
        onClose={() => setIsStructureModalOpen(false)}
        title="Set Class Fee Amount"
        description="Set amount for a fee type for a specific class"
      >
        <form onSubmit={handleCreateStructure} className="space-y-4">
          <div className="space-y-1">
            <Label className="text-xs">Select Fee Type</Label>
            <Select value={structFeeTypeId} onChange={(e) => setStructFeeTypeId(e.target.value)}>
              {feeTypes.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name}
                </option>
              ))}
            </Select>
          </div>

          <div className="space-y-1">
            <Label className="text-xs">Target Class</Label>
            <Select value={structClassId} onChange={(e) => setStructClassId(e.target.value)}>
              {classes.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </Select>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1">
              <Label className="text-xs">Fee Amount (PKR)</Label>
              <Input
                type="number"
                required
                placeholder="4500"
                value={structAmount}
                onChange={(e) => setStructAmount(e.target.value)}
              />
            </div>

            <div className="space-y-1">
              <Label className="text-xs">Due Day of Month</Label>
              <Input
                type="number"
                required
                min={1}
                max={28}
                value={structDueDay}
                onChange={(e) => setStructDueDay(e.target.value)}
              />
            </div>
          </div>

          <div className="pt-4 flex justify-end gap-3 border-t border-slate-100 dark:border-slate-800">
            <Button type="button" variant="outline" onClick={() => setIsStructureModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" className="bg-indigo-600 text-white">
              Save Structure
            </Button>
          </div>
        </form>
      </Modal>
    </AppShell>
  );
}
