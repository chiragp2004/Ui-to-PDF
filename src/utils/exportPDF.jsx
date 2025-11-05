import jsPDF from "jspdf";
import { useState, useEffect } from "react";

// ============================================
// CONSTANTS
// ============================================
const A4_DIM = { P: [210, 297], L: [297, 210] };
const LAYOUT = { MARGIN: 15, SPACING: 8, HEADER_H: 25, FOOTER_H: 15, ROW_H: 10, MIN_CARD_H: 40, MAX_ROW_HEIGHT: 75, MAX_SECTIONS_PAGE: 8 };
const THEMES = {
  light: { primary: [22, 189, 202], text: [31, 41, 55], textLight: [107, 114, 128], border: [229, 231, 235], bg: [249, 250, 251] },
  dark: { primary: [56, 189, 248], text: [243, 244, 246], textLight: [156, 163, 175], border: [75, 85, 99], bg: [31, 41, 55] }
};

// ============================================
// UTILITIES
// ============================================
const detectTheme = () => typeof window === "undefined" ? "light" : 
  (window.matchMedia("(prefers-color-scheme: dark)").matches || document.documentElement.classList.contains("dark")) ? "dark" : "light";

const detectBgColor = () => {
  if (typeof window === "undefined") return "#ffffff";
  const bg = window.getComputedStyle(document.body).backgroundColor;
  return (bg && bg !== "rgba(0, 0, 0, 0)" && bg !== "transparent") ? bg : 
    (document.documentElement.classList.contains("dark") ? "#1f2937" : "#ffffff");
};

const sanitizeFileName = (name) => name.replace(/[^a-zA-Z0-9\s-_]/g, "_").replace(/\s+/g, "_").substring(0, 40);

const isVisible = (el) => {
  const { width, height } = el.getBoundingClientRect();
  const style = window.getComputedStyle(el);
  return width > 0 && height > 0 && style.display !== "none" && style.visibility !== "hidden" && style.opacity !== "0";
};

// ============================================
// TITLE EXTRACTION
// ============================================
const extractTitle = (element, index) => {
  // Check data attributes
  const attrs = ['data-export-title', 'data-title', 'aria-label', 'title'];
  for (const attr of attrs) {
    const val = element.getAttribute(attr);
    if (val?.trim()) return val.trim();
  }
  
  // Find heading
  const heading = element.querySelector('h1, h2, h3, h4, h5, h6, [class*="title"], [class*="heading"]');
  if (heading?.textContent.trim()) {
    const text = heading.textContent.trim();
    if (text.length < 200) return text;
  }
  
  // From element ID
  if (element.id) {
    return element.id.replace(/[-_]/g, " ").replace(/([A-Z])/g, " $1").trim()
      .replace(/\b\w/g, l => l.toUpperCase());
  }
  
  return `Section ${index + 1}`;
};

// ============================================
// SECTION TYPE & LAYOUT
// ============================================
const detectSectionType = (section) => {
  const { element, title } = section;
  const titleLower = (title || "").toLowerCase();
  const aspectRatio = section.width / section.height;

  if (element) {
    if (element.querySelector("svg, canvas") || titleLower.includes("chart") || titleLower.includes("graph")) return "chart";
    if (element.querySelector('[class*="stat"]') || element.querySelector('[class*="text-4xl"]')) return "stat";
    if (element.querySelector('table')) return "table";
  }

  return aspectRatio < 1.2 ? "chart" : aspectRatio > 1.6 ? "stat" : "mixed";
};

const typeWeights = { chart: 1.2, stat: 1.0, mixed: 1.1, table: 1.3 };

const createRows = (sections, maxItems, autoGroup = false) => {
  if (!autoGroup) {
    const rows = [];
    for (let i = 0; i < sections.length; i += maxItems) {
      rows.push({ sections: sections.slice(i, i + maxItems), type: "mixed" });
    }
    return rows;
  }

  const groups = {};
  sections.forEach(s => {
    const type = detectSectionType(s);
    (groups[type] = groups[type] || []).push(s);
  });

  const rows = [];
  Object.values(groups).forEach(group => {
    for (let i = 0; i < group.length; i += maxItems) {
      rows.push({ sections: group.slice(i, i + maxItems), type: detectSectionType(group[0]) });
    }
  });
  return rows;
};

const calculatePages = (rows, availableHeight) => {
  const pages = [];
  let currentPage = [], currentHeight = 0, currentCount = 0;

  rows.forEach(row => {
    const sectionsInRow = row.sections.length;
    const rowHeight = Math.min(LAYOUT.MAX_ROW_HEIGHT, LAYOUT.MIN_CARD_H + LAYOUT.ROW_H);
    
    if ((currentHeight + rowHeight > availableHeight || currentCount + sectionsInRow > LAYOUT.MAX_SECTIONS_PAGE) && currentPage.length > 0) {
      pages.push(currentPage);
      currentPage = [row];
      currentHeight = rowHeight;
      currentCount = sectionsInRow;
    } else {
      currentPage.push(row);
      currentHeight += rowHeight;
      currentCount += sectionsInRow;
    }
  });

  if (currentPage.length > 0) pages.push(currentPage);
  return { pages, pagesNeeded: Math.max(1, pages.length) };
};

