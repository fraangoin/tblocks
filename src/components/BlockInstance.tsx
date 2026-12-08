import React from "react";
import { useDraggable } from "@dnd-kit/core";
import { CSS } from "@dnd-kit/utilities";
import SelectInput from "./SelectInput";
import { BlockSlot, FileData } from "../types/types";

import { Bars3Icon, ClockIcon, Cog6ToothIcon, CheckBadgeIcon, ExclamationTriangleIcon } from '@heroicons/react/24/solid';

interface BlockInstanceProps {
  id: string;
  title: string;
  input?: string;
  targetFile?: string;
  targetBrowser?: string;
  verificationType?: string; 
  canvasId: string;
  setSlots: React.Dispatch<React.SetStateAction<BlockSlot[]>>;
  slotId: string;
  filesElemento: FileData[];
  filesAccion: FileData[];
  cantNav: number;
  hasNav: boolean;
}

export default function BlockInstance({ id, title, input, targetFile, targetBrowser, verificationType, canvasId, setSlots, slotId, filesElemento, filesAccion, cantNav, hasNav }: BlockInstanceProps) {

  const getColor = (type: string) => {
    switch(type) {
        case 'Ejecutar': return 'bg-acciones-500';
        case 'Verificar': return 'bg-elementos-500';
        case 'Esperar': return 'bg-esperas-500';
        default: return 'bg-secondary';
    }
  };

  const getIcon = (type: string) => {
    switch(type) {
        case 'Ejecutar': return <Cog6ToothIcon className="w-7 h-7 flex-shrink-0" />;
        case 'Verificar': return <CheckBadgeIcon className="w-7 h-7 flex-shrink-0" />;
        case 'Esperar': return <ClockIcon className="w-7 h-7 flex-shrink-0" />;
    }
  };

  const handleFileChange = (value: string) => {
    setSlots(prev => 
      prev.map(slot => {
        // Solo actualiza si el slot tiene un block y el ID coincide
        if (slot.block && slot.block.id === id) {
          return {
            ...slot,
            block: { ...slot.block, targetFile: value }
          };
        }
        return slot;
      })
    );
  };

  const handleBrowserChange = (value: string) => {
    setSlots(prev => 
      prev.map(slot => {
        // Solo actualiza si el slot tiene un block y el ID coincide
        if (slot.block && slot.block.id === id) {
          return {
            ...slot,
            block: { ...slot.block, targetBrowser: value }
          };
        }
        return slot;
      })
    );
  };

  const handleVerificationTypeChange = (value: string) => {
    setSlots(prev => 
      prev.map(slot => {
        if (slot.block && slot.block.id === id) {
          return {
            ...slot,
            block: { ...slot.block, verificationType: value }
          };
        }
        return slot;
      })
    );
  };


  
  const { attributes, listeners, setNodeRef, transform, isDragging } = useDraggable({
    id,
    data: {
      title,
      input,
      targetFile,
      canvasId,
      slotId,
      type: "instance"
    }
  });
  
  // Crear un objeto de estilo correcto para el transform
  const style = transform ? {
    transform: CSS.Transform.toString(transform),
    opacity: isDragging ? 0.5 : 1
  } : {
    opacity: isDragging ? 0.5 : 1
  };

  // Array de navegadores disponibles para selects
  const navegadores = Array.from({ length: cantNav }, (_, i) => 
    i === 0 ? 'myBrowser' : `myBrowser${i + 1}`
  );

  // Determinar tipo y opciones según el bloque
  let selectType = "";
  let selectOptions: FileData[] | string[] | number[] = [];

  if (title === "Ejecutar") {
    selectType = "bloque de acciones";
    selectOptions = filesAccion;
  } else if (title === "Verificar") {
    selectType = "elemento";
    selectOptions = filesElemento;
  } else if (title === "Esperar") {
    selectType = "espera";
    selectOptions = [2, 5, 10, 30];
  }
    
  return (
    <div 
      ref={setNodeRef} 
      {...attributes} 
      {...listeners} 
      style={style} 
      className={`rounded-md shadow-md w-full py-5 px-2 flex items-center gap-2 touch-none cursor-grab select-none ${getColor(title)} relative justify-between active:cursor-grabbing overflow-y-hidden overflow-x-auto min-h-[70px]`}
      data-instance-id={id}
      data-canvas-id={canvasId}
      data-slot-id={slotId}
    >
      <Bars3Icon className="w-5 h-5 cursor-grab flex-shrink-0" />
      <div className="flex items-center gap-2 h-6 flex-1 justify-center">
        {hasNav && (
        <>
          <span className="text-text font-semibold px-2 whitespace-nowrap">En</span>
          <SelectInput 
            id={id + '-browser'}
            options={navegadores}
            type={selectType}
            value={targetBrowser || ""}
            onChange={handleBrowserChange}
            isBrowser={true}
            cantNav={cantNav}
          />
        </>
          )}
        <span className="text-text font-semibold px-2 whitespace-nowrap">{title}</span>
        {title === "Verificar" && input === "select" && (
          <SelectInput 
            id={id + '-verification-type'}
            options={['existe', 'no existe']}
            type="tipo"
            value={verificationType || 'existe'}
            onChange={handleVerificationTypeChange}
            isBrowser={false}
            cantNav={cantNav}
          />
        )}
        {input === "select" && (
          <SelectInput 
            id={id}
            options={selectOptions}
            type={selectType}
            value={targetFile}
            onChange={handleFileChange}
            isBrowser={false}
            cantNav={cantNav}
          />
        )}
        {input === "select" && targetFile === "" && (
          <ExclamationTriangleIcon className="w-7 h-7 text-red-500 flex-shrink-0" />
        )}
      </div>
      {getIcon(title) && <div className="flex-shrink-0">{getIcon(title)}</div>}
    </div>
  );
}
