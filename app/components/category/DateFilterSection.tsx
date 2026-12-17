"use client";

import { CategoryFilterSection } from "./CategoryControls";
import styles from "./dateFilter.module.css";

/** Single-day picker for the listing filter modals. `value` is YYYY-MM-DD or "". */
export default function DateFilterSection({
  value,
  onChange,
}: {
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <CategoryFilterSection title="Date">
      <input
        type="date"
        aria-label="Date"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className={styles.input}
      />
    </CategoryFilterSection>
  );
}
