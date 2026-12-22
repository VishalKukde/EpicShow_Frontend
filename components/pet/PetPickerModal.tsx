"use client";

import { useState } from "react";
import { Check, PawPrint, X } from "lucide-react";
import { useEscapeKey } from "@/hooks/useEscapeKey";
import { usePetStore } from "@/store/petStore";
import type { PetId } from "./sprites";
import styles from "./pet.module.css";
import { PETS, PetBody, type PetDef } from "./sprites";

/** Pick which pet lives on the EpicShow logo. The choice shows up on the logo straight away. */
export default function PetPickerModal({ open, onClose, dark }: { open: boolean; onClose: () => void; dark?: boolean }) {
  const pet = usePetStore((state) => state.pet);
  const enabled = usePetStore((state) => state.enabled);
  const setPet = usePetStore((state) => state.setPet);
  const setEnabled = usePetStore((state) => state.setEnabled);
  const [hover, setHover] = useState<PetId | null>(null);
  useEscapeKey(open, onClose);
  if (!open) return null;

  const card = (selected: boolean) =>
    `relative flex cursor-pointer flex-col items-center gap-1.5 rounded-2xl border p-3 text-center transition ${
      selected
        ? "border-indigo-500 bg-indigo-500/10 ring-2 ring-indigo-500/40"
        : dark
          ? "border-white/10 bg-white/[0.03] hover:border-white/25 hover:bg-white/[0.06]"
          : "border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50"
    }`;

  return (
    <div onClick={onClose} className={`fixed inset-0 z-[70] flex items-center justify-center p-4 backdrop-blur-sm ${dark ? "bg-black/70" : "bg-slate-900/40"}`}>
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Choose a pet"
        onClick={(event) => event.stopPropagation()}
        className={`max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-3xl border p-5 shadow-2xl sm:p-6 ${dark ? "border-white/10 bg-zinc-950 text-zinc-100" : "border-slate-200 bg-white text-slate-900"}`}
      >
        <div className="mb-4 flex items-start justify-between gap-3">
          <div>
            <h3 className="flex items-center gap-2 text-lg font-semibold tracking-tight">
              <PawPrint className="h-4 w-4 text-indigo-500" /> Choose your pet
            </h3>
            <p className={`text-xs ${dark ? "text-zinc-400" : "text-slate-500"}`}>
              It lives on the EpicShow logo. Every pet plays, naps, paints and flies home the same way.
            </p>
          </div>
          <button
            onClick={onClose}
            aria-label="Close"
            className={`cursor-pointer rounded-full p-2 transition ${dark ? "bg-white/8 text-zinc-100 hover:bg-white/12" : "bg-slate-100 text-slate-700 hover:bg-slate-200"}`}
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <button
          type="button"
          role="switch"
          aria-checked={enabled}
          onClick={() => setEnabled(!enabled)}
          className={`mb-4 flex w-full cursor-pointer items-center justify-between gap-3 rounded-2xl border px-4 py-3 text-left transition ${dark ? "border-white/10 bg-white/[0.03] hover:bg-white/[0.06]" : "border-slate-200 bg-slate-50 hover:bg-slate-100"}`}
        >
          <span>
            <span className="block text-sm font-semibold">Show my pet</span>
            <span className={`block text-[11px] ${dark ? "text-zinc-400" : "text-slate-500"}`}>
              {enabled ? "It's out, living on the logo." : "Hidden. Your pet is waiting for you."}
            </span>
          </span>
          <span className={`relative h-6 w-11 shrink-0 rounded-full transition-colors ${enabled ? "bg-indigo-600" : dark ? "bg-zinc-700" : "bg-slate-300"}`}>
            <span className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all ${enabled ? "left-[22px]" : "left-0.5"}`} />
          </span>
        </button>

        <div className={`grid grid-cols-2 gap-3 sm:grid-cols-4 transition-opacity ${enabled ? "" : "opacity-60"}`}>
          {PETS.map((def: PetDef) => (
            <button
              key={def.id}
              type="button"
              aria-pressed={enabled && pet === def.id}
              onClick={() => setPet(def.id)}
              onMouseEnter={() => setHover(def.id)}
              onMouseLeave={() => setHover(null)}
              className={card(enabled && pet === def.id)}
            >
              {enabled && pet === def.id && (
                <span className="absolute right-2 top-2 grid h-5 w-5 place-items-center rounded-full bg-indigo-600 text-white">
                  <Check className="h-3 w-3" />
                </span>
              )}
              <span className={styles.preview} data-act={hover === def.id || (enabled && pet === def.id) ? "dance" : "sit"} aria-hidden>
                <svg viewBox="-1 -1 22 24">
                  <PetBody def={def} />
                </svg>
              </span>
              <span className="text-sm font-semibold">{def.name}</span>
              <span className={`text-[11px] leading-tight ${dark ? "text-zinc-400" : "text-slate-500"}`}>{def.tagline}</span>
            </button>
          ))}

        </div>

        <div className={`mt-5 flex items-center justify-between gap-3 border-t pt-4 ${dark ? "border-white/8" : "border-slate-100"}`}>
          <p className={`text-[11px] ${dark ? "text-zinc-500" : "text-slate-400"}`}>Saved on this device.</p>
          <button onClick={onClose} className="cursor-pointer rounded-full bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700">
            Done
          </button>
        </div>
      </div>
    </div>
  );
}