// ============================================
// CAPTURE SECTIONS
// ============================================
export const captureDashboardSections = async (options = {}) => {
  const { elementsToCapture, scale = 2, onProgress } = options;
  
  if (!elementsToCapture || elementsToCapture.length === 0) {
    throw new Error("No elements provided for capture!");
  }

  const html2canvas = (await import("html2canvas")).default;
  const bgColor = detectBgColor();
  const sections = [];

  for (let i = 0; i < elementsToCapture.length; i++) {
    const element = elementsToCapture[i];
    try {
      const canvas = await html2canvas(element, {
        scale,
        backgroundColor: bgColor,
        logging: false,
        useCORS: true,
        allowTaint: true,
        scrollY: -window.scrollY,
        scrollX: 0
      });
      
      sections.push({
        title: extractTitle(element, i),
        imageData: canvas.toDataURL("image/png"),
        width: canvas.width,
        height: canvas.height,
        element
      });

      onProgress?.({ current: i + 1, total: elementsToCapture.length });
    } catch (error) {
      console.error(`Failed to capture section ${i + 1}:`, error);
    }
  }
  
  return sections;
};

// ============================================
// EXPORT PDF
// ============================================
export const exportPDF = (sections, title = "Dashboard Report", options = {}) => {
  const { 
    theme = detectTheme(), 
    companyName, 
    environment, 
    quality = "high", 
    autoGroupByType = true, 
    maxItemsPerRow = 4, 
    orientation = "landscape",
    includeReportHeader = true
  } = options;

  const COLORS = THEMES[theme];
  const [pageWidth, pageHeight] = orientation === "portrait" ? A4_DIM.P : A4_DIM.L;
  const doc = new jsPDF(orientation === "portrait" ? "p" : "l", "mm", "a4");

  const availableWidth = pageWidth - 2 * LAYOUT.MARGIN;
  const headerHeight = includeReportHeader ? LAYOUT.HEADER_H : 0;
  const contentStartY = headerHeight + LAYOUT.MARGIN;
  const availableHeight = pageHeight - headerHeight - LAYOUT.MARGIN - LAYOUT.FOOTER_H - LAYOUT.MARGIN;

  const rows = createRows(sections, Math.min(sections.length, maxItemsPerRow), autoGroupByType);
  const { pages, pagesNeeded } = calculatePages(rows, availableHeight);
  const qualityMap = { high: "MEDIUM", medium: "FAST", low: "SLOW" };

  const addHeader = () => {
    doc.setFillColor(...COLORS.bg);
    doc.rect(0, 0, pageWidth, LAYOUT.HEADER_H, "F");
    doc.setFontSize(20);
    doc.setFont(undefined, "bold");
    doc.setTextColor(...COLORS.primary);
    doc.text(title, LAYOUT.MARGIN, 12);
    doc.setDrawColor(...COLORS.border);
    doc.setLineWidth(0.5);
    doc.line(LAYOUT.MARGIN, LAYOUT.HEADER_H - 2, pageWidth - LAYOUT.MARGIN, LAYOUT.HEADER_H - 2);
  };

  const addFooter = (pageNum, totalPages) => {
    const footerY = pageHeight - 8;
    doc.setFontSize(8);
    doc.setTextColor(...COLORS.textLight);
    doc.setFont(undefined, "normal");
    const leftText = companyName && environment ? `${companyName} (${environment})` : companyName || "";
    if (leftText) doc.text(leftText, LAYOUT.MARGIN, footerY);
    doc.text("Dashboard Analytics Report", pageWidth / 2, footerY, { align: "center" });
    doc.text(`Page ${pageNum} of ${totalPages}`, pageWidth - LAYOUT.MARGIN, footerY, { align: "right" });
  };

  const addCard = (section, x, y, width, height) => {
    const titleH = 8, pad = 3;
    
    // Card background
    doc.setFillColor(255, 255, 255);
    doc.roundedRect(x, y, width, height, 2, 2, "F");
    doc.setDrawColor(...COLORS.border);
    doc.setLineWidth(0.3);
    doc.roundedRect(x, y, width, height, 2, 2, "S");
    
    // Title
    doc.setFontSize(11);
    doc.setFont(undefined, "bold");
    doc.setTextColor(...COLORS.text);
    doc.text(section.title, x + pad, y + 6);
    doc.setLineWidth(0.2);
    doc.line(x + pad, y + titleH, x + width - pad, y + titleH);

    // Image
    const imageAreaW = width - 2 * pad;
    const imageAreaH = height - titleH - 2 * pad;
    const imageRatio = section.width / section.height;
    const areaRatio = imageAreaW / imageAreaH;
    
    let imgW = imageAreaW, imgH = imageAreaH;
    if (imageRatio > areaRatio) imgH = imageAreaW / imageRatio;
    else imgW = imageAreaH * imageRatio;

    const imgX = x + pad + (imageAreaW - imgW) / 2;
    const imgY = y + titleH + pad + (imageAreaH - imgH) / 2;

    doc.addImage(section.imageData, "PNG", imgX, imgY, imgW, imgH, undefined, qualityMap[quality]);
  };

  pages.forEach((pageRows, pageIdx) => {
    if (pageIdx > 0) doc.addPage();
    if (includeReportHeader) addHeader();
    addFooter(pageIdx + 1, pagesNeeded);

    let currentY = contentStartY;
    const totalSpacing = (pageRows.length - 1) * LAYOUT.ROW_H;
    let rowHeight = (availableHeight - totalSpacing) / pageRows.length;
    rowHeight = Math.min(Math.max(rowHeight, LAYOUT.MIN_CARD_H), LAYOUT.MAX_ROW_HEIGHT);

    pageRows.forEach(row => {
      const itemsInRow = row.sections.length;
      const cardWidth = (availableWidth - LAYOUT.SPACING * (itemsInRow - 1)) / itemsInRow;

      row.sections.forEach((section, idx) => {
        const x = LAYOUT.MARGIN + idx * (cardWidth + LAYOUT.SPACING);
        addCard(section, x, currentY, cardWidth, rowHeight);
      });

      currentY += rowHeight + LAYOUT.ROW_H;
    });
  });

  const fileName = `${sanitizeFileName(title)}_${new Date().toISOString().split("T")[0]}.pdf`;
  doc.save(fileName);
  return fileName;
};

