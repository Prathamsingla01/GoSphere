import { useEffect } from 'react';

/**
 * Adds Escape-key closing and initial focus management for accessible modals.
 */
export function useModalAccessibility(isOpen, onClose, initialFocusRef) {
  useEffect(() => {
    if (!isOpen) return;

    initialFocusRef?.current?.focus();

    function handleKeyDown(event) {
      if (event.key === 'Escape') {
        onClose();
      }
    }

    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, onClose, initialFocusRef]);
}
