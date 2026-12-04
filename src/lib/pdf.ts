import { PDFDocument, StandardFonts, rgb, PDFPage } from "pdf-lib";
import QRCode from "qrcode";
import bwipjs from "bwip-js";
import { prisma } from "@/lib/prisma";
import { formatMoney, monthName, toNumber } from "@/lib/utils";
import { readFile } from "fs/promises";
import path from "path";

async function pngFromBarcode(text: string) {
  return bwipjs.toBuffer({
    bcid: "code128",
    text,
    scale: 3,
    height: 12,
    includetext: false,
  });
}

export async function buildFeeSlipPdf(invoiceId: string) {
  const invoice = await prisma.invoice.findUniqueOrThrow({
    where: { id: invoiceId },
    include: {
      student: { include: { class: true, section: true } },
      items: true,
      payments: { orderBy: { paidAt: "desc" } },
      academicYear: true,
    },
  });
  const school = await prisma.schoolSetting.findUnique({ where: { id: "default" } });
  const symbol = school?.currencySymbol ?? "Rs";
  const balance = toNumber(invoice.total) - toNumber(invoice.paidAmount);

  const pdf = await PDFDocument.create();
  const page = pdf.addPage([595.28, 841.89]);
  const font = await pdf.embedFont(StandardFonts.Helvetica);
  const bold = await pdf.embedFont(StandardFonts.HelveticaBold);
  const { width, height } = page.getSize();
  const navy = rgb(0.07, 0.18, 0.35);
  const muted = rgb(0.35, 0.4, 0.48);

  page.drawRectangle({ x: 0, y: height - 90, width, height: 90, color: navy });
  page.drawText(school?.name ?? "School", { x: 50, y: height - 42, size: 20, font: bold, color: rgb(1, 1, 1) });
  page.drawText("FEE SLIP", { x: 50, y: height - 68, size: 12, font, color: rgb(0.8, 0.86, 0.95) });
  page.drawText(invoice.invoiceNumber, {
    x: width - 220,
    y: height - 42,
    size: 12,
    font: bold,
    color: rgb(1, 1, 1),
  });

  if (school?.logoUrl) {
    try {
      const storedLogo = school.logoUrl === "/api/assets/logo"
        ? await prisma.storedAsset.findUnique({ where: { id: "logo" } })
        : null;
      const bytes = storedLogo
        ? Buffer.from(storedLogo.data)
        : await readFile(path.join(process.cwd(), "public", school.logoUrl.replace(/^\//, "")));
      const isPng = storedLogo ? storedLogo.contentType === "image/png" : school.logoUrl.endsWith(".png");
      const image = isPng ? await pdf.embedPng(bytes) : await pdf.embedJpg(bytes);
      page.drawImage(image, { x: width - 90, y: height - 78, width: 48, height: 48 });
    } catch {
      // logo is optional
    }
  }

  let y = height - 120;
  const line = (label: string, value: string) => {
    page.drawText(label, { x: 50, y, size: 10, font, color: muted });
    page.drawText(value, { x: 160, y, size: 10, font: bold, color: rgb(0.1, 0.1, 0.1) });
    y -= 16;
  };

  line("Student", invoice.student.name);
  line("Student ID", invoice.student.studentId);
  line("Father", invoice.student.fatherName);
  line("Class", `${invoice.student.class.name} - ${invoice.student.section.name}`);
  line("Period", `${monthName(invoice.periodMonth)} ${invoice.periodYear}`);
  line("Due date", invoice.dueDate.toLocaleDateString("en-GB"));
  line("Status", invoice.status);

  y -= 8;
  page.drawText("Particulars", { x: 50, y, size: 12, font: bold, color: navy });
  y -= 18;
  page.drawRectangle({ x: 50, y: y - 4, width: 495, height: 18, color: rgb(0.93, 0.95, 0.98) });
  page.drawText("Description", { x: 58, y, size: 9, font: bold, color: navy });
  page.drawText("Amount", { x: 470, y, size: 9, font: bold, color: navy });
  y -= 22;

  for (const item of invoice.items) {
    page.drawText(item.description, { x: 58, y, size: 10, font, color: rgb(0.15, 0.15, 0.15) });
    page.drawText(formatMoney(toNumber(item.amount), symbol), {
      x: 450,
      y,
      size: 10,
      font,
      color: rgb(0.15, 0.15, 0.15),
    });
    y -= 16;
  }

  y -= 10;
  const totals = [
    ["Subtotal", invoice.subtotal],
    ["Scholarship", -toNumber(invoice.scholarshipTotal)],
    ["Discount", -toNumber(invoice.discountTotal)],
    ["Fines", invoice.fineTotal],
    ["Total", invoice.total],
    ["Paid", invoice.paidAmount],
    ["Balance", balance],
  ] as const;
  for (const [label, amount] of totals) {
    page.drawText(label, { x: 350, y, size: 10, font: label === "Total" || label === "Balance" ? bold : font });
    page.drawText(formatMoney(toNumber(amount), symbol), {
      x: 450,
      y,
      size: 10,
      font: label === "Total" || label === "Balance" ? bold : font,
    });
    y -= 16;
  }

  y -= 12;
  page.drawText("Payment history", { x: 50, y, size: 12, font: bold, color: navy });
  y -= 18;
  if (invoice.payments.length === 0) {
    page.drawText("No payments recorded yet.", { x: 50, y, size: 10, font, color: muted });
    y -= 16;
  }
  for (const payment of invoice.payments.slice(0, 8)) {
    page.drawText(
      `${payment.paidAt.toLocaleDateString("en-GB")}  ${payment.receiptNumber}  ${payment.method}  ${formatMoney(toNumber(payment.amount), symbol)}`,
      { x: 50, y, size: 9, font, color: rgb(0.2, 0.2, 0.2) },
    );
    y -= 14;
  }

  const verifyUrl = `${process.env.APP_URL ?? "http://localhost:3000"}/slips/${invoice.id}`;
  const qrPng = await QRCode.toBuffer(verifyUrl, { width: 160, margin: 1 });
  const qrImage = await pdf.embedPng(qrPng);
  const barcodePng = await pngFromBarcode(invoice.invoiceNumber);
  const barcodeImage = await pdf.embedPng(barcodePng);

  page.drawImage(qrImage, { x: 50, y: 70, width: 72, height: 72 });
  page.drawImage(barcodeImage, { x: 140, y: 90, width: 220, height: 36 });
  page.drawText("Scan QR to verify this slip", { x: 50, y: 54, size: 8, font, color: muted });
  page.drawText(school?.address ?? "", { x: 50, y: 36, size: 8, font, color: muted });
  page.drawText("This is a computer-generated fee slip.", { x: 50, y: 22, size: 8, font, color: muted });

  return pdf.save();
}

export async function buildBulkSlipsPdf(invoiceIds: string[]) {
  const merged = await PDFDocument.create();
  for (const id of invoiceIds) {
    const bytes = await buildFeeSlipPdf(id);
    const doc = await PDFDocument.load(bytes);
    const pages = await merged.copyPages(doc, doc.getPageIndices());
    pages.forEach((p: PDFPage) => merged.addPage(p));
  }
  return merged.save();
}
