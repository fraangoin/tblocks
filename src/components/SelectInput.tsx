import { FileData } from "../types/types";

interface SelectInputProps {
    options: FileData[] | string[] | number[];
    id?: string;
    type: string;
    value?: string;
    onChange: (value: string) => void;
    isBrowser: boolean;
    cantNav?: number;
  }

export default function SelectInput({ options, type, value, onChange, isBrowser = false, cantNav }: SelectInputProps) {

    const getColor = (type: string) => {
      switch(type) {
          case 'bloque de acciones': return 'bg-acciones-100';
          case 'elemento': return 'bg-elementos-100';
          case 'tipo': return 'bg-elementos-100';
          case 'espera': return 'bg-esperas-100';
          default: return 'bg-secondary';
      }
    };

    const getWidth = (type: string, cantNav: number) => {
      if (cantNav === 2) {
        switch(type) {
          default: return 'max-w-[200px] md:max-w-[400px]';
        }
      }
      switch(type) {
        default: return 'max-w-[100px] md:max-w-[200px]';
      }
    };

    return (
      <select
      className={`text-primary border border-border rounded px-2 py-1.5 w-auto ${getWidth(type, cantNav || 2)} ${value === "" ? "border-red-300 bg-gray-50 text-red-500" : getColor(type)}`}
      value={value}
      onChange={(e) => {onChange(e.target.value)}}>
        {options.length === 0 ? (
          <option value="" disabled>No hay {type} disponible</option>
        ) : (
          <>
            {type !== "tipo" && <option value="">Selecciona {isBrowser ? "navegador" : type}</option>}
            {type === "tipo" ? (
              options.map(option => (
                <option key={String(option)} value={String(option)}>
                  {String(option)}
                </option>
              ))
            ) : type === "espera" ? (
              options.map(option => (
                <option key={String(option)} value={String(option)}>
                  {String(option)+" segundos"}
                </option>
              ))
            ) : isBrowser ? (
              options.map((option, index) => (
                <option key={index} value={String(option)}>
                  Navegador {index + 1}
                </option>
              ))
            ) : (
              options.map(option => {
                const fileOption = option as FileData;
                return (
                  <option key={fileOption.title} value={fileOption.title}>
                    {fileOption.title}
                  </option>
                );
              })
            )}
          </>
        )}
      </select>
    );
  }