import { ReactNode, useRef, useState } from "react";

interface Props {
  triggerLabel: ReactNode;
  triggerClassName?: string;
  dialogClassName?: string;
  title: string;
  onOpen?: () => void;
  children: ReactNode;
}

function InfoDialog({
  triggerLabel,
  triggerClassName = "text-button",
  dialogClassName = "",
  title,
  onOpen,
  children,
}: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  // Closed dialogs stay empty: in the page source they would outweigh the calculator itself.
  const [open, setOpen] = useState(false);

  return (
    <>
      <button
        type="button"
        className={triggerClassName}
        onClick={() => {
          setOpen(true);
          onOpen?.();
          dialog.current?.showModal();
        }}
      >
        {triggerLabel}
      </button>
      <dialog
        ref={dialog}
        className={`info-dialog ${dialogClassName}`.trim()}
        onClick={(event) => {
          if (event.target === dialog.current) dialog.current?.close();
        }}
        onClose={() => setOpen(false)}
      >
        <div className="info-dialog-head">
          <h2>{title}</h2>
          <button
            type="button"
            className="text-button"
            onClick={() => dialog.current?.close()}
          >
            Close
          </button>
        </div>
        {open && children}
      </dialog>
    </>
  );
}

export default InfoDialog;
