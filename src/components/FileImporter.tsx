import { Dispatch, SetStateAction, useState } from 'react';
import { FileData } from '../types/types';

import { TrashIcon, PlusCircleIcon } from '@heroicons/react/24/solid';
import { ExclamationTriangleIcon } from '@heroicons/react/24/outline';
import { Modal } from './Modal';


// Interfaz con dispatch y setStateAction, luego tal vez cambiar a File
interface FileImporterProps {
  title: string;
  tooltip?: string;
  files: FileData[];
  setFiles: Dispatch<SetStateAction<FileData[]>>;
}

// Crea un elemento tipo archivo
function createNewFile(title: string, content: string){
  const newFile: FileData = {
    id: Date.now().toString(),
    title: title,
    content: content
  };
  return newFile;
}

// Elmimina un archivo del array de archivos
function removeFile(id:string, setFiles: Dispatch<SetStateAction<FileData[]>>) {
  setFiles(prevFiles => prevFiles.filter(file => file.id !== id));
}

export default function FileImporter(props : FileImporterProps) {

  const [error, setError] = useState<string>('');

  const [isOpen, setIsOpen] = useState(false);
  const [fileToDelete, setFileToDelete] = useState<{id: string, title: string} | null>(null);


  // Función para manejar la carga del archivo
  const handleFileUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    
    // Verificar si es un archivo de prueba WDIO
    if (!file.name.endsWith('.js') && !file.name.endsWith('.ts')) {
      setError('Por favor, selecciona un archivo .js o .ts válido');
      event.target.value = '';  // WIP, a ver si fixea import
      return;
    }


    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const content = e.target?.result as string;
        const newFile = createNewFile(file.name, content);
        props.setFiles((prevFiles) => [...prevFiles, newFile]);
        setError('');
        event.target.value = ''; // WIP
      } catch (err) {
        setError('Error al leer el archivo: ' + (err as Error).message);
        const newFile = createNewFile('', '');
        props.setFiles((prevFiles) => [...prevFiles, newFile]);
        event.target.value = ''; // WIP
      }
    };
    
    reader.onerror = () => {
      setError('Error al leer el archivo');
      event.target.value = ''; // WIP
    };
    
    reader.readAsText(file);
  };

  const handleOpen = (fileId: string, fileTitle: string) => {
    setFileToDelete({id: fileId, title: fileTitle});
    setIsOpen(true);
  };

  const handleRemove = () => {
    if (fileToDelete) {
      removeFile(fileToDelete.id, props.setFiles);
    }
    setIsOpen(false);
    setFileToDelete(null);
  };

  // Tipo para el mensaje de borrado
  const getType = (title: string) => {
    switch(title) {
      case 'Bloques de acciones': return 'bloque de acciones';
      case 'Elementos': return 'elemento';
      default: return 'archivo';
    }
  };


  return (
    <>
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex-1 text-center">
            <p className="text-white font-semibold leading-tight"
              title={props.tooltip}>
            {props.title}</p>
          </div>
          <label className="flex items-center justify-center cursor-pointer flex-shrink-0">
            <PlusCircleIcon className="w-6 h-6 text-text hover:brightness-90" />
            <input
              type="file"
              accept=".js,.ts"
              onChange={handleFileUpload}
              className="hidden"
            />
          </label>
        </div>
        {error && <p className="text-red-400 text-sm">{error}</p>}
        
        {props.files.length > 0 && (
          <ul className="space-y-2">
            {props.files.map((file) => (
              <li key={file.id} className="flex items-center justify-between bg-secondary p-2 rounded text-sm">
                <span>{file.title}</span>
                <TrashIcon
                  className="w-5 h-5 cursor-pointer text-red-400 hover:text-red-300"
                  onClick={() => handleOpen(file.id, file.title)}
                />
              </li>
            ))}
          </ul>
        )}
      </div>
      <Modal isOpen={isOpen} onClose={() => setIsOpen(false)} maxWidth='max-w-lg'>
        <div className="flex flex-col items-center text-center">
          <ExclamationTriangleIcon className="w-12 h-12 text-yellow-500 mb-4" />
          <p className="mb-6 text-lg">¿Estás seguro que deseas eliminar este {getType(props.title)}?</p>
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