import { useState, Children } from "react";

type CollapsibleContainerProps = {
  title: string;
  children: React.ReactNode;
};

export default function CollapsibleContainer ({ title, children }: CollapsibleContainerProps) {
  const [isOpen, setIsOpen] = useState(true);

  return (
    <div>
      <button 
        onClick={() => setIsOpen(!isOpen)}
        className="w-full p-2.5 border-b border-border font-bold text-center rounded-t-md mb-4 cursor-pointer hover:opacity-80 transition-opacity bg-secondary"
      >
        <span className="mr-2">{isOpen ? '▼' : '▶'}</span>
        {title}
      </button>
      
      {isOpen && (
        <div className={Children.count(children) > 1 ? "flex gap-4 max-w-full" : "w-full"}>
          {children}
        </div>
      )}
    </div>
  );
};