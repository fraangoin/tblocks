import { useState } from "react";
import { FileData, BlockSlot } from "../types/types.tsx";
import toast, { Toaster } from 'react-hot-toast';

import { PlayIcon } from '@heroicons/react/24/solid';
import { ReporterModal } from "./ReporterModal.tsx";

type CompilerProps = {
  filesElemento: FileData[];
  filesAccion: FileData[];
  slotsA: BlockSlot[];
  slotsB: BlockSlot[];
  slotsC: BlockSlot[];
  slotsInit: BlockSlot[];
  slotsFin: BlockSlot[];
  cantNavegadores: number;
  combinarOrden: boolean;
  isDisabled: boolean;
  capturas: boolean;
};

const { ipcRenderer } = window.require('electron'); // Para usar IPC

export default function Compiler({ filesAccion, filesElemento, slotsA, slotsB, slotsC, slotsFin, slotsInit, cantNavegadores, combinarOrden, isDisabled, capturas}: CompilerProps) {

  const [testResults, setTestResults] = useState([]);
  const [testContent, setTestContent] = useState('');
  const [isOpen, setIsOpen] = useState(false);

  const testEjecucion = async (compilar: boolean) => {
    if(filesAccion.length === 0) {
      console.error("No hay archivos de acción para ejecutar el test.");
      return;
    }
    const loadingToast = toast.loading('Ejecutando...');
    try {
      const resultado = await ipcRenderer.invoke('ejecutar-test', filesAccion, filesElemento, slotsA, slotsB, slotsC, slotsInit, slotsFin, cantNavegadores, combinarOrden, compilar, capturas);
      toast.dismiss(loadingToast);
      if (resultado.parsedResults) {
        setTestResults(resultado.parsedResults);
        setTestContent(resultado.testContent);
        setIsOpen(true);
      } else {
        toast.error('No se pudieron parsear los resultados');
      }
    } catch (error) {
      console.error('Error en la ejecución:', error);
      toast.dismiss(loadingToast);
      
      toast.error(`Error: ${error instanceof Error ? error.message : String(error)}`);
    }
  };

  return (
    <>
        <button 
          className={`flex items-center justify-between font-semibold px-6 py-3 rounded-md ${
            isDisabled 
              ? 'bg-gray-600 cursor-not-allowed hover:bg-gray-700' 
              : 'bg-link hover:bg-link-hover'
          } text-white`}
          onClick={() => testEjecucion(true)}
          disabled={isDisabled}
          title={isDisabled ? "Se deben completar todos los campos requeridos" : "Realizar el testeo en base a las instrucciones detalladas en el panel principal"}
        >
          Iniciar testeo
          <PlayIcon className="w-6 h-6 text-white inline-block ml-2"/>
        </button>
        <Toaster/>
        <ReporterModal isOpen={isOpen} onClose={() => setIsOpen(false)} results={testResults} testContent={testContent}/>
    </>
  )
};
