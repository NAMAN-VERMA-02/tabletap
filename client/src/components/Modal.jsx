import { useContext, useLayoutEffect, useRef } from 'react';
import { ToastDialogContext } from './AppToaster';

export default function Modal({ open, title, onClose, children }) {
  const setDialogs = useContext(ToastDialogContext);
  const dialogRef = useRef(null);

  useLayoutEffect(() => {
    const dialog = dialogRef.current;
    if (!open) return undefined;

    dialog.showModal();
    setDialogs?.((current) => [...current, dialog]);

    return () => {
      setDialogs?.((current) => current.filter((entry) => entry !== dialog));
      if (dialog.open) dialog.close();
    };
  }, [open, setDialogs]);

  return (
    <dialog
      ref={dialogRef}
      aria-label={title}
      className="fixed inset-0 z-50 m-0 h-full max-h-none w-full max-w-none items-end justify-center bg-transparent p-0 open:flex backdrop:bg-stone-950/50 backdrop:backdrop-blur-sm sm:items-center sm:p-4"
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      {open && (
        <div className="max-h-[90vh] w-full overflow-y-auto rounded-t-md bg-sand p-6 shadow-2xl sm:max-w-lg sm:rounded-md sm:p-8">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="display text-3xl">{title}</h2>
            <button onClick={onClose} className="rounded p-1 text-stone-500 hover:bg-stone-100" aria-label="Close">
              ✕
            </button>
          </div>
          {children}
        </div>
      )}
    </dialog>
  );
}
