import jsPDF from "jspdf";

/** === Constants === */
const A4_WIDTH = 297;   // A4 landscape width in mm
const A4_HEIGHT = 210;  // A4 landscape height in mm
const PAGE_MARGIN = 15;
const SECTION_SPACING = 12;
const HEADER_HEIGHT = 25;
const FOOTER_HEIGHT = 15;

/** === Theme Colors === */
const THEMES = {
  light: {
    primary: [22, 189, 202],      // Cyan color from your UI
    secondary: [41, 98, 255],
    text: [31, 41, 55],
    textLight: [107, 114, 128],
    border: [229, 231, 235],
    background: [249, 250, 251],
  },
};

/**
 * 📄 exportPDF
 * Creates a PDF that mirrors your dashboard UI layout with 4 cards in a grid
 * @param {Array} sections - Array of section objects with { title, imageData, width, height }
 * @param {String} reportTitle - Main title for the PDF
 * @param {Object} options - Additional options like theme, subtitle
 */
export const exportPDF = (
  sections,
  reportTitle = "InfoQA Dashboard Report",
  options = {}
) => {
  const { 
    theme = "light", 
    colors = null,
    subtitle = `Generated on ${new Date().toLocaleDateString('en-US', { 
      year: 'numeric', 
      month: 'long', 
      day: 'numeric' 
    })}`,
    itemsPerRow = 2  // 2x2 grid like your UI
  } = options;
  
  const COLORS = { ...THEMES[theme], ...colors };
  const doc = new jsPDF("l", "mm", "a4"); // Landscape A4

  // Calculate available space
  const availableWidth = A4_WIDTH - (2 * PAGE_MARGIN);
  const availableHeight = A4_HEIGHT - HEADER_HEIGHT - FOOTER_HEIGHT - PAGE_MARGIN;
  
  // Calculate card dimensions (2 cards per row with spacing)
  const cardWidth = (availableWidth - SECTION_SPACING) / 2;
  const cardHeight = (availableHeight - SECTION_SPACING) / 2;

  let currentPage = 1;
  
  /** === Helper: Add Header === */
  const addHeader = () => {
    // Background bar for header
    doc.setFillColor(...COLORS.background);
    doc.rect(0, 0, A4_WIDTH, HEADER_HEIGHT, 'F');
    
    // Title
    doc.setFontSize(20);
    doc.setFont(undefined, "bold");
    doc.setTextColor(...COLORS.primary);
    doc.text(reportTitle, PAGE_MARGIN, 12);
    
    // Subtitle
    doc.setFontSize(10);
    doc.setFont(undefined, "normal");
    doc.setTextColor(...COLORS.textLight);
    doc.text(subtitle, PAGE_MARGIN, 19);
    
    // Separator line
    doc.setDrawColor(...COLORS.border);
    doc.setLineWidth(0.5);
    doc.line(PAGE_MARGIN, HEADER_HEIGHT - 2, A4_WIDTH - PAGE_MARGIN, HEADER_HEIGHT - 2);
  };

  /** === Helper: Add Footer === */
  const addFooter = (pageNum, totalPages) => {
    const footerY = A4_HEIGHT - 8;
    
    doc.setFontSize(8);
    doc.setTextColor(...COLORS.textLight);
    doc.setFont(undefined, "normal");
    
    // Left: Company/App name
    doc.text("InfoQA (Dev)", PAGE_MARGIN, footerY);
    
    // Center: Confidential or other info
    doc.text("Dashboard Analytics Report", A4_WIDTH / 2, footerY, { align: "center" });
    
    // Right: Page number
    doc.text(`Page ${pageNum} of ${totalPages}`, A4_WIDTH - PAGE_MARGIN, footerY, { align: "right" });
  };

  /** === Helper: Add Section Card === */
  const addSectionCard = (section, x, y, width, height) => {
    const titleHeight = 8;
    const cardPadding = 3;
    
    // Card background
    doc.setFillColor(255, 255, 255);
    doc.roundedRect(x, y, width, height, 2, 2, 'F');
    
    // Card border
    doc.setDrawColor(...COLORS.border);
    doc.setLineWidth(0.3);
    doc.roundedRect(x, y, width, height, 2, 2, 'S');
    
    // Section title
    doc.setFontSize(11);
    doc.setFont(undefined, "bold");
    doc.setTextColor(...COLORS.text);
    doc.text(section.title, x + cardPadding, y + 6);
    
    // Title separator
    doc.setDrawColor(...COLORS.border);
    doc.setLineWidth(0.2);
    doc.line(x + cardPadding, y + titleHeight, x + width - cardPadding, y + titleHeight);
    
    // Calculate image dimensions to fit card
    const imageAreaHeight = height - titleHeight - (2 * cardPadding);
    const imageAreaWidth = width - (2 * cardPadding);
    
    const imageRatio = section.width / section.height;
    let imgWidth, imgHeight;
    
    if (imageRatio > imageAreaWidth / imageAreaHeight) {
      // Image is wider - fit to width
      imgWidth = imageAreaWidth;
      imgHeight = imgWidth / imageRatio;
    } else {
      // Image is taller - fit to height
      imgHeight = imageAreaHeight;
      imgWidth = imgHeight * imageRatio;
    }
    
    // Center the image in the card
    const imgX = x + cardPadding + (imageAreaWidth - imgWidth) / 2;
    const imgY = y + titleHeight + cardPadding + (imageAreaHeight - imgHeight) / 2;
    
    // Add image
    doc.addImage(section.imageData, "PNG", imgX, imgY, imgWidth, imgHeight);
  };

  /** === Main: Generate PDF === */
  const totalPages = Math.ceil(sections.length / 4); // 4 sections per page
  
  for (let pageIdx = 0; pageIdx < totalPages; pageIdx++) {
    if (pageIdx > 0) {
      doc.addPage();
    }
    
    currentPage = pageIdx + 1;
    
    // Add header and footer
    addHeader();
    addFooter(currentPage, totalPages);
    
    // Get sections for current page
    const startIdx = pageIdx * 4;
    const pageSections = sections.slice(startIdx, startIdx + 4);
    
    // Calculate positions for 2x2 grid
    const positions = [
      { row: 0, col: 0 }, // Top-left
      { row: 0, col: 1 }, // Top-right
      { row: 1, col: 0 }, // Bottom-left
      { row: 1, col: 1 }, // Bottom-right
    ];
    
    // Add each section card
    pageSections.forEach((section, idx) => {
      const pos = positions[idx];
      const x = PAGE_MARGIN + (pos.col * (cardWidth + SECTION_SPACING));
      const y = HEADER_HEIGHT + PAGE_MARGIN + (pos.row * (cardHeight + SECTION_SPACING));
      
      addSectionCard(section, x, y, cardWidth, cardHeight);
    });
  }

  /** === Save PDF === */
  const safeTitle = reportTitle
    .replace(/[^a-zA-Z0-9\s]/g, "_")
    .replace(/\s+/g, "_")
    .substring(0, 40);
  const timestamp = new Date().toISOString().split("T")[0];
  const fileName = `${safeTitle}_${timestamp}.pdf`;
  
  doc.save(fileName);
  
  return fileName;
};

/**
 * 📸 Capture dashboard sections
 * Helper function to capture your dashboard sections as images
 * Call this before exportPDF
 */
export const captureDashboardSections = async (sectionSelectors) => {
  const html2canvas = (await import('html2canvas')).default;
  const sections = [];
  
  for (const selector of sectionSelectors) {
    const element = document.querySelector(selector);
    if (element) {
      const canvas = await html2canvas(element, {
        scale: 2,
        backgroundColor: '#ffffff',
        logging: false,
        useCORS: true
      });
      
      sections.push({
        title: element.querySelector('h3, h2, .title')?.textContent || 'Section',
        imageData: canvas.toDataURL('image/png'),
        width: canvas.width,
        height: canvas.height
      });
    }
  }
  
  return sections;
};
