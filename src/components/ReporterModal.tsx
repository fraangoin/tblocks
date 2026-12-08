import { useState } from "react";
import { Modal } from "./Modal.tsx";
import { CheckCircleIcon, ExclamationTriangleIcon } from '@heroicons/react/24/solid';

const { ipcRenderer } = window.require('electron'); // Para usar IPC

interface TestResult {
  testName: string;
  passed: boolean;
  blocks: {
    browser: string;
    action: string;
    file: string;
    status: string;
    errorMessage: string | null;
  }[];
}

interface ReporterModalProps {
  isOpen: boolean;
  onClose: () => void;
  results: TestResult[];
  testContent?: string; // El contenido del script generado
}

export function ReporterModal({ isOpen, onClose, results, testContent }: ReporterModalProps) {
  const title = "Resultados del testeo";
  const [collapsed, setCollapsed] = useState<boolean[]>(
    new Array(results?.length || 0).fill(true)  // Empezar colapsados
  );

  const toggleCollapsed = (index: number) => {
    setCollapsed(prev => {
      const newStates = [...prev];
      newStates[index] = !newStates[index];
      return newStates;
    });
  };

  const handleGuardar = async (testCase: TestResult) => {
    // Generar reporte en texto
    const verificacionFallida = testCase.blocks.find(b => b.status === '✗' && b.action === 'Verificar');
    const ejecucionFallida = testCase.blocks.find(b => b.status === '✗' && b.action !== 'Verificar');
    
    const reporte = `Reporte de testeo - ${new Date().toLocaleString()}

Bloques ejecutados
${testCase.blocks.map((block, idx) => 
  `${idx + 1}. Navegador ${block.browser}: ${block.action} ${block.file} - ${block.status === '✓' ? 'EXITOSO' : 'FALLIDO'}`
).join('\n')}

Resultados
Verificación: ${verificacionFallida ? 'Resultado inesperado' : 'Verificación esperada'}
Ejecución: ${ejecucionFallida ? 'Resultado fallido' : 'Resultado exitoso'}
`;

    try {
      const result = await ipcRenderer.invoke('guardar-test-y-reporte', 
        testContent || '// No hay contenido del test',
        reporte
      );
      
      if (result.success) {
        alert(`Guardado exitosamente!\n\nTest: ${result.testPath}\nReporte: ${result.reportPath}`);
      } else if (!result.cancelled) {
        alert(`Error al guardar: ${result.error}`);
      }
    } catch (error) {
      alert(`Error: ${error}`);
    }
  };

  if (!results || results.length === 0) {
    return null;
  }

  const getBlockStatus = (action: string, status: string) => {
    if (status === '✓') {
      if (action === 'Verificar') {
        return {
          text: 'Verificación esperada',
          icon: <CheckCircleIcon className="w-5 h-5 text-green-400" />,
          color: 'text-green-400'
        };
      }

      return {
        text: 'Resultado exitoso',
        icon: <CheckCircleIcon className="w-5 h-5 text-green-400" />,
        color: 'text-green-400'
      };
    }
    
    if (action === 'Verificar') {
      return {
        text: 'Resultado inesperado',
        icon: <ExclamationTriangleIcon className="w-5 h-5 text-yellow-400" />,
        color: 'text-yellow-400'
      };
    }
    
    return {
      text: 'Resultado fallido',
      icon: <ExclamationTriangleIcon className="w-5 h-5 text-red-400" />,
      color: 'text-red-400'
    };
  };


  // Helper para determinar estado de ejecuciones/verificaciones
  const getStatus = (testCase: TestResult) => {
    const failedBlock = testCase.blocks.find(b => b.status === '✗');
    
    if (!failedBlock) {
      // Sin fallos
      return {
        ejecuciones: { text: 'Resultado exitoso', icon: <CheckCircleIcon className="w-5 h-5 text-green-400" />, textColor: 'text-green-400' },
        verificaciones: { text: 'Verificación esperada', icon: <CheckCircleIcon className="w-5 h-5 text-green-400" />, textColor: 'text-green-400' },
        showVerificaciones: true
      };
    }
    
    if (failedBlock.action === 'Verificar') {
      return {
        ejecuciones: { text: 'Resultado exitoso', icon: <CheckCircleIcon className="w-5 h-5 text-green-400" />, textColor: 'text-green-400' },
        verificaciones: { text: 'Resultado inesperado', icon: <ExclamationTriangleIcon className="w-5 h-5 text-yellow-400" />, textColor: 'text-yellow-400' },
        showVerificaciones: true
      };
    }
    
    // Falló en Ejecutar
    return {
      ejecuciones: { text: 'Resultado fallido', icon: <ExclamationTriangleIcon className="w-5 h-5 text-red-400" />, textColor: 'text-red-400' },
      verificaciones: null,
      showVerificaciones: false
    };
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title={title} maxWidth="max-w-5xl">
      <div className="flex flex-col gap-3 max-h-[90vh] overflow-y-auto">
        {results.map((testCase, index) => {
          const status = getStatus(testCase);
          
          return (
            <div key={index} className="p-4 bg-secondary rounded">
              {/* Header con título, resultados y flecha - SIEMPRE VISIBLE */}
              <div 
                className="flex items-center justify-between cursor-pointer hover:bg-primary/50 p-2 rounded"
                onClick={() => toggleCollapsed(index)}
              >
                <div className="flex flex-col gap-2 flex-1">
                  <h3 className="font-semibold text-lg">
                    {testCase.testName}
                  </h3>
                  
                  {/* Ejecuciones y Verificaciones - SIEMPRE VISIBLES */}
                  <div className="flex flex-col gap-1">
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-base">Ejecuciones:</span>
                      <span className={`${status.ejecuciones.textColor} text-base`}>{status.ejecuciones.text}</span>
                      {status.ejecuciones.icon}
                    </div>
                    {status.showVerificaciones && status.verificaciones && (
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-base">Verificaciones:</span>
                        <span className={`${status.verificaciones.textColor} text-base`}>{status.verificaciones.text}</span>
                        {status.verificaciones.icon}
                      </div>
                    )}
                  </div>
                </div>
                
                {/* Flecha colapsable */}
                <span className="text-text text-xl">
                  {collapsed[index] ? '▼' : '▲'}
                </span>
              </div>

              {/* Contenido colapsable con el detalle */}
              {!collapsed[index] && (
                <>
                  {/* Reporte de bloques */}
                  <div className="p-3 border-t border-border bg-gray-900 mt-3">
                    <div className="text-gray-300 font-mono text-sm space-y-2">
                      {testCase.blocks.map((block, blockIndex) => {
                        const blockStatus = getBlockStatus(block.action, block.status);
                        
                        return (
                          <div key={blockIndex} className="p-2 rounded">
                            <div className="flex items-center justify-between">
                              <span>
                                Navegador {block.browser}: {block.action} {block.file}
                              </span>
                              <div className="flex items-center gap-2">
                                <span className={blockStatus.color}>{blockStatus.text}</span>
                                {blockStatus.icon}
                              </div>
                            </div>
                            {block.errorMessage && (
                              <div className="text-red-300 text-xs mt-2 p-2 bg-red-950 rounded">
                                {block.errorMessage}
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                  
                  {/* Botón guardar */}
                  <div className="flex justify-end mt-3">
                    <button 
                      onClick={() => handleGuardar(testCase)}
                      className="px-4 py-2 rounded-md bg-link hover:bg-link-hover text-white"
                    >
                      Guardar test y reporte
                    </button>
                  </div>
                </>
              )}
            </div>
          );
        })}
      </div>
    </Modal>
  );
}