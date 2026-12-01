import React from 'react';

interface AppModalProps {
  visible: boolean;
  onClose?: () => void;
  children: React.ReactNode;
  darkBackdrop?: boolean;
}

export const AppModal: React.FC<AppModalProps> = ({
  visible,
  onClose,
  children,
  darkBackdrop = false,
}) => {
  if (!visible) return null;
  return (
    <div
      className={`rc-modal-overlay ${darkBackdrop ? 'rc-modal-overlay-dark' : ''}`}
      onClick={onClose}
      role="dialog"
      aria-modal="true"
    >
      <div className="rc-modal-slot" onClick={(e) => e.stopPropagation()}>
        {children}
      </div>
    </div>
  );
};

export default AppModal;
