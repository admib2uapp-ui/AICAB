// Data Models for the Cabinetry App

export interface ProjectMeta {
  client_name: string;
  scaling_method: string;
  unit_system: string;
}

export interface ComponentDims {
  l: number;
  w: number;
}

// UI/State Representation
export interface CabinetComponent {
  part_name: string;
  material: string;
  thickness: number;
  dimensions: ComponentDims;
}

export interface CabinetDims {
  width: number;
  height: number;
  depth: number;
}

export interface CabinetPosition {
  x: number;
  y: number;
  z: number;
}

export interface Cabinet {
  id: string;
  type: string;
  name: string;
  dimensions: CabinetDims;
  inference_note: string;
  position: CabinetPosition;
  components: CabinetComponent[];
}

// ENGINEERING / MANUFACTURING SPECIFIC TYPES (PHASE 1)
export interface EngineeringConfig {
  materialThickness: number; // usually 16mm or 18mm
  shelfPinDiameter: number; // usually 5mm
  systemPitch: number; // 32mm
  frontSetback: number; // 37mm
  rearSetback: number; // 37mm or calculated
}

export interface ManufacturingPart {
  id: string;
  name: string;
  width: number; // x axis on CNC
  height: number; // y axis on CNC
  thickness: number; // z axis
  material: string;
  layerData: any; // MakerJS model
}

export interface BOMSummary {
  total_sheets_18mm: number;
  hardware_cost_estimate: number;
}

export interface CabinetrySpecs {
  project_meta: ProjectMeta;
  alerts: string[];
  cabinets: Cabinet[];
  bill_of_materials_summary: BOMSummary;
}

// Chat Models

export enum Sender {
  USER = 'user',
  AI = 'ai',
  SYSTEM = 'system'
}

export interface Message {
  id: string;
  sender: Sender;
  text: string;
  timestamp: Date;
  specs?: CabinetrySpecs; // If the message contains generated specs
  imageUrl?: string; // If user uploaded an image
  isThinking?: boolean;
}

export enum AppMode {
  CHAT = 'chat',
  SPECS = 'specs',
  VISUALIZER = 'visualizer', // New 3D/Engine mode
  IMAGE_GEN = 'image_gen',
  VIDEO_GEN = 'video_gen'
}

// Model Configurations
export enum GenerationModel {
  FAST_LITE = 'gemini-2.5-flash-lite', // Quick text
  REASONING_PRO = 'gemini-3-pro-preview', // Complex logic/Vision
  SEARCH_FLASH = 'gemini-3-flash-preview', // Grounding
  IMAGE_GEN_PRO = 'gemini-3-pro-image-preview', // High quality generation
  IMAGE_EDIT_FLASH = 'gemini-2.5-flash-image', // Editing
  VIDEO_VEO = 'veo-3.1-fast-generate-preview' // Video
}

// GLOBAL WINDOW AUGMENTATION FOR CONSOLE TESTING
declare global {
  interface Window {
    CabinetEngine: any;
    process: any;
  }
}
