import { PrismaClient, FeeCategory, Role, DiscountType, PaymentMethod } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  const passwordHash = await bcrypt.hash(process.env.SEED_ADMIN_PASSWORD ?? "Admin@12345", 12);

  const [superAdmin, accountant] = await Promise.all([
    prisma.user.upsert({
      where: { email: process.env.SEED_ADMIN_EMAIL ?? "admin@school.local" },
      update: {},
      create: {
        email: process.env.SEED_ADMIN_EMAIL ?? "admin@school.local",
        passwordHash,
        name: "School Administrator",
        role: Role.SUPER_ADMIN,
      },
    }),
    prisma.user.upsert({
      where: { email: "accounts@school.local" },
      update: {},
      create: {
        email: "accounts@school.local",
        passwordHash: await bcrypt.hash("Accounts@12345", 12),
        name: "Accounts Officer",
        role: Role.ACCOUNTANT,
      },
    }),
  ]);

  await prisma.schoolSetting.upsert({
    where: { id: "default" },
    update: {
      name: "Usman",
    },
    create: {
      id: "default",
      name: "Usman",
      motto: "Knowledge. Character. Excellence.",
      address: "Farooqabad, Punjab, Pakistan",
      phone: "+92 42 111 222 333",
      email: "info@usmanhighschool.edu.pk",
      website: "https://horizon.edu.pk",
      currency: "PKR",
      currencySymbol: "Rs",
      lateFineAmount: 200,
      lateFineAfterDays: 10,
    },
  });

  const year = await prisma.academicYear.upsert({
    where: { name: "2026-2027" },
    update: { isActive: true },
    create: {
      name: "2026-2027",
      startDate: new Date("2026-04-01"),
      endDate: new Date("2027-03-31"),
      isActive: true,
    },
  });

  const classNames = ["Playgroup", "Nursery", "KG", "Class 1", "Class 2", "Class 3", "Class 4", "Class 5", "Class 6", "Class 7", "Class 8", "Class 9", "Class 10"];
  const classes = [];
  for (const [index, name] of classNames.entries()) {
    const klass = await prisma.class.upsert({
      where: { name },
      update: { sortOrder: index },
      create: { name, sortOrder: index },
    });
    classes.push(klass);
    for (const sectionName of ["A", "B"]) {
      await prisma.section.upsert({
        where: { classId_name: { classId: klass.id, name: sectionName } },
        update: {},
        create: { classId: klass.id, name: sectionName },
      });
    }
  }

  const feeTypes = [
    { name: "Monthly Tuition", category: FeeCategory.MONTHLY, isRecurring: true },
    { name: "Admission Fee", category: FeeCategory.ADMISSION, isRecurring: false },
    { name: "Exam Fee", category: FeeCategory.EXAM, isRecurring: false },
    { name: "Transport Fee", category: FeeCategory.TRANSPORT, isRecurring: true },
    { name: "Hostel Fee", category: FeeCategory.HOSTEL, isRecurring: true },
    { name: "Lab Fee", category: FeeCategory.CUSTOM, isRecurring: true },
  ];

  const typeRecords = [];
  for (const type of feeTypes) {
    typeRecords.push(
      await prisma.feeType.upsert({
        where: { name: type.name },
        update: type,
        create: type,
      }),
    );
  }

  const monthly = typeRecords.find((t) => t.category === FeeCategory.MONTHLY)!;
  const admission = typeRecords.find((t) => t.category === FeeCategory.ADMISSION)!;
  const exam = typeRecords.find((t) => t.category === FeeCategory.EXAM)!;

  for (const [index, klass] of classes.entries()) {
    const tuition = 4000 + index * 500;
    await prisma.feeStructure.upsert({
      where: {
        feeTypeId_classId_academicYearId: {
          feeTypeId: monthly.id,
          classId: klass.id,
          academicYearId: year.id,
        },
      },
      update: { amount: tuition },
      create: {
        feeTypeId: monthly.id,
        classId: klass.id,
        academicYearId: year.id,
        amount: tuition,
        dueDay: 10,
      },
    });
    await prisma.feeStructure.upsert({
      where: {
        feeTypeId_classId_academicYearId: {
          feeTypeId: admission.id,
          classId: klass.id,
          academicYearId: year.id,
        },
      },
      update: { amount: 8000 },
      create: {
        feeTypeId: admission.id,
        classId: klass.id,
        academicYearId: year.id,
        amount: 8000,
        dueDay: 10,
      },
    });
    await prisma.feeStructure.upsert({
      where: {
        feeTypeId_classId_academicYearId: {
          feeTypeId: exam.id,
          classId: klass.id,
          academicYearId: year.id,
        },
      },
      update: { amount: 1500 },
      create: {
        feeTypeId: exam.id,
        classId: klass.id,
        academicYearId: year.id,
        amount: 1500,
        dueDay: 15,
      },
    });
  }

  const firstClass = classes[3];
  const sectionA = await prisma.section.findFirstOrThrow({
    where: { classId: firstClass.id, name: "A" },
  });
  const sectionB = await prisma.section.findFirstOrThrow({
    where: { classId: firstClass.id, name: "B" },
  });

  const studentsData = [
    {
      studentId: "HPS-2026-0001",
      rollNumber: "01",
      name: "Ahmed Ali",
      fatherName: "Muhammad Ali",
      motherName: "Ayesha Ali",
      cnic: "35202-1234567-1",
      phone: "03001234567",
      address: "House 12, Model Town, Lahore",
      sectionId: sectionA.id,
    },
    {
      studentId: "HPS-2026-0002",
      rollNumber: "02",
      name: "Fatima Khan",
      fatherName: "Imran Khan",
      motherName: "Sana Khan",
      cnic: "35202-7654321-2",
      phone: "03007654321",
      address: "Flat 4, DHA Phase 5, Lahore",
      sectionId: sectionA.id,
    },
    {
      studentId: "HPS-2026-0003",
      rollNumber: "01",
      name: "Hassan Raza",
      fatherName: "Ali Raza",
      motherName: "Nadia Raza",
      cnic: "35201-1112233-3",
      phone: "03219876543",
      address: "Street 8, Johar Town, Lahore",
      sectionId: sectionB.id,
    },
  ];

  const students = [];
  for (const data of studentsData) {
    students.push(
      await prisma.student.upsert({
        where: { studentId: data.studentId },
        update: {},
        create: {
          ...data,
          classId: firstClass.id,
          admissionDate: new Date("2026-04-08"),
        },
      }),
    );
  }

  const transport = typeRecords.find((t) => t.category === FeeCategory.TRANSPORT)!;
  await prisma.studentCustomFee.upsert({
    where: { studentId_feeTypeId: { studentId: students[0].id, feeTypeId: transport.id } },
    update: { amount: 2500 },
    create: { studentId: students[0].id, feeTypeId: transport.id, amount: 2500, notes: "Route 3" },
  });

  const existingScholarship = await prisma.scholarship.findFirst({ where: { studentId: students[1].id } });
  if (!existingScholarship) {
    await prisma.scholarship.create({
      data: {
        studentId: students[1].id,
        name: "Merit Scholarship",
        type: DiscountType.PERCENT,
        value: 25,
        startDate: new Date("2026-04-01"),
        notes: "Top position in previous class",
      },
    });
  }

  const dueDate = new Date();
  dueDate.setDate(10);
  const invoiceNumber = "INV-2026-08-0001";
  const existing = await prisma.invoice.findUnique({ where: { invoiceNumber } });
  if (!existing) {
    const invoice = await prisma.invoice.create({
      data: {
        invoiceNumber,
        studentId: students[0].id,
        classId: firstClass.id,
        academicYearId: year.id,
        periodMonth: 8,
        periodYear: 2026,
        dueDate,
        subtotal: 6500,
        discountTotal: 0,
        scholarshipTotal: 0,
        fineTotal: 0,
        total: 6500,
        paidAmount: 3000,
        status: "PARTIAL",
        items: {
          create: [
            { kind: "FEE", description: "Monthly Tuition", amount: 4000, feeTypeId: monthly.id },
            { kind: "FEE", description: "Transport Fee", amount: 2500, feeTypeId: transport.id },
          ],
        },
      },
    });

    await prisma.payment.create({
      data: {
        receiptNumber: "RCPT-2026-0001",
        studentId: students[0].id,
        invoiceId: invoice.id,
        amount: 3000,
        method: PaymentMethod.CASH,
        collectedById: accountant.id,
        notes: "Partial collection at counter",
      },
    });
  }

  await prisma.auditLog.create({
    data: {
      userId: superAdmin.id,
      action: "CREATE",
      entity: "Seed",
      summary: "Database seeded with demo school data",
    },
  });
}

main()
  .then(async () => {
    await prisma.$disconnect();
  })
  .catch(async (error) => {
    console.error(error);
    await prisma.$disconnect();
    process.exit(1);
  });
