import React from "react";
import { nanoid } from "nanoid";
import { useDraggable } from "@dnd-kit/core";

import { Bars3Icon, ClockIcon, Cog6ToothIcon, CheckBadgeIcon } from '@heroicons/react/24/solid';

type BlockTemplateProps = {
    title: string;
    input?: string;
    color?: string;             
};

export default function BlockTemplate({ title, input }: BlockTemplateProps) {
    // Generar un ID único para cada template
    const templateId = React.useMemo(() => `template-${nanoid()}`, []);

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
        case 'Ejecutar': return <Cog6ToothIcon className="w-5 h-5 flex-shrink-0" />;
        case 'Verificar': return <CheckBadgeIcon className="w-5 h-5 flex-shrink-0" />;
        case 'Esperar': return <ClockIcon className="w-5 h-5 flex-shrink-0" />;
        }
    };
    
    const { attributes, listeners, setNodeRef } = useDraggable({
        id: templateId,
        data: {
            title,
            input,
            type: "template"
        }
    });
    

    return (
        <div 
            ref={setNodeRef} 
            {...attributes} 
            {...listeners} 
            className={`border border-border p-4 m-4 rounded-lg flex items-center justify-between gap-1 ${getColor(title)} w-30 cursor-grab select-none active:cursor-grabbing`}
        >
            <Bars3Icon className="w-5 h-5 cursor-grab flex-shrink-0" />
            <p className="text-text font-semibold font-medium">{title}</p>
            {getIcon(title)}
        </div>
    );
}