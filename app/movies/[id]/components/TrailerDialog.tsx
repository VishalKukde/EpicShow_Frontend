"use client";

import { useEffect, useRef } from "react";
import { X } from "lucide-react";
import styles from "./trailerDialog.module.css";

type TrailerDialogProps = {
  videoId: string;
  title: string;
  onClose: () => void;
};

/** A native modal dialog: it traps focus, closes on Escape and restores focus. */
export default function TrailerDialog({ videoId, title, onClose }: TrailerDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog || dialog.open) return;
    dialog.showModal();
    const previousOverflow = document.documentElement.style.overflow;
    document.documentElement.style.overflow = "hidden";
    return () => {
      document.documentElement.style.overflow = previousOverflow;
      dialog.close();
    };
  }, []);

  return (
    <dialog
      ref={dialogRef}
      aria-label={`${title} trailer`}
      className={styles.dialog}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      onClick={(event) => {
        // Only the backdrop reports the dialog itself as the target.
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div className={styles.header}>
        <h2 className={styles.title}>{title}: Trailer</h2>
        <button type="button" onClick={onClose} aria-label="Close trailer" className={styles.close}>
          <X size={18} />
        </button>
      </div>
      <iframe
        className={styles.frame}
        src={`https://www.youtube-nocookie.com/embed/${videoId}?autoplay=1&rel=0`}
        title={`${title} trailer`}
        allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
        referrerPolicy="strict-origin-when-cross-origin"
        allowFullScreen
      />
    </dialog>
  );
}
