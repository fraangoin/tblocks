export const MAX_SLOTS = 10; // Número máximo de slots por canvas
export const SECONDARY_SLOTS = 3; // Slots en canvas de inicializacion y finalizacion

export type BlockSlot = {
  id: string;
  block: Block | null;
};

export type Block = {
  id: string;
  title: string;
  input?: string;
  targetFile?: string;
  targetBrowser?: string;
  verificationType?: string;
};

// Interfaz para los datos de archivo
export type FileData = {
  id: string;
  title: string;
  content: string;
}

// Interfaz temporal
export interface ParsedData {
  imports: string[];
  describes: string[];
  its: string[];
  commands: string[];
}

export interface ProjectData {
  filesAccion: FileData[];
  filesElemento: FileData[];
  slotsA: BlockSlot[];
  slotsB: BlockSlot[];
}