import { useCallback } from 'react';
import { BlockSlot, FileData } from '../types/types';

interface ProjectData {
  filesAccion: FileData[];
  filesElemento: FileData[];
  slotsA: BlockSlot[];
  slotsB: BlockSlot[];
  slotsC: BlockSlot[];
  slotsInit: BlockSlot[];
  slotsFin: BlockSlot[];
  isTestDifOrden: boolean;
  navegadores: number;
}

interface UseProjectManagerProps {
  filesAccion: FileData[];
  filesElemento: FileData[];
  slotsA: BlockSlot[];
  slotsB: BlockSlot[];
  slotsC: BlockSlot[];
  slotsInit: BlockSlot[];
  slotsFin: BlockSlot[];
  isTestDifOrden: boolean;
  navegadores: number;
  setFilesAccion: (files: FileData[]) => void;
  setFilesElemento: (files: FileData[]) => void;
  setSlotsA: (slots: BlockSlot[]) => void;
  setSlotsB: (slots: BlockSlot[]) => void;
  setSlotsC: (slots: BlockSlot[]) => void;
  setSlotsInit: (slots: BlockSlot[]) => void;
  setSlotsFin: (slots: BlockSlot[]) => void;
  setTestDifOrden: (value: boolean) => void;
  setNavegadores: (value: number) => void;
}

export const useProjectManager = ({
  filesAccion,
  filesElemento,
  slotsA,
  slotsB,
  slotsC,
  slotsInit,
  slotsFin,
  isTestDifOrden,
  navegadores,
  setFilesAccion,
  setFilesElemento,
  setSlotsA,
  setSlotsB,
  setSlotsC,
  setSlotsInit,
  setSlotsFin,
  setTestDifOrden,
  setNavegadores
}: UseProjectManagerProps) => {

  const saveProject = useCallback(async () => {
    const projectData: ProjectData = {
      filesAccion,
      filesElemento,
      slotsA,
      slotsB,
      slotsC,
      slotsInit,
      slotsFin,
      isTestDifOrden,
      navegadores
    };

    try {
      const { ipcRenderer } = window.require('electron');
      const filePath = await ipcRenderer.invoke('save-project', projectData);
      
      if (filePath) {
        return true;
      }
      return false;
    } catch (error) {
      console.error('Error guardando proyecto:', error);
      return false;
    }
  }, [filesAccion, filesElemento, slotsA, slotsB, slotsC, slotsInit, slotsFin, isTestDifOrden, navegadores]); 

  const loadProject = useCallback(async () => {
    try {
      const { ipcRenderer } = window.require('electron');
      const projectData = await ipcRenderer.invoke('load-project');
      
      if (projectData) {
        setFilesAccion(projectData.filesAccion || []);
        setFilesElemento(projectData.filesElemento || []);
        setSlotsA(projectData.slotsA || []);
        setSlotsB(projectData.slotsB || []);
        setSlotsC(projectData.slotsC || []);
        setSlotsInit(projectData.slotsInit || []);
        setSlotsFin(projectData.slotsFin || []);
        setTestDifOrden(projectData.isTestDifOrden || false);
        setNavegadores(projectData.navegadores || 2);
        
        return true;
      }
      return false;
    } catch (error) {
      console.error('Error cargando proyecto:', error);
      return false;
    }
  }, [setFilesAccion, setFilesElemento, setSlotsA, setSlotsB, setSlotsC, setSlotsInit, setSlotsFin, setTestDifOrden, setNavegadores]);

  return {
    saveProject,
    loadProject
  };
};
