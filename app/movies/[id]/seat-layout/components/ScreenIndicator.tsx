/** Curved screen with its light falling towards the front row. */
const ScreenIndicator = () => (
  <div className="mx-auto mb-3 w-full max-w-2xl px-6 text-center">
    <svg viewBox="0 0 600 52" className="block w-full" aria-hidden="true">
      <defs>
        <linearGradient id="screen-beam" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#8b9cff" stopOpacity="0.32" />
          <stop offset="1" stopColor="#8b9cff" stopOpacity="0" />
        </linearGradient>
      </defs>
      <path d="M20 22 Q300 -6 580 22 L600 52 L0 52 Z" fill="url(#screen-beam)" />
      <path d="M20 22 Q300 -6 580 22" fill="none" stroke="#a5b4fc" strokeWidth="5" strokeLinecap="round" />
    </svg>
    <p className="-mt-2 text-[10px] font-semibold uppercase tracking-[0.3em] opacity-55">All eyes this way</p>
  </div>
);

export default ScreenIndicator;
