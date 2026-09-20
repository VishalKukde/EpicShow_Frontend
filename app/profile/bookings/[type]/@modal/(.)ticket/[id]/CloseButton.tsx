"use client";

import { useRouter } from "next/navigation";
import { X } from "lucide-react";
import styles from "./components/ticketModal.module.css";

export default function CloseButton({ closeHref }: { closeHref: string }) {
  const router = useRouter();

  const closeModal = () => {
    if (window.history.length > 1) {
      router.back();
    } else {
      router.push(closeHref);
    }
  };

  return (
    <button onClick={closeModal} className={styles.close} aria-label="Close ticket">
      <X size={16} />
    </button>
  );
}
