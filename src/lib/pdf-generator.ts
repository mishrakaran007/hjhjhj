import { jsPDF } from 'jspdf';

export interface PdfSection {
  heading: string;
  points: string[];
}

export function buildStudyMaterialPdfBuffer(material: {
  title: string;
  description: string;
  category: string;
  trackSlug: string;
  subjectSlug: string;
  language: string;
  authorSource: string;
  version: string;
  pdfSections: PdfSection[];
}): Buffer {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'pt', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();
  const margin = 48;
  const maxWidth = pageWidth - margin * 2;

  // Header band
  doc.setFillColor(34, 46, 30);
  doc.rect(0, 0, pageWidth, 88, 'F');
  doc.setFillColor(196, 155, 67);
  doc.rect(0, 88, pageWidth, 4, 'F');

  doc.setTextColor(246, 244, 238);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.text('SANGHARSH BATTALION — STUDY MATERIAL ARCHIVE', margin, 36);

  doc.setFontSize(18);
  const titleLines = doc.splitTextToSize(material.title, maxWidth);
  doc.text(titleLines.slice(0, 2), margin, 60);

  let y = 122;
  doc.setTextColor(80, 84, 72);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.text(
    `Category: ${material.category}  |  Track: ${material.trackSlug.toUpperCase()}  |  Version ${material.version}  |  Language: ${material.language}`,
    margin,
    y
  );
  y += 16;
  doc.text(`Source: ${material.authorSource}`, margin, y);
  y += 18;

  doc.setDrawColor(214, 208, 194);
  doc.line(margin, y, pageWidth - margin, y);
  y += 22;

  // Description
  doc.setTextColor(26, 28, 22);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(11);
  const descLines = doc.splitTextToSize(material.description, maxWidth);
  doc.text(descLines, margin, y);
  y += descLines.length * 16 + 18;

  // Sections
  const sections = material.pdfSections.length
    ? material.pdfSections
    : [{ heading: 'Overview', points: ['Refer to official notifications on joinindianarmy.nic.in for updated dates and criteria.'] }];

  for (const section of sections) {
    if (y > 720) {
      doc.addPage();
      y = 56;
    }
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(13);
    doc.setTextColor(34, 46, 30);
    doc.text(section.heading, margin, y);
    y += 18;

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(10.5);
    doc.setTextColor(38, 42, 34);

    for (const pt of section.points) {
      const wrapped = doc.splitTextToSize(`•  ${pt}`, maxWidth - 10);
      if (y + wrapped.length * 15 > 760) {
        doc.addPage();
        y = 56;
      }
      doc.text(wrapped, margin + 8, y);
      y += wrapped.length * 15 + 6;
    }
    y += 14;
  }

  // Footer
  const pageCount = doc.getNumberOfPages();
  for (let i = 1; i <= pageCount; i++) {
    doc.setPage(i);
    doc.setFontSize(8.5);
    doc.setTextColor(120, 122, 112);
    doc.text(
      `Sangharsh Battalion — Educational Reference Only. Verify official recruitment notifications independently.   Page ${i} of ${pageCount}`,
      margin,
      812
    );
  }

  const arrayBuffer = doc.output('arraybuffer');
  return Buffer.from(arrayBuffer);
}
