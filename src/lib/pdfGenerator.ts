import { jsPDF } from 'jspdf';
import { checklistSections } from '../data/checklistData';
import { FarolStatus, ImageEvidence, ResponseType, SettingsConfig } from '../types';

export interface PDFData {
  driverName: string;
  plate: string;
  date: string;
  farol: FarolStatus;
  docId: string;
  revision: string;
  checklistResponses: Record<number, ResponseType>;
  images: ImageEvidence[];
  notes: string;
  settings: SettingsConfig;
}

export function generateReportPDF(data: PDFData): jsPDF {
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
  });

  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 15;
  const contentWidth = pageWidth - 2 * margin;

  let currentY = margin;

  // Primary colors
  const primaryColor = { r: 15, g: 23, b: 42 }; // slate-900 (dark navy)
  const secondaryColor = { r: 100, g: 116, b: 139 }; // slate-500
  const emeraldColor = { r: 16, g: 185, b: 129 }; // green
  const amberColor = { r: 245, g: 158, b: 11 }; // yellow
  const roseColor = { r: 239, g: 68, b: 68 }; // red
  const lightBgColor = { r: 241, g: 245, b: 249 }; // slate-100
  const borderGrey = { r: 226, g: 232, b: 240 }; // border

  const applyFooter = (pageNum: number, totalPages: number) => {
    doc.setFont('Helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(secondaryColor.r, secondaryColor.g, secondaryColor.b);
    
    // Draw horizontal separator
    doc.setDrawColor(borderGrey.r, borderGrey.g, borderGrey.b);
    doc.setLineWidth(0.3);
    doc.line(margin, pageHeight - 12, margin + contentWidth, pageHeight - 12);
    
    // Footer legend in Portuguese
    doc.text(
      'Preenchimento: SIM – Item Atendido; Não – Item Não Atendido; NA – Não Avaliado ou Não Aplicado',
      margin,
      pageHeight - 8
    );
    
    doc.text(
      `Página ${pageNum} de ${totalPages}`,
      margin + contentWidth,
      pageHeight - 8,
      { align: 'right' }
    );
  };

  // HELPER FOR HEADER BLOCK
  const drawHeaderBlock = () => {
    // Outer box of header
    doc.setDrawColor(primaryColor.r, primaryColor.g, primaryColor.b);
    doc.setLineWidth(0.6);
    doc.rect(margin, currentY, contentWidth, 24);

    // Render company logo if uploaded in settings, else draw logo placeholder
    let logoX = margin + 3;
    let textStartX = margin + 28;
    
    if (data.settings.companyLogo) {
      try {
        // Draw real base64 logo with preserved aspect ratio
        const imgProperties = doc.getImageProperties(data.settings.companyLogo);
        const imgWidth = imgProperties.width;
        const imgHeight = imgProperties.height;
        
        // Define max constraints bounding box (22mm width x 20mm height)
        const maxWidth = 22;
        const maxHeight = 20;
        const ratio = Math.min(maxWidth / imgWidth, maxHeight / imgHeight);
        const logoWidth = imgWidth * ratio;
        const logoHeight = imgHeight * ratio;
        
        // Center within the 22mm x 24mm header cell area
        const alignedX = margin + 3 + (maxWidth - logoWidth) / 2;
        const alignedY = currentY + (24 - logoHeight) / 2;
        
        doc.addImage(data.settings.companyLogo, 'PNG', alignedX, alignedY, logoWidth, logoHeight);
      } catch (e) {
        console.error('Error drawing corporate logo in PDF, drawing generic icon', e);
        // Fallback placeholder
        doc.setFillColor(emeraldColor.r, emeraldColor.g, emeraldColor.b);
        doc.rect(logoX, currentY + 3, 18, 18, 'F');
        doc.setFont('Helvetica', 'bold');
        doc.setFontSize(12);
        doc.setTextColor(255, 255, 255);
        doc.text('RDV', logoX + 4, currentY + 14);
      }
    } else {
      // Geometric Logo Placeholder
      doc.setFillColor(primaryColor.r, primaryColor.g, primaryColor.b);
      doc.rect(logoX, currentY + 3, 18, 18, 'F');
      
      doc.setFont('Helvetica', 'bold');
      doc.setFontSize(13);
      doc.setTextColor(emeraldColor.r, emeraldColor.g, emeraldColor.b);
      doc.text('RDV', logoX + 4, currentY + 14);
    }

    // Title text inside header
    doc.setFont('Helvetica', 'bold');
    doc.setFontSize(12);
    doc.setTextColor(primaryColor.r, primaryColor.g, primaryColor.b);
    doc.text('SISTEMA DE GESTÃO INTEGRADO', textStartX, currentY + 8);
    
    doc.setFont('Helvetica', 'italic');
    doc.setFontSize(10);
    doc.setTextColor(secondaryColor.r, secondaryColor.g, secondaryColor.b);
    doc.text('CHECKLIST DE MONITORAMENTO DE VIAGEM', textStartX, currentY + 14);

    // Technical Code area (PRO - PDR - 001...)
    const metaX = margin + contentWidth - 45;
    doc.setDrawColor(primaryColor.r, primaryColor.g, primaryColor.b);
    doc.line(metaX, currentY, metaX, currentY + 24);

    doc.setFont('Helvetica', 'bold');
    doc.setFontSize(7);
    doc.setTextColor(primaryColor.r, primaryColor.g, primaryColor.b);
    doc.text(`CÓD: ${data.docId}`, metaX + 3, currentY + 6);
    doc.text(`REV: ${data.revision}`, metaX + 3, currentY + 12);
    doc.text(`DATA: ${data.date}`, metaX + 3, currentY + 18);

    currentY += 28;
  };

  // HELPER FOR DRIVER BLOCK
  const drawDriverBlock = () => {
    doc.setFillColor(lightBgColor.r, lightBgColor.g, lightBgColor.b);
    doc.rect(margin, currentY, contentWidth, 18, 'F');
    doc.setDrawColor(borderGrey.r, borderGrey.g, borderGrey.b);
    doc.setLineWidth(0.3);
    doc.rect(margin, currentY, contentWidth, 18);

    doc.setFont('Helvetica', 'bold');
    doc.setFontSize(8);
    doc.setTextColor(secondaryColor.r, secondaryColor.g, secondaryColor.b);
    
    doc.text('CONDUTOR:', margin + 4, currentY + 6);
    doc.text('PLACA DO VEÍCULO:', margin + 110, currentY + 6);
    doc.text('STATUS DO FAROL:', margin + 4, currentY + 14);

    doc.setFont('Helvetica', 'bold');
    doc.setFontSize(10);
    doc.setTextColor(primaryColor.r, primaryColor.g, primaryColor.b);
    doc.text(data.driverName || 'N/A', margin + 26, currentY + 6.5);
    doc.text(data.plate || 'N/A', margin + 142, currentY + 6.5);

    // Farol status color circle and label
    const circleX = margin + 36;
    const circleY = currentY + 12.5;
    let statusColor = emeraldColor;
    if (data.farol === 'AMARELO') statusColor = amberColor;
    if (data.farol === 'VERMELHO') statusColor = roseColor;

    doc.setFillColor(statusColor.r, statusColor.g, statusColor.b);
    doc.ellipse(circleX, circleY, 2, 2, 'F');

    doc.setFont('Helvetica', 'bold');
    doc.setFontSize(10);
    doc.setTextColor(statusColor.r, statusColor.g, statusColor.b);
    doc.text(data.farol, circleX + 4, currentY + 14);

    currentY += 22;
  };

  // Write layout
  drawHeaderBlock();
  drawDriverBlock();

  // DRAW LATEST NOTES BLOCK ON LAST PAGE, but let's draw checklist sections now
  checklistSections.forEach((section, sIndex) => {
    // Section Header row
    if (currentY > pageHeight - 35) {
      doc.addPage();
      currentY = margin;
      drawHeaderBlock();
    }

    doc.setFillColor(primaryColor.r, primaryColor.g, primaryColor.b);
    doc.rect(margin, currentY, contentWidth, 7, 'F');

    doc.setFont('Helvetica', 'bold');
    doc.setFontSize(8);
    doc.setTextColor(255, 255, 255);
    doc.text(section.title.toUpperCase(), margin + 3, currentY + 5);
    
    currentY += 7;

    section.items.forEach((item, iIndex) => {
      // Check for spacing overflow
      if (currentY > pageHeight - 20) {
        doc.addPage();
        currentY = margin;
        // Reinstate Mini Header
        doc.setFillColor(primaryColor.r, primaryColor.g, primaryColor.b);
        doc.rect(margin, currentY, contentWidth, 6, 'F');
        doc.setFont('Helvetica', 'bold');
        doc.setFontSize(8);
        doc.setTextColor(255, 255, 255);
        doc.text(`${section.title.toUpperCase()} (CONTINUAÇÃO)`, margin + 3, currentY + 4.5);
        currentY += 6;
      }

      // Alternating row background
      if (iIndex % 2 === 1) {
        doc.setFillColor(lightBgColor.r, lightBgColor.g, lightBgColor.b);
        doc.rect(margin, currentY, contentWidth, 8, 'F');
      }

      // Border lines
      doc.setDrawColor(borderGrey.r, borderGrey.g, borderGrey.b);
      doc.setLineWidth(0.2);
      doc.line(margin, currentY + 8, margin + contentWidth, currentY + 8);

      // Question ID and Question text
      doc.setFont('Helvetica', 'normal');
      doc.setFontSize(8);
      doc.setTextColor(primaryColor.r, primaryColor.g, primaryColor.b);
      
      const numStr = String(item.id).padStart(2, '0');
      doc.text(`${numStr}.`, margin + 3, currentY + 5);

      // Wrap question text
      const questionText = item.text;
      const maxLength = 80;
      let shortText = questionText;
      if (questionText.length > maxLength) {
        shortText = questionText.substring(0, maxLength - 3) + '...';
      }
      doc.text(shortText, margin + 11, currentY + 5);

      // Check reply
      const reply: ResponseType = data.checklistResponses[item.id] || 'NA';
      
      // Draw SIM / NÃO / NA choices
      // Sim Circle
      const simX = margin + contentWidth - 40;
      doc.setFont('Helvetica', reply === 'SIM' ? 'bold' : 'normal');
      doc.setTextColor(reply === 'SIM' ? emeraldColor.r : secondaryColor.r, reply === 'SIM' ? emeraldColor.g : secondaryColor.g, reply === 'SIM' ? emeraldColor.b : secondaryColor.b);
      doc.text(reply === 'SIM' ? '[X] SIM' : '[  ] SIM', simX, currentY + 5);

      // Nao Circle
      const naoX = margin + contentWidth - 25;
      doc.setFont('Helvetica', reply === 'NÃO' ? 'bold' : 'normal');
      doc.setTextColor(reply === 'NÃO' ? roseColor.r : secondaryColor.r, reply === 'NÃO' ? roseColor.g : secondaryColor.g, reply === 'NÃO' ? roseColor.b : secondaryColor.b);
      doc.text(reply === 'NÃO' ? '[X] NÃO' : '[  ] NÃO', naoX, currentY + 5);

      // NA Circle
      const naX = margin + contentWidth - 10;
      doc.setFont('Helvetica', reply === 'NA' ? 'bold' : 'normal');
      doc.setTextColor(reply === 'NA' ? primaryColor.r : secondaryColor.r, reply === 'NA' ? primaryColor.g : secondaryColor.g, reply === 'NA' ? primaryColor.b : secondaryColor.b);
      doc.text(reply === 'NA' ? '[X] NA' : '[  ] NA', naX, currentY + 5);

      currentY += 8;
    });

    currentY += 3; // Section separation margin
  });

  // NOTES AND OBSERVATIONS BOX
  if (currentY > pageHeight - 45) {
    doc.addPage();
    currentY = margin;
  }

  doc.setFillColor(lightBgColor.r, lightBgColor.g, lightBgColor.b);
  doc.rect(margin, currentY, contentWidth, 24, 'F');
  doc.setDrawColor(primaryColor.r, primaryColor.g, primaryColor.b);
  doc.setLineWidth(0.4);
  doc.rect(margin, currentY, contentWidth, 24);

  doc.setFont('Helvetica', 'bold');
  doc.setFontSize(8);
  doc.setTextColor(primaryColor.r, primaryColor.g, primaryColor.b);
  doc.text('OBSERVAÇÕES / ANOTAÇÕES ADICIONAIS:', margin + 4, currentY + 6);

  doc.setFont('Helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(slateText().r, slateText().g, slateText().b);

  const notesWrapped = doc.splitTextToSize(data.notes || 'Nenhuma observação ou anotação relatada para esta viagem.', contentWidth - 8);
  doc.text(notesWrapped, margin + 4, currentY + 12);

  currentY += 28;

  // IMAGES EVIDENCING
  const activeImages = data.images.filter(img => img.dataUrl);
  if (activeImages.length > 0) {
    if (currentY > pageHeight - 65) {
      doc.addPage();
      currentY = margin;
    }

    // Title
    doc.setFont('Helvetica', 'bold');
    doc.setFontSize(9);
    doc.setTextColor(primaryColor.r, primaryColor.g, primaryColor.b);
    doc.text('EVIDÊNCIAS FOTOGRÁFICAS:', margin, currentY);
    currentY += 4;

    // Grid details
    const isSingleImage = activeImages.length === 1;
    const boxSizeWidth = isSingleImage ? contentWidth : 85;
    const boxSizeHeight = isSingleImage ? 110 : 65;
    const gap = 10;
    let col = 0;
    
    activeImages.forEach((img, idx) => {
      if (currentY + boxSizeHeight > pageHeight - 20) {
        doc.addPage();
        currentY = margin + 4;
        col = 0;
      }

      const imgX = isSingleImage ? margin : margin + (col * (boxSizeWidth + gap));
      
      // Draw placeholder/background fill for image slot first
      doc.setFillColor(lightBgColor.r, lightBgColor.g, lightBgColor.b);
      doc.rect(imgX, currentY, boxSizeWidth, boxSizeHeight, 'F');

      try {
        // Query natural image dimensions to calculate proportional fit
        const imgProperties = doc.getImageProperties(img.dataUrl);
        const imgWidth = imgProperties.width;
        const imgHeight = imgProperties.height;
        
        const maxW = boxSizeWidth - 2;
        const maxH = boxSizeHeight - 10;
        
        const ratio = Math.min(maxW / imgWidth, maxH / imgHeight);
        const renderW = imgWidth * ratio;
        const renderH = imgHeight * ratio;
        
        // Center the image inside the layout bounding box
        const alignedImgX = imgX + 1 + (maxW - renderW) / 2;
        const alignedImgY = currentY + 1 + (maxH - renderH) / 2;
        
        doc.addImage(img.dataUrl, 'JPEG', alignedImgX, alignedImgY, renderW, renderH);
      } catch (e) {
        console.error('Error rendering image in PDF:', e);
        // Fallback text if rendering fails
        doc.setFont('Helvetica', 'italic');
        doc.setFontSize(8);
        doc.setTextColor(secondaryColor.r, secondaryColor.g, secondaryColor.b);
        doc.text('Visualização Indisponível', imgX + (boxSizeWidth / 2) - 15, currentY + (boxSizeHeight / 2) - 5);
      }

      // Draw caption banner background
      doc.setFillColor(lightBgColor.r, lightBgColor.g, lightBgColor.b);
      doc.rect(imgX + 0.3, currentY + boxSizeHeight - 8, boxSizeWidth - 0.6, 7.7, 'F');
      
      // Draw image border stroke on top
      doc.setDrawColor(borderGrey.r, borderGrey.g, borderGrey.b);
      doc.setLineWidth(0.3);
      doc.rect(imgX, currentY, boxSizeWidth, boxSizeHeight);
      
      doc.setFont('Helvetica', 'normal');
      doc.setFontSize(8);
      doc.setTextColor(primaryColor.r, primaryColor.g, primaryColor.b);
      const capText = img.caption || `Foto ${idx + 1}`;
      const capTruncated = capText.length > 80 ? capText.substring(0, 77) + '...' : capText;
      doc.text(capTruncated, imgX + 3, currentY + boxSizeHeight - 2.5);

      if (isSingleImage) {
        currentY += boxSizeHeight + gap;
      } else {
        col++;
        if (col > 1) {
          col = 0;
          currentY += boxSizeHeight + gap;
        }
      }
    });

    if (!isSingleImage && col !== 0) {
      currentY += boxSizeHeight + gap;
    }
  }

  // Draw Page Number Footers to all pages
  const totalPages = doc.internal.pages.length - 1;
  for (let i = 1; i <= totalPages; i++) {
    doc.setPage(i);
    applyFooter(i, totalPages);
  }

  return doc;
}

function slateText() {
  return { r: 15, g: 23, b: 42 };
}
