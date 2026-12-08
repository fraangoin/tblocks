interface ModalProps {
  isOpen: boolean;
  onClose: () => void;
  title?: string;
  children: React.ReactNode;
  maxWidth?: string;
}

export function Modal({ isOpen, onClose, title, children, maxWidth = "max-w-md"}: ModalProps) {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      {/* Backdrop */}
      <div 
        className="absolute inset-0 bg-black/50 backdrop-blur-sm"
        onClick={onClose}
      />
      
      {/* Modal */}
      <div className={`relative bg-background border border-border rounded-lg shadow-lg ${maxWidth} w-full mx-4 p-6`}>
        {/* Header */}
        {title && (
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-xl font-semibold text-white flex-1 text-center">{title}</h2>
            <button
              onClick={onClose}
              className="p-0 bg-transparent border-none text-text hover:text-white transition-colors text-lg leading-none"
            >
              ✕
            </button>
          </div>
        )}
        {/* Content */}
        <div className="text-text">
          {children}
        </div>
      </div>
    </div>
  );
}