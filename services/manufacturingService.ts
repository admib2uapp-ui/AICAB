import makerjs from 'makerjs';
import jsPDF from 'jspdf';
import 'jspdf-autotable';
import { Cabinet, CabinetrySpecs, EngineeringConfig } from '../types';

/**
 * ------------------------------------------------------------------
 * PHASE 1: THE GEOMETRY ENGINE (CORE)
 * ------------------------------------------------------------------
 * This section contains pure functions for generating manufacturing 
 * geometry. It is decoupled from the UI and Reporting logic.
 */

// CNC Layer Definitions
const LAYERS = {
  OUTLINE: '0',       // Outer cut path
  DRILL: 'DRILL',     // 5mm vertical bore
  POCKET: 'POCKET',   // Hinge cups / Dado (Future)
  ANNOTATION: 'TEXT'  // Part labels
};

// Default Engineering Standards
const DEFAULT_CONFIG: EngineeringConfig = {
  materialThickness: 18,
  shelfPinDiameter: 5, // 2.5mm radius
  systemPitch: 32,
  frontSetback: 37,
  rearSetback: 37
};

export const CabinetEngine = {
  /**
   * TASK 1.2: System 32 Logic
   * Calculates the coordinate array for shelf pin holes.
   * Centers the hole array vertically based on panel height.
   */
  calculateSystem32Grid: (panelHeight: number, config: EngineeringConfig = DEFAULT_CONFIG) => {
    const holes: makerjs.IPathMap = {}; // Use IPathMap for pure paths
    const radius = config.shelfPinDiameter / 2;
    
    // Safety clearance from top/bottom (e.g., 50mm + room for joinery)
    const marginY = 50; 
    
    // Calculate how many 32mm increments fit in the safe zone
    const availableHeight = panelHeight - (marginY * 2);
    const numHoles = Math.floor(availableHeight / config.systemPitch);
    
    // Calculate starting Y to center the grid perfectly
    const gridHeight = (numHoles - 1) * config.systemPitch;
    const startY = (panelHeight - gridHeight) / 2;

    for (let i = 0; i < numHoles; i++) {
      const y = startY + (i * config.systemPitch);
      
      // Front Row
      holes[`f_${i}`] = new makerjs.paths.Circle([config.frontSetback, y], radius);
      
      // Rear Row
      // Assuming context handles depth or we return standard coords
    }
    
    return { holes, startY, numHoles };
  },

  /**
   * TASK 1.3: Generate Side Panel (DXF Ready)
   * Generates the full geometry for a cabinet side panel.
   */
  generateSidePanel: (width: number, height: number, depth: number, config: EngineeringConfig = DEFAULT_CONFIG) => {
    // 1. Create Outline (Layer 0)
    // Cast to IModel to allow property assignment if using class
    const outline: makerjs.IModel = new makerjs.models.Rectangle(depth, height);
    outline.layer = LAYERS.OUTLINE;

    // 2. Create System 32 Holes (Layer DRILL)
    const holeRadius = config.shelfPinDiameter / 2;
    const { startY, numHoles } = CabinetEngine.calculateSystem32Grid(height, config);
    
    const drillPattern: makerjs.IPathMap = {}; // Paths, not Models
    
    for (let i = 0; i < numHoles; i++) {
      const y = startY + (i * config.systemPitch);
      
      // Front Column
      drillPattern[`drill_f_${i}`] = new makerjs.paths.Circle([config.frontSetback, y], holeRadius);
      
      // Rear Column
      drillPattern[`drill_r_${i}`] = new makerjs.paths.Circle([depth - config.rearSetback, y], holeRadius);
    }

    // 3. Structural Logic (Wide cabinets need center support/holes)
    if (width > 600 && height > 720) {
      // Add a center row for potential fixed shelf or support rail
      const midY = height / 2;
      drillPattern['struct_mid_f'] = new makerjs.paths.Circle([config.frontSetback + 32, midY], holeRadius);
      drillPattern['struct_mid_r'] = new makerjs.paths.Circle([depth - config.rearSetback - 32, midY], holeRadius);
    }

    // Assembly
    const model: makerjs.IModel = {
      models: {
        outline: outline, // Outline is a Model (Rectangle)
        drilling: {
          paths: drillPattern, // Drill pattern is a collection of Paths
          layer: LAYERS.DRILL
        }
      },
      units: makerjs.unitType.Millimeter
    };

    return model;
  },

  /**
   * Generate Top/Bottom Panel (Shelf)
   * Simple rectangle, width corrected for carcass thickness.
   */
  generateHorizontalPanel: (cabinetWidth: number, cabinetDepth: number, config: EngineeringConfig = DEFAULT_CONFIG) => {
    // Internal Width = Total Width - (2 * Thickness)
    const partWidth = cabinetWidth - (config.materialThickness * 2);
    
    const outline: makerjs.IModel = new makerjs.models.Rectangle(cabinetDepth, partWidth); // Depth is X, Width is Y for nesting efficiency usually
    outline.layer = LAYERS.OUTLINE;

    return {
      models: { outline },
      units: makerjs.unitType.Millimeter
    };
  }
};


/**
 * ------------------------------------------------------------------
 * PHASE 4: THE REPORTING ENGINE (PDF)
 * ------------------------------------------------------------------
 * Bridges the Geometry Engine with the UI for user downloads.
 */

