import { jsPDF } from 'jspdf';

export function buildSubscriptionInvoicePdfBuffer(input: {
  invoiceNumber: string;
  studentName: string;
  studentEmail: string;
  planName: string;
  amountInr: number;
  status: string;
  paymentProvider: string;
  paymentRef: string;
  startsAt: Date | null;
  expiresAt: Date | null;
  isComplimentary: boolean;
}): Buffer {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });

  doc.setFillColor(24, 37, 30);
  doc.rect(0, 0, 210, 34, 'F');

  doc.setTextColor(214, 199, 165);
  doc.setFontSize(9);
  doc.text('SANGHARSH BATTALION — SUBSCRIPTION RECEIPT', 16, 13);

  doc.setTextColor(250, 248, 242);
  doc.setFontSize(18);
  doc.text('Recruitment Assistance Invoice', 16, 24);

  doc.setTextColor(26, 28, 22);
  doc.setFontSize(10);
  let y = 48;
  doc.text(`Invoice Number: ${input.invoiceNumber}`, 16, y);
  doc.text(`Date: ${new Date().toLocaleDateString('en-IN')}`, 140, y);
  y += 10;

  doc.setDrawColor(210, 204, 189);
  doc.line(16, y, 194, y);
  y += 10;

  doc.setFontSize(11);
  doc.text('Billed To', 16, y);
  y += 6;
  doc.setFontSize(10);
  doc.text(input.studentName, 16, y);
  y += 5;
  doc.text(input.studentEmail, 16, y);
  y += 12;

  doc.setFillColor(239, 236, 227);
  doc.rect(16, y, 178, 10, 'F');
  doc.setFontSize(10);
  doc.text('Plan / Service', 20, y + 6.5);
  doc.text('Provider', 110, y + 6.5);
  doc.text('Amount (INR)', 160, y + 6.5);
  y += 18;

  doc.text(input.planName, 20, y);
  doc.text(input.isComplimentary ? 'Complimentary (Admin)' : input.paymentProvider, 110, y);
  doc.text(`INR ${input.amountInr.toFixed(2)}`, 160, y);
  y += 10;

  doc.setDrawColor(210, 204, 189);
  doc.line(16, y, 194, y);
  y += 10;

  doc.text(`Status: ${input.status.toUpperCase()}`, 16, y);
  y += 6;
  doc.text(`Payment Reference: ${input.paymentRef || 'N/A'}`, 16, y);
  y += 6;
  doc.text(`Valid From: ${input.startsAt ? input.startsAt.toLocaleDateString('en-IN') : 'Pending activation'}`, 16, y);
  y += 6;
  doc.text(`Valid Until: ${input.expiresAt ? input.expiresAt.toLocaleDateString('en-IN') : 'N/A'}`, 16, y);
  y += 16;

  doc.setFontSize(8.5);
  doc.setTextColor(92, 94, 83);
  doc.text(
    'Disclaimer: Sangharsh Battalion is an independent educational and recruitment guidance platform and is NOT affiliated with the Government of India or Indian Army. This receipt covers independent guidance services only.',
    16,
    y,
    { maxWidth: 178 }
  );

  return Buffer.from(doc.output('arraybuffer'));
}
