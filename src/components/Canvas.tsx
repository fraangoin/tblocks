import React from "react";
import Slot from "./Slot";
import { FileData, BlockSlot } from "../types/types.tsx";

type CanvasProps = {
  id: string;
  slots?: BlockSlot[];
  setSlots: React.Dispatch<React.SetStateAction<BlockSlot[]>>;
  filesElemento: FileData[];
  filesAccion: FileData[];
  cantNav: number;
  hasNav: boolean;
};

export default function Canvas({ id, slots = [], setSlots, filesElemento, filesAccion, cantNav, hasNav }: CanvasProps) {

  const showTitle = id === 'canvasA' || id === 'canvasB' || id === 'canvasC';

  const getTitle = (id: string) => {
    switch(id) {
        case 'canvasA': return 'Navegador 1';
        case 'canvasB': return 'Navegador 2';
        case 'canvasC': return 'Navegador 3';
        }
    };

  return (
    <div className="flex flex-col flex-1 w-full p-1.5 bg-background text-text rounded-lg shadow-md overflow-hidden min-h-fit">
    {/* .canvas-header */}
    {showTitle &&
      <div className="bg-secondary p-2.5 border-b border-border font-bold text-center rounded-t-md mb-4">
        {getTitle(id)}
      </div>
    }
    
    {/* .slots-container */}
    <div className="flex flex-col gap-2 p-0 w-full">
      {slots.map((slot) => (
        <Slot 
          key={slot.id} 
          id={slot.id} 
          block={slot.block}
          canvasId={id}
          setSlots={setSlots} 
          filesElemento={filesElemento}
          filesAccion={filesAccion}
          cantNav={cantNav}
          hasNav={hasNav}
        />
      ))}
    </div>
  </div>
  );
}