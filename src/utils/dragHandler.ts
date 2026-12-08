import { DragEndEvent } from '@dnd-kit/core';
import { nanoid } from 'nanoid';
import { Block, BlockSlot } from '../types/types';

interface DragEndHandlerParams {
  event: DragEndEvent;
  slotsA: BlockSlot[];
  slotsB: BlockSlot[];
  slotsC: BlockSlot[];
  slotsInit: BlockSlot[];
  slotsFin: BlockSlot[];
  setSlotsA: React.Dispatch<React.SetStateAction<BlockSlot[]>>;
  setSlotsB: React.Dispatch<React.SetStateAction<BlockSlot[]>>;
  setSlotsC: React.Dispatch<React.SetStateAction<BlockSlot[]>>;
  setSlotsInit: React.Dispatch<React.SetStateAction<BlockSlot[]>>;
  setSlotsFin: React.Dispatch<React.SetStateAction<BlockSlot[]>>;
}

export const handleDragEnd = ({
  event,
  slotsA,
  slotsB,
  slotsC,
  slotsInit,
  slotsFin,
  setSlotsA,
  setSlotsB,
  setSlotsC,
  setSlotsInit,
  setSlotsFin
}: DragEndHandlerParams) => {
  const { active, over } = event;
  
  if (!over) return;

  const overData = over.data.current || {};
  const activeData = active.data.current || {};
  
  const targetCanvasId = overData.canvasId;
    const targetSlotId = overData.slotId;
    
    if (!targetCanvasId || !targetSlotId) {
      return;
    }

   // Helper: Obtener los slots según el canvasId
  const getSlots = (canvasId: string): BlockSlot[] => {
    switch(canvasId) {
      case "canvasA": return slotsA;
      case "canvasB": return slotsB;
      case "canvasC": return slotsC;
      case "canvasInit": return slotsInit;
      case "canvasFin": return slotsFin;
      default: return [];
    }
  };

  // Helper: Obtener el setter según el canvasId
  const getSetSlots = (canvasId: string) => {
    switch(canvasId) {
      case "canvasA": return setSlotsA;
      case "canvasB": return setSlotsB;
      case "canvasC": return setSlotsC;
      case "canvasInit": return setSlotsInit;
      case "canvasFin": return setSlotsFin;
      default: return () => {};
    }
  };

  // Verificar si el slot de destino ya está ocupado
  const targetSlots = getSlots(targetCanvasId);
  const targetSlot = targetSlots.find(slot => slot.id === targetSlotId);
  
  if (targetSlot?.block) {
    return;
  }

  // Determinar si el elemento activo es un template o un bloque existente
  const isTemplate = activeData.type === "template";
  const sourceCanvasId = activeData.canvasId;
  const sourceSlotId = activeData.slotId;
  
  // Caso 1: Arrastrando desde un template para crear un nuevo bloque
  if (isTemplate) {
    const newBlock: Block = {
      id: nanoid(),
      title: activeData.title || "Untitled",
      input: activeData.input || "",
      targetFile: activeData.targetFile || "",
    };
    
    const setSlots = getSetSlots(targetCanvasId);
    
    setSlots(prevSlots => {
      return prevSlots.map(slot => 
        slot.id === targetSlotId ? { ...slot, block: newBlock } : slot
      );
    });
    return;
  }
  
  // Caso 2: Moviendo un bloque existente dentro del mismo canvas
  if (sourceCanvasId === targetCanvasId) {
    const setSlots = getSetSlots(sourceCanvasId);
    const currentSlots = getSlots(sourceCanvasId);
    
    // Encontrar el bloque en el canvas de origen
    const sourceSlot = currentSlots.find(slot => slot.id === sourceSlotId);
    const blockToMove = sourceSlot?.block || null;
    
    if (blockToMove) {
      setSlots(prevSlots => {
        return prevSlots.map(slot => {
          if (slot.id === sourceSlotId) {
            // Vaciar el slot de origen
            return { ...slot, block: null };
          } else if (slot.id === targetSlotId) {
            // Colocar el bloque en el slot de destino
            return { ...slot, block: blockToMove };
          }
          return slot;
        });
      });
    }
    return;
  }
  
  // Caso 3: Moviendo un bloque entre diferentes canvas
  if (sourceCanvasId && sourceCanvasId !== targetCanvasId) {
    const sourceSlots = getSlots(sourceCanvasId);
    const sourceSlot = sourceSlots.find(slot => slot.id === sourceSlotId);
    const blockToMove = sourceSlot?.block || null;
    
    if (blockToMove) {
      // Actualizar el canvas de origen (eliminar el bloque)
      const setSourceSlots = getSetSlots(sourceCanvasId);
      setSourceSlots(prevSlots => {
        return prevSlots.map(slot => 
          slot.id === sourceSlotId ? { ...slot, block: null } : slot
        );
      });
      
      // Actualizar el canvas de destino (añadir el bloque)
      const setTargetSlots = getSetSlots(targetCanvasId);
      setTargetSlots(prevSlots => {
        return prevSlots.map(slot => 
          slot.id === targetSlotId ? { ...slot, block: blockToMove } : slot
        );
      });
    }
  }
}
