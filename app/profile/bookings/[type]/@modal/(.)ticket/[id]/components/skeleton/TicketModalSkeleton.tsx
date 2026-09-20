import styles from "../ticketModal.module.css";

/** Loading placeholder that mirrors the ticket layout (stub + three detail columns). */
export default function TicketModalSkeleton() {
  return (
    <div className={`${styles.card} animate-pulse`}>
      <div className={styles.grid}>
        <aside className={styles.stub}>
          <div className={styles.stubTop}>
            <span className="h-5 w-20 rounded-full bg-white/20" />
          </div>
          <div className={styles.stubBottom}>
            <span className="block h-6 w-40 rounded bg-white/20" />
            <span className="mt-3 block h-4 w-32 rounded bg-white/15" />
            <span className="mt-2 block h-3 w-24 rounded bg-white/10" />
            <div className={styles.seatWrap}>
              <div className="flex gap-2">
                {[0, 1, 2].map((i) => (
                  <span key={i} className="h-6 w-10 rounded-lg bg-white/15" />
                ))}
              </div>
            </div>
          </div>
          <span className={styles.perforation} aria-hidden="true" />
        </aside>

        <div className={styles.body}>
          <div className={styles.bodyHead}>
            <div className={styles.bookingId}>
              <span className="block h-3 w-20 rounded" style={{ background: "var(--tk-line)" }} />
              <span className="mt-1.5 block h-4 w-44 rounded" style={{ background: "var(--tk-line)" }} />
            </div>
            <div className={styles.total}>
              <span className="block h-3 w-10 rounded" style={{ background: "var(--tk-line)" }} />
              <span className="mt-1.5 block h-6 w-24 rounded" style={{ background: "var(--tk-line)" }} />
            </div>
          </div>

          <div className={styles.sections}>
            {[0, 1, 2].map((col) => (
              <section key={col} className={styles.section}>
                <span className="mb-3 block h-3 w-24 rounded" style={{ background: "var(--tk-line)" }} />
                <div className={styles.rows}>
                  {[0, 1, 2, 3, 4].map((row) => (
                    <div key={row} className={styles.row}>
                      <span className="h-3 w-20 rounded" style={{ background: "var(--tk-line)" }} />
                      <span className="h-3 w-16 rounded" style={{ background: "var(--tk-line)" }} />
                    </div>
                  ))}
                </div>
              </section>
            ))}
          </div>

          <div className={styles.footer}>
            <div className="flex items-center justify-between gap-3">
              <span className="h-9 w-28 rounded-xl" style={{ background: "var(--tk-line)" }} />
              <span className="h-9 w-40 rounded-xl" style={{ background: "var(--tk-line)" }} />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
