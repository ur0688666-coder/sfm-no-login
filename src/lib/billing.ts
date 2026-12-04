import { InvoiceStatus, Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { padNumber, toNumber } from "@/lib/utils";

export async function nextNumber(prefix: string, count: number) {
  return `${prefix}-${new Date().getFullYear()}-${padNumber(count + 1, 4)}`;
}

export async function nextInvoiceNumber() {
  const settings = await prisma.schoolSetting.findUnique({ where: { id: "default" } });
  const prefix = settings?.invoicePrefix ?? "INV";
  const count = await prisma.invoice.count();
  const now = new Date();
  return `${prefix}-${now.getFullYear()}-${padNumber(now.getMonth() + 1, 2)}-${padNumber(count + 1, 4)}`;
}

export async function nextReceiptNumber() {
  const settings = await prisma.schoolSetting.findUnique({ where: { id: "default" } });
  const prefix = settings?.receiptPrefix ?? "RCPT";
  const count = await prisma.payment.count();
  return `${prefix}-${new Date().getFullYear()}-${padNumber(count + 1, 5)}`;
}

function applyDiscount(base: number, type: "PERCENT" | "FIXED", value: number) {
  if (type === "PERCENT") return Math.round(((base * value) / 100) * 100) / 100;
  return Math.min(base, value);
}

export async function generateMonthlyInvoices(input: {
  month: number;
  year: number;
  classId?: string;
  studentId?: string;
}) {
  const yearRecord = await prisma.academicYear.findFirst({ where: { isActive: true } });
  if (!yearRecord) throw new Error("No active academic year");
  const settings = await prisma.schoolSetting.findUnique({ where: { id: "default" } });

  const students = await prisma.student.findMany({
    where: {
      status: "ACTIVE",
      ...(input.classId ? { classId: input.classId } : {}),
      ...(input.studentId ? { id: input.studentId } : {}),
    },
    include: {
      customFees: { where: { isActive: true }, include: { feeType: true } },
      scholarships: { where: { isActive: true } },
    },
  });

  const created: string[] = [];
  const skipped: string[] = [];

  for (const student of students) {
    const existing = await prisma.invoice.findUnique({
      where: {
        studentId_periodMonth_periodYear: {
          studentId: student.id,
          periodMonth: input.month,
          periodYear: input.year,
        },
      },
    });
    if (existing) {
      skipped.push(student.studentId);
      continue;
    }

    const structures = await prisma.feeStructure.findMany({
      where: {
        classId: student.classId,
        academicYearId: yearRecord.id,
        feeType: { isActive: true, isRecurring: true },
      },
      include: { feeType: true },
    });

    const items: Prisma.InvoiceItemCreateWithoutInvoiceInput[] = [];
    let subtotal = 0;
    for (const structure of structures) {
      if (structure.feeType.category === "TRANSPORT" || structure.feeType.category === "HOSTEL") continue;
      const amount = toNumber(structure.amount);
      subtotal += amount;
      items.push({
        feeType: { connect: { id: structure.feeTypeId } },
        kind: "FEE",
        description: structure.feeType.name,
        amount,
      });
    }

    for (const custom of student.customFees) {
      const amount = toNumber(custom.amount);
      subtotal += amount;
      items.push({
        feeType: { connect: { id: custom.feeTypeId } },
        kind: "FEE",
        description: custom.feeType.name,
        amount,
      });
    }

    let scholarshipTotal = 0;
    for (const scholarship of student.scholarships) {
      const amount = applyDiscount(subtotal, scholarship.type, toNumber(scholarship.value));
      scholarshipTotal += amount;
      items.push({
        kind: "SCHOLARSHIP",
        description: `Scholarship: ${scholarship.name}`,
        amount: -amount,
      });
    }

    const dueDay = structures[0]?.dueDay ?? 10;
    const dueDate = new Date(input.year, input.month - 1, dueDay);
    const total = Math.max(0, subtotal - scholarshipTotal);

    const invoice = await prisma.invoice.create({
      data: {
        invoiceNumber: await nextInvoiceNumber(),
        studentId: student.id,
        classId: student.classId,
        academicYearId: yearRecord.id,
        periodMonth: input.month,
        periodYear: input.year,
        dueDate,
        status: total === 0 ? InvoiceStatus.PAID : InvoiceStatus.ISSUED,
        subtotal,
        discountTotal: 0,
        scholarshipTotal,
        fineTotal: 0,
        total,
        notes: settings ? `Late fine of ${settings.lateFineAmount} after ${settings.lateFineAfterDays} days` : undefined,
        items: { create: items },
      },
    });
    created.push(invoice.invoiceNumber);
  }

  return { created, skipped };
}

export async function refreshInvoiceTotals(invoiceId: string) {
  const invoice = await prisma.invoice.findUniqueOrThrow({
    where: { id: invoiceId },
    include: { items: true, payments: true },
  });
  const subtotal = invoice.items.filter((i: any) => i.kind === "FEE").reduce((s: number, i: any) => s + toNumber(i.amount), 0);
  const discountTotal = invoice.items.filter((i: any) => i.kind === "DISCOUNT").reduce((s: number, i: any) => s + Math.abs(toNumber(i.amount)), 0);
  const scholarshipTotal = invoice.items.filter((i: any) => i.kind === "SCHOLARSHIP").reduce((s: number, i: any) => s + Math.abs(toNumber(i.amount)), 0);
  const fineTotal = invoice.items.filter((i: any) => i.kind === "FINE").reduce((s: number, i: any) => s + toNumber(i.amount), 0);
  const total = Math.max(0, subtotal + fineTotal - discountTotal - scholarshipTotal);
  const paidAmount = invoice.payments.reduce((s: number, p: any) => s + toNumber(p.amount), 0);
  let status: InvoiceStatus = InvoiceStatus.ISSUED;
  if (paidAmount <= 0 && total > 0) status = new Date() > invoice.dueDate ? InvoiceStatus.OVERDUE : InvoiceStatus.ISSUED;
  else if (paidAmount > 0 && paidAmount < total) status = InvoiceStatus.PARTIAL;
  else if (paidAmount >= total) status = InvoiceStatus.PAID;
  if (invoice.status === InvoiceStatus.CANCELLED) status = InvoiceStatus.CANCELLED;

  return prisma.invoice.update({
    where: { id: invoiceId },
    data: { subtotal, discountTotal, scholarshipTotal, fineTotal, total, paidAmount, status },
  });
}
