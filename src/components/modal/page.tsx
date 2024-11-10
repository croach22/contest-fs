import { Icon } from '@iconify/react';
import React, { ReactNode } from 'react';

interface ModalProps {
  isOpen?: boolean;
  onClose?: () => void;
  title?: string;
  children?: ReactNode;
  isClose?: boolean;
  spacing?: string;
  className?:string;
}

const Modal: React.FC<ModalProps> = ({ isOpen, onClose, title, children, isClose, spacing,className }) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-10 backdrop-blur-sm">
      <div className={`bg-black rounded-lg shadow-lg h-auto p-${spacing} ${className}`}>
        <div className="flex justify-between items-center">
          <div className="flex-1 text-center">
            {title && <h2 className="text-xl font-semibold">{title}</h2>}
          </div>
          {isClose && (
            <button className="text-white" onClick={onClose}>
              <Icon icon="mingcute:close-line" className="w-5 h-5" />
            </button>
          )}
        </div>
        <div>{children}</div>
      </div>
    </div>
  );
};

export default Modal;