// Legacy Wrapper for UI Compatibility
// This maintains the existing signature used by SpecsView.tsx but uses the new Engine
export const generateCabinetModel = (width: number, height: number, depth: number, materialThickness: number = 18) => {
  const config: EngineeringConfig = { ...DEFAULT_CONFIG, materialThickness };
  
  // Use Phase 1 Engine
  const sidePanelModel = CabinetEngine.generateSidePanel(width, height, depth, config);
  
  // Calculate extra parts for the "Cutlist" logic
  let extraParts = [];
  if (width > 600) {
      extraParts.push({
          name: "Center Support Rail",
          dims: { l: width - (materialThickness*2), w: 100 }
      });
  }

  return {
    model: sidePanelModel,
    extraParts,
    dxf: makerjs.exporter.toDXF(sidePanelModel)
  };
};

export const generateProjectPDF = (specs: CabinetrySpecs) => {
  const doc = new jsPDF();
  const pageWidth = doc.internal.pageSize.width;
  const pageHeight = doc.internal.pageSize.height;

  // -- Page 1: The Vision (Executive Summary) --
  doc.setFillColor(15, 23, 42); // Slate 900
  doc.rect(0, 0, pageWidth, 50, 'F');
  
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(24);
  doc.setFont("helvetica", "bold");
  doc.text("MANUFACTURING SPECIFICATION", 20, 25);
  
  doc.setFontSize(10);
  doc.setFont("helvetica", "normal");
  doc.text(`CLIENT: ${specs.project_meta.client_name.toUpperCase()}`, 20, 38);
  doc.text(`DATE: ${new Date().toLocaleDateString().toUpperCase()}`, 20, 43);

  // Logo Placeholder
  doc.setFillColor(249, 115, 22); // Brand Orange
  doc.circle(pageWidth - 25, 25, 10, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(8);
  doc.text("AI", pageWidth - 27, 27);

  // Financials
  doc.setTextColor(0, 0, 0);
  doc.setFontSize(18);
  doc.text("Project Estimate", 20, 70);
  doc.setDrawColor(200, 200, 200);
  doc.line(20, 75, pageWidth - 20, 75);

  doc.setFontSize(12);
  doc.text("Material Optimization:", 20, 90);
  doc.setFont("helvetica", "bold");
  doc.text(`${specs.bill_of_materials_summary.total_sheets_18mm} Sheets (18mm White Melamine)`, 80, 90);

  doc.setFont("helvetica", "normal");
  doc.text("Hardware Cost Est:", 20, 100);
  doc.setFont("helvetica", "bold");
  doc.text(`$${specs.bill_of_materials_summary.hardware_cost_estimate.toFixed(2)}`, 80, 100);

  // Warnings
  if (specs.alerts.length > 0) {
      doc.setFillColor(254, 242, 242); // Red 50
      doc.setDrawColor(239, 68, 68); // Red 500
      doc.rect(20, 115, pageWidth - 40, 30 + (specs.alerts.length * 5), 'FD');
      
      doc.setTextColor(185, 28, 28); // Red 700
      doc.setFontSize(10);
      doc.text("ENGINEERING ALERTS:", 25, 125);
      specs.alerts.forEach((alert, i) => {
          doc.text(`• ${alert}`, 25, 133 + (i*6));
      });
  }

  // Footer
  doc.setFontSize(8);
  doc.setTextColor(150, 150, 150);
  doc.text("Generated by Precision Cabinetry Estimator • Powered by Gemini", 20, pageHeight - 10);

  // -- Page 2: Manufacturing Schedule --
  doc.addPage();
  doc.setTextColor(0,0,0);
  doc.setFontSize(16);
  doc.text("Cutlist & Hardware Schedule", 20, 20);

  const tableData = specs.cabinets.map(cab => {
      // We calculate model data here just to count parts
      const config = { ...DEFAULT_CONFIG, materialThickness: 18 };
      // Simulate parts count: 2 Sides, 1 Bottom, 1 Top, 1 Back
      const partsCount = 5 + (cab.dimensions.width > 600 ? 1 : 0); 
      
      return [
        cab.name,
        `${cab.dimensions.width} x ${cab.dimensions.height} x ${cab.dimensions.depth}`,
        cab.type,
        `${partsCount} Parts (See Nesting)`
      ];
  });

  (doc as any).autoTable({
    head: [['Cabinet Name', 'Dimensions (mm)', 'Type', 'Configuration']],
    body: tableData,
    startY: 30,
    theme: 'grid',
    headStyles: { fillColor: [15, 23, 42] },
    styles: { fontSize: 9 }
  });

  return doc;
};

export const calculateNestingLayout = (specs: CabinetrySpecs) => {
  const SHEET_W = 2400;
  const SHEET_H = 1200;
  
  let sheets: any[] = [{ id: 1, usedArea: 0, parts: [] }];
  
  specs.cabinets.forEach(cab => {
    cab.components.forEach(comp => {
      const partArea = comp.dimensions.l * comp.dimensions.w;
      
      let placed = false;
      for(let sheet of sheets) {
        if (sheet.usedArea + partArea < (SHEET_W * SHEET_H * 0.85)) { 
           sheet.parts.push(comp);
           sheet.usedArea += partArea;
           placed = true;
           break;
        }
      }
      
      if (!placed) {
        sheets.push({ id: sheets.length + 1, usedArea: partArea, parts: [comp] });
      }
    });
  });
  
  return sheets;
};