import { createContext, useState } from 'react';
import { createPortal } from 'react-dom';
import { Toaster } from 'react-hot-toast';

export const ToastDialogContext = createContext(null);

export default function AppToaster({ children }) {
  const [dialogs, setDialogs] = useState([]);

  // Only the topmost modal and its descendants are interactive.
  return (
    <ToastDialogContext.Provider value={setDialogs}>
      {children}
      {createPortal(<Toaster position="top-right" />, dialogs.at(-1) ?? document.body)}
    </ToastDialogContext.Provider>
  );
}
