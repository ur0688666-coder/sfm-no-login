"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { AppShell } from "@/components/layout/app-shell";
import {
  Users,
  Search,
  Plus,
  Filter,
  Eye,
  ChevronLeft,
  ChevronRight,
  UserPlus,
  FileSpreadsheet,
  Upload,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input, Label, Select } from "@/components/ui/input";
import { StatusBadge } from "@/components/ui/status-badge";
import { Modal } from "@/components/ui/modal";

interface ClassOption {
  id: string;
  name: string;
  sections: Array<{ id: string; name: string }>;
}

interface Student {
  id: string;
  studentId: string;
  rollNumber: string;
  name: string;
  fatherName: string;
  motherName: string;
  cnic: string;
  phone: string;
  address: string;
  classId: string;
  sectionId: string;
  class: { name: string };
  section: { name: string };
  status: string;
  admissionDate: string;
}

export default function StudentsPage() {
  const [students, setStudents] = useState<Student[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [classes, setClasses] = useState<ClassOption[]>([]);
  const [search, setSearch] = useState("");
  const [selectedClass, setSelectedClass] = useState("");
  const [selectedStatus, setSelectedStatus] = useState("");
  const [loading, setLoading] = useState(true);

  // Modal State
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [creatingClass, setCreatingClass] = useState(false);
  const [newClassName, setNewClassName] = useState("");
  const [newSectionNames, setNewSectionNames] = useState("A");
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [photoPreview, setPhotoPreview] = useState<string | null>(null);

  const [formData, setFormData] = useState({
    studentId: "HPS-2026-1001",
    rollNumber: "01",
    name: "",
    fatherName: "",
    motherName: "",
    cnic: "35202-0000000-0",
    phone: "03000000000",
    address: "",
    classId: "",
    sectionId: "",
    admissionDate: "2026-04-08",
    notes: "",
  });

  const openAddModal = () => {
    setFormData((prev) => ({
      ...prev,
      studentId: `HPS-2026-${Math.floor(1000 + Math.random() * 9000)}`,
      admissionDate: new Date().toISOString().slice(0, 10),
    }));
    setPhotoFile(null);
    setPhotoPreview(null);
    setIsAddModalOpen(true);
  };

  const handlePhotoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 5 * 1024 * 1024) {
        setFormError("Photo size must be less than 5MB");
        return;
      }
      if (!["image/jpeg", "image/png", "image/jpg"].includes(file.type)) {
        setFormError("Photo must be JPG or PNG format");
        return;
      }
      setPhotoFile(file);
      setPhotoPreview(URL.createObjectURL(file));
      setFormError(null);
    }
  };

  const removePhoto = () => {
    setPhotoFile(null);
    setPhotoPreview(null);
  };

  const fetchClasses = async () => {
    try {
      const res = await fetch("/api/classes");
      if (res.ok) {
        const data = await res.json();
        setClasses(data);
        if (data.length > 0) {
          setFormData((prev) => ({
            ...prev,
            classId: data[0].id,
            sectionId: data[0].sections[0]?.id || "",
          }));
        }
      }
    } catch (e) {
      console.error(e);
    }
  };

  const fetchStudents = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (search) params.set("q", search);
      if (selectedClass) params.set("classId", selectedClass);
      if (selectedStatus) params.set("status", selectedStatus);
      params.set("page", page.toString());
      params.set("pageSize", "10");

      const res = await fetch(`/api/students?${params.toString()}`);
      if (res.ok) {
        const data = await res.json();
        setStudents(data.items);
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
    fetchStudents();
  }, [search, selectedClass, selectedStatus, page]);

  const handleClassChange = (classId: string) => {
    const targetClass = classes.find((c) => c.id === classId);
    setFormData((prev) => ({
      ...prev,
      classId,
      sectionId: targetClass?.sections[0]?.id || "",
    }));
  };

  const handleCreateClass = async () => {
    setFormError(null);
    const sections = newSectionNames.split(",").map((name) => name.trim()).filter(Boolean);
    if (!newClassName.trim() || sections.length === 0) {
      setFormError("Enter a class name and at least one section.");
      return;
    }

    setCreatingClass(true);
    try {
      const res = await fetch("/api/classes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: newClassName.trim(), sections }),
      });
      const result = await res.json().catch(() => null);
      if (!res.ok) throw new Error(result?.error || "Could not create class");

      const updatedClasses = await fetch("/api/classes").then((response) => response.json());
      setClasses(updatedClasses);
      setFormData((prev) => ({
        ...prev,
        classId: result.id,
        sectionId: result.sections[0]?.id ?? "",
      }));
      setNewClassName("");
      setNewSectionNames("A");
    } catch (err) {
      setFormError(err instanceof Error ? err.message : "Could not create class");
    } finally {
      setCreatingClass(false);
    }
  };

  const handleCreateStudent = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    if (!formData.classId || !formData.sectionId) {
      setFormError("Create a class and at least one section before registering a student.");
      return;
    }
    setSubmitting(true);

    try {
      const res = await fetch("/api/students", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(formData),
      });

      const result = await res.json();
      if (!res.ok) throw new Error(result.error || "Failed to create student");

      // Upload photo if provided
      if (photoFile && result.id) {
        const photoFormData = new FormData();
        photoFormData.append("photo", photoFile);

        const photoRes = await fetch(`/api/students/${result.id}/photo`, {
          method: "POST",
          body: photoFormData,
        });

        if (!photoRes.ok) {
          console.error("Failed to upload photo, but student was created");
        }
      }

      setIsAddModalOpen(false);
      fetchStudents();
    } catch (err: any) {
      setFormError(err.message || "An error occurred");
    } finally {
      setSubmitting(false);
    }
  };

  const activeClassSections = classes.find((c) => c.id === formData.classId)?.sections || [];

  return (
    <AppShell>
      <div className="space-y-6">
        {/* Page Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-slate-900 dark:text-white tracking-tight">Student Directory</h1>
            <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
              Manage student enrollments, profiles, and class assignments
            </p>
          </div>

          <Button
            onClick={openAddModal}
            className="bg-indigo-600 hover:bg-indigo-500 text-white gap-2 shadow-md shadow-indigo-600/20"
          >
            <UserPlus className="w-4 h-4" />
            <span>Register New Student</span>
          </Button>
        </div>

        {/* Filters & Search Toolbar */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 rounded-2xl shadow-xs flex flex-col md:flex-row items-center gap-4">
          <div className="relative flex-1 w-full">
            <Search className="w-4 h-4 absolute left-3.5 top-3 text-slate-400" />
            <Input
              placeholder="Search by student name, ID, father name, CNIC, phone..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-10"
            />
          </div>

          <div className="flex items-center gap-3 w-full md:w-auto">
            <Select
              value={selectedClass}
              onChange={(e) => setSelectedClass(e.target.value)}
              className="w-full md:w-44"
            >
              <option value="">All Classes</option>
              {classes.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </Select>

            <Select
              value={selectedStatus}
              onChange={(e) => setSelectedStatus(e.target.value)}
              className="w-full md:w-36"
            >
              <option value="">All Statuses</option>
              <option value="ACTIVE">ACTIVE</option>
              <option value="INACTIVE">INACTIVE</option>
              <option value="WITHDRAWN">WITHDRAWN</option>
            </Select>
          </div>
        </div>

        {/* Students Table */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden shadow-xs">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/50 text-[11px] font-semibold uppercase text-slate-500">
                  <th className="py-3.5 px-6">Student Info</th>
                  <th className="py-3.5 px-6">ID & Roll</th>
                  <th className="py-3.5 px-6">Class & Section</th>
                  <th className="py-3.5 px-6">Guardian / Phone</th>
                  <th className="py-3.5 px-6">Status</th>
                  <th className="py-3.5 px-6 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-sm">
                {loading ? (
                  <tr>
                    <td colSpan={6} className="py-12 text-center text-slate-400">
                      <div className="w-6 h-6 border-2 border-indigo-500 border-t-transparent rounded-full animate-spin mx-auto mb-2" />
                      Loading students...
                    </td>
                  </tr>
                ) : students.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-12 text-center text-slate-400">
                      No students found matching search filters.
                    </td>
                  </tr>
                ) : (
                  students.map((student) => (
                    <tr key={student.id} className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition-colors">
                      <td className="py-4 px-6">
                        <div className="flex items-center gap-3">
                          <div className="w-9 h-9 rounded-full bg-gradient-to-tr from-indigo-500 to-blue-500 text-white font-bold text-sm flex items-center justify-center shrink-0">
                            {student.name.charAt(0)}
                          </div>
                          <div>
                            <span className="font-semibold text-slate-900 dark:text-white block">{student.name}</span>
                            <span className="text-xs text-slate-400">CNIC: {student.cnic}</span>
                          </div>
                        </div>
                      </td>
                      <td className="py-4 px-6">
                        <span className="font-mono text-xs font-semibold text-slate-700 dark:text-slate-300 block">
                          {student.studentId}
                        </span>
                        <span className="text-xs text-slate-500">Roll #{student.rollNumber}</span>
                      </td>
                      <td className="py-4 px-6">
                        <span className="font-medium text-slate-800 dark:text-slate-200 block">{student.class.name}</span>
                        <span className="text-xs text-slate-400">Sec {student.section.name}</span>
                      </td>
                      <td className="py-4 px-6">
                        <span className="font-medium text-slate-800 dark:text-slate-200 block">{student.fatherName}</span>
                        <span className="text-xs text-slate-500">{student.phone}</span>
                      </td>
                      <td className="py-4 px-6">
                        <StatusBadge status={student.status} />
                      </td>
                      <td className="py-4 px-6 text-right">
                        <Link href={`/students/${student.id}`}>
                          <Button variant="outline" size="sm" className="gap-1.5 text-xs">
                            <Eye className="w-3.5 h-3.5" />
                            <span>View Profile</span>
                          </Button>
                        </Link>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          {/* Pagination Footer */}
          <div className="p-4 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between text-xs text-slate-500">
            <span>Showing {students.length} of {total} students</span>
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

      {/* Add Student Modal */}
      <Modal
        isOpen={isAddModalOpen}
        onClose={() => setIsAddModalOpen(false)}
        title="Register New Student"
        description="Enter student and guardian admission information"
        maxWidth="lg"
      >
        <form onSubmit={handleCreateStudent} className="space-y-4">
          {formError && (
            <div className="p-3 rounded-xl bg-rose-950/60 border border-rose-800 text-rose-300 text-xs font-medium">
              {formError}
            </div>
          )}

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1">
              <Label className="text-xs">Student ID</Label>
              <Input
                required
                value={formData.studentId}
                onChange={(e) => setFormData({ ...formData, studentId: e.target.value })}
              />
            </div>
            <div className="space-y-1">
              <Label className="text-xs">Roll Number</Label>
              <Input
                required
                value={formData.rollNumber}
                onChange={(e) => setFormData({ ...formData, rollNumber: e.target.value })}
              />
            </div>
          </div>

          {classes.length === 0 && (
            <div className="space-y-3 rounded-xl border border-amber-200 bg-amber-50 p-4 dark:border-amber-900 dark:bg-amber-950/30">
              <p className="text-sm font-semibold text-amber-900 dark:text-amber-200">Set up a class first</p>
              <p className="text-xs text-amber-800 dark:text-amber-300">
                This test database has no classes yet. Add a class and its sections to continue.
              </p>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <Label className="text-xs">Class Name</Label>
                  <Input value={newClassName} onChange={(e) => setNewClassName(e.target.value)} placeholder="e.g. Grade 1" />
                </div>
                <div className="space-y-1">
                  <Label className="text-xs">Sections (comma-separated)</Label>
                  <Input value={newSectionNames} onChange={(e) => setNewSectionNames(e.target.value)} placeholder="A, B" />
                </div>
              </div>
              <Button type="button" variant="outline" disabled={creatingClass} onClick={handleCreateClass}>
                {creatingClass ? "Creating..." : "Create Class"}
              </Button>
            </div>
          )}

          <div className="space-y-1">
            <Label className="text-xs">Full Student Name</Label>
            <Input
              required
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1">
              <Label className="text-xs">Father's Name</Label>
              <Input
                required
                value={formData.fatherName}
                onChange={(e) => setFormData({ ...formData, fatherName: e.target.value })}
              />
            </div>
            <div className="space-y-1">
              <Label className="text-xs">Mother's Name</Label>
              <Input
                required
                value={formData.motherName}
                onChange={(e) => setFormData({ ...formData, motherName: e.target.value })}
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1">
              <Label className="text-xs">B-Form / CNIC</Label>
              <Input
                required
                value={formData.cnic}
                onChange={(e) => setFormData({ ...formData, cnic: e.target.value })}
              />
            </div>
            <div className="space-y-1">
              <Label className="text-xs">Contact Phone</Label>
              <Input
                required
                value={formData.phone}
                onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1">
              <Label className="text-xs">Assign Class</Label>
              <Select
                value={formData.classId}
                onChange={(e) => handleClassChange(e.target.value)}
              >
                {classes.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </Select>
            </div>
            <div className="space-y-1">
              <Label className="text-xs">Assign Section</Label>
              <Select
                value={formData.sectionId}
                onChange={(e) => setFormData({ ...formData, sectionId: e.target.value })}
              >
                {activeClassSections.map((s) => (
                  <option key={s.id} value={s.id}>
                    Section {s.name}
                  </option>
                ))}
              </Select>
            </div>
          </div>

          <div className="space-y-1">
            <Label className="text-xs">Residential Address</Label>
            <Input
              required
              value={formData.address}
              onChange={(e) => setFormData({ ...formData, address: e.target.value })}
            />
          </div>

          <div className="space-y-1">
            <Label className="text-xs">Student Photo (Optional)</Label>
            <div className="flex items-start gap-4">
              {photoPreview ? (
                <div className="relative">
                  <img
                    src={photoPreview}
                    alt="Preview"
                    className="w-24 h-24 rounded-lg object-cover border-2 border-slate-200 dark:border-slate-700"
                  />
                  <button
                    type="button"
                    onClick={removePhoto}
                    className="absolute -top-2 -right-2 w-6 h-6 bg-rose-500 text-white rounded-full flex items-center justify-center hover:bg-rose-600 transition-colors"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              ) : (
                <label className="w-24 h-24 border-2 border-dashed border-slate-300 dark:border-slate-700 rounded-lg flex flex-col items-center justify-center cursor-pointer hover:border-indigo-400 hover:bg-indigo-50 dark:hover:bg-indigo-950/20 transition-colors">
                  <Upload className="w-6 h-6 text-slate-400 mb-1" />
                  <span className="text-[10px] text-slate-500">Upload</span>
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/jpg"
                    onChange={handlePhotoChange}
                    className="hidden"
                  />
                </label>
              )}
              <div className="flex-1 text-xs text-slate-500 dark:text-slate-400">
                <p className="mb-1">• Max size: 5MB</p>
                <p>• Formats: JPG, PNG</p>
              </div>
            </div>
          </div>

          <div className="pt-4 flex justify-end gap-3 border-t border-slate-100 dark:border-slate-800">
            <Button type="button" variant="outline" onClick={() => setIsAddModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={submitting} className="bg-indigo-600 text-white">
              {submitting ? "Saving..." : "Save Student"}
            </Button>
          </div>
        </form>
      </Modal>
    </AppShell>
  );
}
