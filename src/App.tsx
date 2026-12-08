import { useState, useRef } from 'react'
import './App.css'
import './globals.css'
import { nanoid } from "nanoid";

import {DndContext} from '@dnd-kit/core';
import { DragEndEvent } from '@dnd-kit/core';
import { handleDragEnd as handleDragEndUtil } from './utils/dragHandler.ts';

import { DocumentIcon, FolderOpenIcon, ArrowDownTrayIcon, AdjustmentsHorizontalIcon, PlusCircleIcon } from '@heroicons/react/24/solid';

import BlockTemplate from './components/BlockTemplate'
import Canvas from './components/Canvas'
import FileImporter from './components/FileImporter';
import { Block, BlockSlot, FileData, MAX_SLOTS, SECONDARY_SLOTS } from './types/types';
import Compiler from './components/Compiler';
import { useProjectManager } from './hooks/useProjectManager';
import CollapsibleContainer from './components/CollapsibleContainer';
import { Modal } from './components/Modal.tsx';


function App() {
  // Inicializar los slots para ambos canvas
  const createInitialSlots = (cantSlots: number, initialBlocks: Block[] = []) => {
    const slots: BlockSlot[] = Array(cantSlots).fill(null).map((_, index) => ({
      id: `slot-${nanoid()}`,
      block: initialBlocks[index] || null
    }));
    return slots;
  };

  const [isConfigOpen, setIsConfigOpen] = useState(false);
  const [isTestDifOrden, setTestDifOrden] = useState(false);
  const [capturas, setCapturas] = useState(false);
  const [navegadores, setNavegadores] = useState(2);

  // Inicializar con algunos bloques en posiciones específicas
  const [slotsA, setSlotsA] = useState<BlockSlot[]>(createInitialSlots(MAX_SLOTS,[]));
  const [slotsB, setSlotsB] = useState<BlockSlot[]>(createInitialSlots(MAX_SLOTS,[]));
  const [slotsC, setSlotsC] = useState<BlockSlot[]>(createInitialSlots(MAX_SLOTS,[]));
  const [slotsInit, setSlotsInit] = useState<BlockSlot[]>(createInitialSlots(SECONDARY_SLOTS,[]));
  const [slotsFin, setSlotsFin] = useState<BlockSlot[]>(createInitialSlots(SECONDARY_SLOTS,[]));

  // Inicializar archivos a importar
  const [filesAccion, setFilesAccion] = useState<FileData[]>([]);
  const [filesElemento, setFilesElemento] = useState<FileData[]>([]);

  // Inicializar gestor de proyectos
  const { saveProject, loadProject } = useProjectManager({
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
  });

  // Handler guardado de proyecto
  const handleSave = async () => {
    const success = await saveProject();
    if (success) {
      alert('¡Proyecto guardado!');
    } else {
      alert('Error al guardar');
    }
  };

  // Handler carga de proyecto
  const handleLoad = async () => {
    const success = await loadProject();
    if (success) {
      alert('¡Proyecto cargado!');
    }
  };

  // Referencia para el contenedor de scroll principal
  const scrollContainerRef = useRef<HTMLDivElement>(null);

  const onDragEnd = (event: DragEndEvent) => {
  handleDragEndUtil({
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
  });
};

  // Manejo de tamaño de fuente
  const [fontSizeIndex, setFontSizeIndex] = useState(0);
  const fontSizes = ['text-base', 'text-lg', 'text-xl'];
  const cycleFontSize = () => {
    setFontSizeIndex((prev) => (prev + 1) % fontSizes.length);
  };

  // Verificar si hay algún bloque sin completar
  const hasEmptyTargetFile = () => {
    const allSlots = [ ...slotsA, ...slotsB, ...slotsC, ...slotsInit, ...slotsFin ];
    
    return allSlots.some(slot => 
      slot.block && 
      slot.block.input === "select" && 
      slot.block.targetFile === ""
    );
  };

  const handleNew = () => {
    setSlotsA(createInitialSlots(MAX_SLOTS, []));
    setSlotsB(createInitialSlots(MAX_SLOTS, []));
    setSlotsC(createInitialSlots(MAX_SLOTS, []));
    setSlotsInit(createInitialSlots(SECONDARY_SLOTS, []));
    setSlotsFin(createInitialSlots(SECONDARY_SLOTS, []));
    setFilesAccion([]);
    setFilesElemento([]);
    setNavegadores(2);
    setTestDifOrden(false);
  };

  const agregarLinea = (seccion: 'init' | 'testeo' | 'fin') => {
    const nuevoSlot = (): BlockSlot => ({ id: `slot-${nanoid()}`, block: null });

    switch (seccion) {
      case 'init':
        setSlotsInit(prev => [...prev, nuevoSlot()]);
        break;
      case 'testeo':
        setSlotsA(prev => [...prev, nuevoSlot()]);
        setSlotsB(prev => [...prev, nuevoSlot()]);
        setSlotsC(prev => [...prev, nuevoSlot()]);
        break;
      case 'fin':
        setSlotsFin(prev => [...prev, nuevoSlot()]);
        break;
    }
  };

  const renderBotonAgregarLinea = (seccion: 'init' | 'testeo' | 'fin') => (
    <div className="flex justify-center">
      <button
        onClick={() => agregarLinea(seccion)}
        title="Agregar línea de instrucciones"
        className="flex items-center gap-2 px-4 py-2 rounded-md bg-secondary text-text hover:text-white hover:brightness-110 transition-colors border border-border"
      >
        <PlusCircleIcon className="w-5 h-5" />
        <span>Agregar línea</span>
      </button>
    </div>
  );

  return (
    <DndContext onDragEnd={onDragEnd}>
      {/* .app */}
      <div className={`"bg-app p-2.5 m-2.5 rounded-lg shadow-lg h-screen-app box-border flex flex-nowrap overflow-hidden ${fontSizes[fontSizeIndex]}`}>   
     
        {/* .sidebar */}
        <aside className="w-64 bg-secondary p-5 text-text flex flex-col gap-2.5 min-h-0 overflow-x-hidden overflow-y-auto overscroll-x-none touch-pan-y">
          
          <div className="flex items-center justify-center gap-4 p-3 bg-background rounded-lg">
            <button
              onClick={handleNew}
              title="Nuevo proyecto"
              className="icon-button hover:text-link"
            >
              <DocumentIcon className="w-6 h-6" />
            </button>

            <button
              onClick={handleLoad}
              title="Cargar proyecto"
              className="icon-button hover:text-link"
            >
              <FolderOpenIcon className="w-6 h-6" />
            </button>

            <button
              onClick={handleSave}
              title="Guardar proyecto"
              className="icon-button hover:text-link"
            >
              <ArrowDownTrayIcon className="w-6 h-6" />
            </button>

            <button onClick={cycleFontSize} className="h-6 px-2 bg-transparent hover:text-link flex items-center justify-center"
              title="Cambiar tamaño de fuente">
              <span className="font-bold text-base">Aa</span>
            </button>

            <button
              onClick={() => setIsConfigOpen(true)}
              title="Configuraciones relacionadas al testeo"
              className="icon-button hover:text-link"
            >
              <AdjustmentsHorizontalIcon className="w-6 h-6" />
            </button>
          </div>

          <Compiler
            filesAccion={filesAccion} 
            filesElemento={filesElemento} 
            slotsA={slotsA} 
            slotsB={slotsB}
            slotsC={slotsC}
            slotsInit={slotsInit} 
            slotsFin={slotsFin}
            cantNavegadores={navegadores}
            combinarOrden={isTestDifOrden}
            isDisabled={hasEmptyTargetFile()}
            capturas={capturas}
          />
            
          {/* .blocks-container */}
          <div className="p-2 bg-background justify-center text-text rounded-lg shadow-md">
            <p className="pt-2 pb-6 h-6 text-white font-semibold text-center">Instrucciones</p>
            <BlockTemplate title="Ejecutar" input="select" />
            <BlockTemplate title="Verificar" input="select" />
            <BlockTemplate title="Esperar" input="select" />
          </div>
          
          {/* .acciones-container */}
          <div className="p-6 bg-acciones-700 text-text rounded-lg shadow-md min-h-36 max-h-64 overflow-y-auto">
            <FileImporter
              title={"Bloques de acciones"}
              tooltip={"Bloques de acciones"}
              files={filesAccion}  
              setFiles={setFilesAccion}
            />
          </div>
          
          {/* .elementos-container */}
          <div className="p-6 bg-elementos-700 text-text rounded-lg shadow-md min-h-36 max-h-64 overflow-y-auto">
            <FileImporter
              title={"Elementos"}
              tooltip={"Elementos"}
              files={filesElemento}  
              setFiles={setFilesElemento}
            />
          </div>
        </aside>
        
        {/* .main */}
        <div 
          ref={scrollContainerRef} 
          className="flex flex-1 p-6 bg-wh text-text rounded-lg shadow-md overflow-y-auto overflow-x-hidden flex-col h-full gap-2.5 min-h-0"
        >
          {/* .setup-container */}
          <CollapsibleContainer title="Instrucciones de inicialización">
            <div className="flex flex-col gap-3 w-full">
              <div className="flex-shrink-0">
                <Canvas
                  id="canvasInit"
                  slots={slotsInit}
                  setSlots={setSlotsInit}
                  filesElemento={filesElemento}
                  filesAccion={filesAccion}
                  cantNav={navegadores}
                  hasNav={true}
                />
              </div>
              {renderBotonAgregarLinea('init')}
            </div>
          </CollapsibleContainer>
          
          {/* .canvases-container */}
          
          <CollapsibleContainer title="Instrucciones de testeo">
          <div className="flex flex-col gap-3 w-full">
              <div className="flex flex-row flex-1 gap-5 overflow-hidden">
                <Canvas
                  id="canvasA" 
                  slots={slotsA} 
                  setSlots={setSlotsA} 
                  filesElemento={filesElemento} 
                  filesAccion={filesAccion}
                  cantNav={navegadores}
                  hasNav={false}
                />
                <Canvas 
                  id="canvasB" 
                  slots={slotsB} 
                  setSlots={setSlotsB} 
                  filesElemento={filesElemento} 
                  filesAccion={filesAccion}
                  cantNav={navegadores}
                  hasNav={false}
                />
                {navegadores==3 && <Canvas 
                  id="canvasC"
                  slots={slotsC}
                  setSlots={setSlotsC}
                  filesElemento={filesElemento}
                  filesAccion={filesAccion}
                  cantNav={navegadores}
                  hasNav={false}
                />}
              </div>
              {renderBotonAgregarLinea('testeo')}
            </div>
          </CollapsibleContainer>
          
        <CollapsibleContainer title="Volver al estado incial">
          <div className="flex flex-col gap-3 w-full">
            <div className="flex">
              <Canvas
                id="canvasFin"
                slots={slotsFin}
                setSlots={setSlotsFin}
                filesElemento={filesElemento}
                filesAccion={filesAccion}
                cantNav={navegadores}
                hasNav={true}
              />
            </div>
            {renderBotonAgregarLinea('fin')}
          </div>
        </CollapsibleContainer>

        </div>
      </div>
      <Modal isOpen={isConfigOpen} onClose={() => setIsConfigOpen(false)} title="Configuraciones relacionadas al testeo" maxWidth="max-w-xl">
        <div className="flex flex-col gap-4 text-left">
          {/* Selector de navegadores */}
          <div className="flex flex-col gap-2">
            <label htmlFor="navegadoresSelect" className="text-white text-base">
              Cantidad de navegadores para el testeo:
            </label>
            <select
              id="navegadoresSelect"
              value={navegadores}
              onChange={(e) => setNavegadores(Number(e.target.value))}
              className="px-4 py-2 rounded-md bg-secondary text-white border border-border focus:border-link focus:outline-none"
            >
              <option value={2}>2 navegadores</option>
              <option value={3}>3 navegadores</option>
            </select>
          </div>
          {/* Selector de orden */}
          <div className="flex flex-col gap-2">
            <label htmlFor="ordenSelect" className="text-white text-base">
              Generación automática de casos de teseo adicionales:
            </label>
            <select
              id="ordenSelect"
              value={isTestDifOrden ? "true" : "false"}
              onChange={(e) => setTestDifOrden(e.target.value === "true")}
              className="px-4 py-2 rounded-md bg-secondary text-white border border-border focus:border-link focus:outline-none"
            >
              <option value="false">Deshabilitada</option>
              <option value="true">Habilitada - 2 casos adicionales</option>
            </select>
          </div>
          <div className="flex flex-col gap-2">
            <label htmlFor="capturasSelect" className="text-white text-base">
              Capturas de pantalla ante errores:
            </label>
            <select
              id="capturasSelect"
              value={String(capturas)}
              onChange={(e) => setCapturas(e.target.value === "true")}
              className="px-4 py-2 rounded-md bg-secondary text-white border border-border focus:border-link focus:outline-none"
            >
              <option value="false">Deshabilitadas</option>
              <option value="true">Habilitadas</option>
            </select>
          </div>
        </div>
      </Modal>
    </DndContext>
    
 
);
}

export default App;