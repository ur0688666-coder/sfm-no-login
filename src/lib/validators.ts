import { z } from "zod";

export const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(6),
});

export const studentSchema = z.object({
  studentId: z.string().min(3),
  rollNumber: z.string().min(1),
  name: z.string().min(2),
  fatherName: z.string().min(2),
  motherName: z.string().min(2),
  cnic: z.string().min(5),
  phone: z.string().min(7),
  address: z.string().min(5),
  classId: z.string().min(1),
  sectionId: z.string().min(1),
  admissionDate: z.string().min(4),
  notes: z.string().optional(),
  status: z.enum(["ACTIVE", "INACTIVE", "WITHDRAWN"]).optional(),
});

export const feeTypeSchema = z.object({
  name: z.string().min(2),
  category: z.enum(["MONTHLY", "ADMISSION", "EXAM", "TRANSPORT", "HOSTEL", "CUSTOM"]),
  description: z.string().optional(),
  isRecurring: z.boolean().optional(),
  isActive: z.boolean().optional(),
});

export const feeStructureSchema = z.object({
  feeTypeId: z.string(),
  classId: z.string(),
  academicYearId: z.string(),
  amount: z.number().nonnegative(),
  dueDay: z.number().int().min(1).max(28).optional(),
});

export const paymentSchema = z.object({
  studentId: z.string(),
  invoiceId: z.string().optional(),
  amount: z.number().positive(),
  method: z.enum(["CASH", "BANK", "CARD", "ONLINE", "CHEQUE"]),
  reference: z.string().optional(),
  notes: z.string().optional(),
  paidAt: z.string().optional(),
});

export const userSchema = z.object({
  email: z.string().email(),
  name: z.string().min(2),
  password: z.string().min(8).optional(),
  role: z.enum(["SUPER_ADMIN", "ADMIN", "ACCOUNTANT", "STAFF"]),
  status: z.enum(["ACTIVE", "INACTIVE"]).optional(),
});

export const scholarshipSchema = z.object({
  studentId: z.string(),
  name: z.string().min(2),
  type: z.enum(["PERCENT", "FIXED"]),
  value: z.number().nonnegative(),
  startDate: z.string(),
  endDate: z.string().optional(),
  notes: z.string().optional(),
  isActive: z.boolean().optional(),
});

export const discountSchema = z.object({
  studentId: z.string(),
  invoiceId: z.string().optional(),
  reason: z.string().min(2),
  type: z.enum(["PERCENT", "FIXED"]),
  value: z.number().nonnegative(),
});

export const fineSchema = z.object({
  studentId: z.string(),
  invoiceId: z.string().optional(),
  reason: z.string().min(2),
  amount: z.number().positive(),
});