// ============================================
// REACT HOOK
// ============================================
export const useExportManager = (allSections, config) => {
  const [selectedSections, setSelectedSections] = useState({});
  const [showSelectionModal, setShowSelectionModal] = useState(false);
  const [includeHeader, setIncludeHeader] = useState(true);
  const [loading, setLoading] = useState(false);
  const [progress, setProgress] = useState({ stage: '', current: 0, total: 0 });

  useEffect(() => {
    if (allSections?.length > 0) {
      const init = {};
      allSections.forEach(s => init[s.id] = true);
      setSelectedSections(init);
    }
  }, [allSections]);

  const toggleSection = (id) => setSelectedSections(prev => ({ ...prev, [id]: !prev[id] }));
  
  const toggleSelectAll = () => {
    const allSelected = Object.values(selectedSections).every(v => v);
    const newSel = {};
    allSections.forEach(s => newSel[s.id] = !allSelected);
    setSelectedSections(newSel);
  };

  const handleExportPDF = async (exportOptions = {}) => {
    setShowSelectionModal(false);
    setLoading(true);
    setProgress({ stage: 'starting', current: 0, total: 0 });

    try {
      const selectedIds = Object.keys(selectedSections).filter(id => selectedSections[id]);

      if (selectedIds.length === 0) {
        alert('Please select at least one section!');
        setLoading(false);
        return { success: false, error: 'No sections selected' };
      }

      const elements = selectedIds.map(id => document.getElementById(id)).filter(el => el);

      if (elements.length === 0) {
        alert('Could not find sections in DOM!');
        setLoading(false);
        return { success: false, error: 'Elements not found' };
      }

      const sections = await captureDashboardSections({
        elementsToCapture: elements,
        scale: exportOptions.scale || 2,
        onProgress: (p) => setProgress({ stage: 'capture', ...p })
      });

      if (sections.length === 0) {
        alert('No sections captured!');
        setLoading(false);
        return { success: false, error: 'No sections captured' };
      }

      setProgress({ stage: 'pdf', current: 0, total: 1 });

      const fileName = exportPDF(sections, config.reportTitle || 'Dashboard Report', {
        companyName: config.companyName,
        environment: config.environment,
        quality: exportOptions.quality || 'high',
        theme: exportOptions.theme || 'light',
        autoGroupByType: exportOptions.autoGroupByType !== false,
        maxItemsPerRow: exportOptions.maxItemsPerRow || 4,
        orientation: exportOptions.orientation || 'landscape',
        includeReportHeader: includeHeader
      });

      setProgress({ stage: 'complete', fileName });
      alert(`PDF exported!\nFile: ${fileName}\nSections: ${sections.length}`);
      
      return { success: true, fileName, sectionCount: sections.length };

    } catch (error) {
      console.error('Export error:', error);
      alert(`Export failed: ${error.message}`);
      return { success: false, error: error.message };
    } finally {
      setLoading(false);
      setProgress({ stage: '', current: 0, total: 0 });
    }
  };

  const getProgressText = () => {
    if (progress.stage === 'capture') return `Capturing... ${progress.current}/${progress.total}`;
    if (progress.stage === 'pdf') return 'Generating PDF...';
    if (progress.stage === 'complete') return 'Complete!';
    return 'Processing...';
  };

  return {
    selectedSections,
    showSelectionModal,
    includeHeader,
    loading,
    progress,
    toggleSection,
    toggleSelectAll,
    openExportModal: () => setShowSelectionModal(true),
    closeExportModal: () => setShowSelectionModal(false),
    setIncludeHeader,
    handleExportPDF,
    getProgressText,
    selectedCount: Object.values(selectedSections).filter(Boolean).length,
    totalCount: allSections.length,
    allSelected: Object.values(selectedSections).every(v => v)
  };
};