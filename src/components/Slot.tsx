import React, { useState } from "react";
import { useDroppable } from "@dnd-kit/core";
import BlockInstance from "./BlockInstance";
import { Block, BlockSlot, FileData } from "../types/types.tsx";
import { ExclamationTriangleIcon, TrashIcon } from "@heroicons/react/24/outline";
import { Modal } from "./Modal";

interface SlotProps {
  id: string;
  block: Block | null;
  canvasId: string;
  setSlots: React.Dispatch<React.SetStateAction<BlockSlot[]>>;
  filesElemento: FileData[];
  filesAccion: FileData[];
  cantNav: number;
  hasNav: boolean;
}

export default function Slot({ id, block, canvasId, setSlots, filesElemento, filesAccion, cantNav, hasNav }: SlotProps) {
  const [isOpen, setIsOpen] = useState(false);
  
  const { setNodeRef, isOver } = useDroppable({
    id,
    data: {
      slotId: id,
      canvasId: canvasId
    }
  });

  const handleRemove = () => {
    setSlots(prev => 
      prev.map(slot => {
        if (slot.block && slot.block.id === block?.id) {
          return { ...slot, block: null };
        }
        return slot;
      })
    );
  };

  return (
    <>
      <div className="flex items-center gap-2">
        <div 
          ref={setNodeRef} 
          className={`h-20 border border-dashed rounded p-2 transition-all duration-200 ease-in-out flex flex-col justify-center overflow-hidden flex-1
            ${isOver ? 'slot-border-accent bg-slot-highlight' : ''} ${!block ? 'border-border bg-slot-empty' : ''}`}
        >
          {block ? (
            <BlockInstance 
              id={block.id} 
              title={block.title} 
              input={block.input}
              targetFile={block.targetFile}
              targetBrowser={block.targetBrowser}
              verificationType={block.verificationType}
              canvasId={canvasId}
              setSlots={setSlots}
              slotId={id}
              filesElemento={filesElemento}
              filesAccion={filesAccion}
              cantNav={cantNav}
              hasNav={hasNav}
            />
          ) : (
            <div className="text-text opacity-50 flex items-center justify-center h-10 italic"></div>
          )}
        </div>
        
        {/* TrashIcon fuera del Slot */}
        {block && (
          <TrashIcon
            className="w-7 h-7 cursor-pointer text-red-400 hover:text-red-300 flex-shrink-0"
            onClick={() => setIsOpen(true)}
          />
        )}
      </div>

      {/* Modal */}
      <Modal isOpen={isOpen} onClose={() => setIsOpen(false)} maxWidth='max-w-lg'>
        <div className="flex flex-col items-center text-center">
          <ExclamationTriangleIcon className="w-12 h-12 text-yellow-500 mb-4" />
          <p className="mb-6 text-lg">¿Estás seguro que deseas eliminar esta instrucción?</p>
        </div>
        <div className="flex gap-4 justify-center">
          <button
            onClick={() => setIsOpen(false)}
            className="px-5 py-2.5 rounded-md bg-gray-600 hover:bg-gray-700 text-white"
          >
            Cancelar
          </button>
          <button
            onClick={() => { handleRemove(); setIsOpen(false); }}
            className="px-5 py-2.5 rounded-md bg-red-600 hover:bg-red-700 text-white"
          >
            Eliminar
          </button>
        </div>
      </Modal>
    </>
  );
}