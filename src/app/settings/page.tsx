"use client";

import React, { useEffect, useState } from "react";
import { AppShell } from "@/components/layout/app-shell";
import { Settings, School, Calendar, Save, CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input, Label } from "@/components/ui/input";
import { StatusBadge } from "@/components/ui/status-badge";
import { Modal } from "@/components/ui/modal";

interface SchoolSetting {
  id: string;
  name: string;
  motto?: string;
  address: string;
  phone: string;
  email: string;
  website?: string;
  currency: string;
  currencySymbol: string;
  lateFineAmount: number;
  lateFineAfterDays: number;
  invoicePrefix: string;
  receiptPrefix: string;
}

interface AcademicYear {
  id: string;
  name: string;
  startDate: string;
  endDate: string;
  isActive: boolean;
}

export default function SettingsPage() {
  const [settings, setSettings] = useState<SchoolSetting | null>(null);
  const [years, setYears] = useState<AcademicYear[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  // New Year Modal
  const [isYearModalOpen, setIsYearModalOpen] = useState(false);
  const [yearName, setYearName] = useState("");
  const [startDate, setStartDate] = useState("2026-04-01");
  const [endDate, setEndDate] = useState("2027-03-31");

  const fetchSettings = async () => {
    setLoading(true);
    try {
      const [settRes, yearRes] = await Promise.all([
        fetch("/api/settings"),
        fetch("/api/academic-years"),
      ]);

      if (settRes.ok) {
        const data = await settRes.json();
        setSettings(data.settings || data);
      }
      if (yearRes.ok) setYears(await yearRes.json());
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSettings();
  }, []);

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!settings) return;
    setSaving(true);
    setSaved(false);

    try {
      const res = await fetch("/api/settings", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(settings),
      });

      if (res.ok) {
        const updated = await res.json();
        setSettings(updated);
        setSaved(true);
        setTimeout(() => setSaved(false), 3000);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setSaving(false);
    }
  };

  const handleCreateYear = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await fetch("/api/academic-years", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: yearName, startDate, endDate, isActive: true }),
      });

      if (res.ok) {
        setIsYearModalOpen(false);
        setYearName("");
        fetchSettings();
      }
    } catch (e) {
      console.error(e);
    }
  };

  return (
    <AppShell>
      <div className="space-y-8">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white tracking-tight">School Settings & Academic Years</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Configure institute details, late fee policy, and session management
          </p>
        </div>

        {saved && (
          <div className="p-4 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 text-xs font-semibold text-emerald-800 dark:text-emerald-300 flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
            <span>School settings updated successfully!</span>
          </div>
        )}

        {loading || !settings ? (
          <div className="py-12 text-center text-slate-400">Loading settings...</div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            {/* School Profile Form */}
            <form onSubmit={handleSaveSettings} className="lg:col-span-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 rounded-2xl shadow-xs space-y-6">
              <h2 className="text-base font-bold text-slate-900 dark:text-white pb-3 border-b border-slate-100 dark:border-slate-800">
                School Information & Fee Policies
              </h2>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <Label className="text-xs">School Name</Label>
                  <Input
                    required
                    value={settings.name}
                    onChange={(e) => setSettings({ ...settings, name: e.target.value })}
                  />
                </div>
                <div className="space-y-1">
                  <Label className="text-xs">Motto / Tagline</Label>
                  <Input
                    value={settings.motto || ""}
                    onChange={(e) => setSettings({ ...settings, motto: e.target.value })}
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <Label className="text-xs">Official Email</Label>
                  <Input
                    type="email"
                    required
                    value={settings.email}
                    onChange={(e) => setSettings({ ...settings, email: e.target.value })}
                  />
                </div>
                <div className="space-y-1">
                  <Label className="text-xs">Phone Number</Label>
                  <Input
                    required
                    value={settings.phone}
                    onChange={(e) => setSettings({ ...settings, phone: e.target.value })}
                  />
                </div>
              </div>

              <div className="space-y-1">
                <Label className="text-xs">Physical Address</Label>
                <Input
                  required
                  value={settings.address}
                  onChange={(e) => setSettings({ ...settings, address: e.target.value })}
                />
              </div>

              <div className="pt-4 border-t border-slate-100 dark:border-slate-800">
                <h3 className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-4">
                  Late Fee Rules & Currency
                </h3>

                <div className="grid grid-cols-3 gap-4">
                  <div className="space-y-1">
                    <Label className="text-xs">Currency Symbol</Label>
                    <Input
                      required
                      value={settings.currencySymbol}
                      onChange={(e) => setSettings({ ...settings, currencySymbol: e.target.value })}
                    />
                  </div>
                  <div className="space-y-1">
                    <Label className="text-xs">Late Fine Amount (Rs)</Label>
                    <Input
                      type="number"
                      required
                      value={settings.lateFineAmount}
                      onChange={(e) => setSettings({ ...settings, lateFineAmount: Number(e.target.value) })}
                    />
                  </div>
                  <div className="space-y-1">
                    <Label className="text-xs">Grace Days After Due</Label>
                    <Input
                      type="number"
                      required
                      value={settings.lateFineAfterDays}
                      onChange={(e) => setSettings({ ...settings, lateFineAfterDays: Number(e.target.value) })}
                    />
                  </div>
                </div>
              </div>

              <div className="pt-4 flex justify-end">
                <Button type="submit" disabled={saving} className="bg-indigo-600 hover:bg-indigo-500 text-white gap-2">
                  <Save className="w-4 h-4" />
                  <span>{saving ? "Saving..." : "Save Settings"}</span>
                </Button>
              </div>
            </form>

            {/* Academic Years Manager Card */}
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 rounded-2xl shadow-xs space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-base font-bold text-slate-900 dark:text-white">Academic Years</h2>
                <Button size="sm" variant="outline" onClick={() => setIsYearModalOpen(true)}>
                  New Year
                </Button>
              </div>

              <div className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
                {years.map((y) => (
                  <div key={y.id} className="py-3 flex items-center justify-between">
                    <div>
                      <span className="font-bold text-slate-900 dark:text-white block">{y.name}</span>
                      <span className="text-[10px] text-slate-400">
                        {new Date(y.startDate).toLocaleDateString()} — {new Date(y.endDate).toLocaleDateString()}
                      </span>
                    </div>
                    <StatusBadge status={y.isActive ? "ACTIVE" : "INACTIVE"} />
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* New Academic Year Modal */}
      <Modal
        isOpen={isYearModalOpen}
        onClose={() => setIsYearModalOpen(false)}
        title="Add Academic Year Session"
        description="Create and activate a new school academic session"
      >
        <form onSubmit={handleCreateYear} className="space-y-4">
          <div className="space-y-1">
            <Label className="text-xs">Academic Session Name</Label>
            <Input
              required
              placeholder="e.g. 2026-2027"
              value={yearName}
              onChange={(e) => setYearName(e.target.value)}
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1">
              <Label className="text-xs">Start Date</Label>
              <Input
                type="date"
                required
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
              />
            </div>
            <div className="space-y-1">
              <Label className="text-xs">End Date</Label>
              <Input
                type="date"
                required
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
              />
            </div>
          </div>

          <div className="pt-4 flex justify-end gap-3 border-t border-slate-100 dark:border-slate-800">
            <Button type="button" variant="outline" onClick={() => setIsYearModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" className="bg-indigo-600 text-white">
              Create & Set Active
            </Button>
          </div>
        </form>
      </Modal>
    </AppShell>
  );
}
