/**
 * UI Capture Adapter
 * This file handles ALL UI-specific logic for capturing sections from the DOM
 * It can be replaced or modified without touching the PDF export core
 */

// ==================== HELPER FUNCTIONS ====================
const isVisible = (el) => {
  const rect = el.getBoundingClientRect();
  const style = window.getComputedStyle(el);
  return (
    rect.width > 0 &&
    rect.height > 0 &&
    style.display !== "none" &&
    style.visibility !== "hidden" &&
    style.opacity !== "0"
  );
};

const detectBg = () => {
  if (typeof window === "undefined") return "#ffffff";
  const style = window.getComputedStyle(document.body);
  const bgColor = style.backgroundColor;
  if (bgColor && bgColor !== "rgba(0, 0, 0, 0)" && bgColor !== "transparent") {
    return bgColor;
  }
  return document.documentElement.classList.contains("dark") ? "#1f2937" : "#ffffff";
};

// ==================== TITLE EXTRACTION ====================
/**
 * Intelligently extracts a title from a DOM element
 */
export const smartTitleExtraction = (element, index) => {
  // Try data attributes first
  const dataTitle =
    element.getAttribute("data-title") ||
    element.getAttribute("data-export-title") ||
    element.getAttribute("aria-label") ||
    element.getAttribute("title");
  if (dataTitle) return dataTitle.trim();

  // Try heading elements
  const headings = element.querySelector("h1, h2, h3, h4, h5, h6");
  if (headings) return headings.textContent.trim();

  // Try common title class names
  const titleElements = element.querySelector(
    '[class*="title"], [class*="heading"], [class*="label"]'
  );
  const text = titleElements?.textContent.trim();
  if (text && text.length < 100) return text;

  // Fallback to first line of text
  const textContent = element.textContent.trim();
  const firstLine = textContent.split("\n")[0].trim();
  if (firstLine.length > 0 && firstLine.length < 100) return firstLine;

  // Last resort: use ID or generic name
  return element.id
    ? element.id
        .replace(/[-_]/g, " ")
        .replace(/([A-Z])/g, " $1")
        .trim()
        .replace(/\b\w/g, (l) => l.toUpperCase())
    : `Section ${index + 1}`;
};

// ==================== INTELLIGENT SECTION DETECTION ====================
/**
 * Automatically detects exportable sections in the UI
 * Useful when you don't have specific selectors
 */
export const intelligentSectionDetection = () => {
  const candidates = [];

  // Strategy 1: Look for grid containers
  document.querySelectorAll('[class*="grid"]').forEach((grid) => {
    const children = Array.from(grid.children).filter(
      (c) =>
        isVisible(c) &&
        c.getBoundingClientRect().width > 100 &&
        c.getBoundingClientRect().height > 50
    );
    if (children.length >= 2 && children.length <= 20) {
      candidates.push({ elements: children, confidence: 0.9 });
    }
  });

  // Strategy 2: Look for common section elements
  const selectors = [
    "section",
    "article",
    "[role='region']",
    "[class*='card']",
    "[class*='panel']",
    "[class*='widget']",
  ];

  selectors.forEach((selector) => {
    const elements = Array.from(document.querySelectorAll(selector)).filter((el) => {
      const rect = el.getBoundingClientRect();
      return (
        isVisible(el) &&
        el.textContent.trim().length > 10 &&
        rect.width > 150 &&
        rect.height > 80
      );
    });
    if (elements.length >= 2 && elements.length <= 30) {
      candidates.push({ elements, confidence: 0.7 });
    }
  });

  if (candidates.length === 0) return [];

  // Sort by confidence and prefer reasonable counts (4-12 elements)
  candidates.sort(
    (a, b) =>
      b.confidence * (b.elements.length > 4 && b.elements.length < 12 ? 1.2 : 1.0) -
      a.confidence * (a.elements.length > 4 && a.elements.length < 12 ? 1.2 : 1.0)
  );

  return candidates[0].elements;
};

// ==================== MAIN CAPTURE FUNCTION ====================
/**
 * Captures DOM elements as images and converts them to a format
 * that the PDF exporter can use (UI-independent data structure)
 * 
 * @param {Object} options - Capture configuration
 * @returns {Promise<Array>} Array of section objects ready for PDF export
 */
export const captureDashboardSections = async (options = {}) => {
  const {
    scale = 2,
    elementsToCapture,
    selector,
    filterFn,
    sortOrder,
    titleExtractor,
    onProgress,
  } = options;

  // Dynamically import html2canvas
  const html2canvas = (await import("html2canvas")).default;
  const bgColor = detectBg();

  // Determine which elements to capture
  let elements;
  if (elementsToCapture) {
    elements = elementsToCapture;
  } else if (selector) {
    elements = document.querySelectorAll(selector);
  } else {
    elements = intelligentSectionDetection();
  }

  let elementsArray = Array.from(elements || []);
  if (elementsArray.length === 0) {
    throw new Error("No exportable sections found.");
  }

  // Apply filter if provided
  if (filterFn) {
    elementsArray = elementsArray.filter(filterFn);
  }

  // Apply sort order if provided
  if (sortOrder) {
    elementsArray.sort(sortOrder);
  }

  // Capture each element
  const sections = [];
  for (let i = 0; i < elementsArray.length; i++) {
    const element = elementsArray[i];
    try {
      const canvas = await html2canvas(element, {
        scale,
        backgroundColor: bgColor,
        logging: false,
        useCORS: true,
        allowTaint: true,
        scrollY: -window.scrollY,
        scrollX: 0,
      });

      const { width, height } = canvas;
      
      // Create UI-independent section object
      sections.push({
        title: titleExtractor
          ? titleExtractor(element, i)
          : smartTitleExtraction(element, i),
        imageData: canvas.toDataURL("image/png"),
        width,
        height,
        // Optional: store reference to original element for debugging
        element,
      });

      // Report progress
      if (onProgress) {
        onProgress({ current: i + 1, total: elementsArray.length });
      }
    } catch (error) {
      console.error(`Failed to capture section ${i + 1}:`, error);
    }
  }

  return sections;
};

// ==================== CONVENIENCE WRAPPER ====================
/**
 * Complete export workflow: Capture + Export
 * This combines UI capture with PDF export but keeps them decoupled
 */
export const exportDashboardToPDF = async (pdfExporter, options = {}) => {
  const { reportTitle, captureOptions, pdfOptions, onProgress } = options;

  try {
    // Step 1: Capture UI sections
    const sections = await captureDashboardSections({
      ...captureOptions,
      onProgress: onProgress
        ? (p) => onProgress({ stage: "capture", ...p })
        : null,
    });

    if (sections.length === 0) {
      throw new Error("No sections captured");
    }

    // Report PDF generation stage
    if (onProgress) {
      onProgress({ stage: "pdf", current: 0, total: 1 });
    }

    // Step 2: Export to PDF using the independent exporter
    const title = reportTitle || document.title || "Dashboard Report";
    const fileName = pdfExporter(sections, title, pdfOptions);

    // Report completion
    if (onProgress) {
      onProgress({ stage: "complete", fileName });
    }

    return { success: true, fileName, sectionCount: sections.length };
  } catch (error) {
    console.error("Export failed:", error);
    return { success: false, error: error.message };
  }
};

// ==================== EXPORT EVERYTHING ====================
export default {
  captureDashboardSections,
  exportDashboardToPDF,
  smartTitleExtraction,
  intelligentSectionDetection,
};