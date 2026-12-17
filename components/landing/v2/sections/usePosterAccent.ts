"use client";

import { useEffect, useState } from "react";

export type PosterAccent = { background: string; text: string };

const HUE_BUCKETS = 24;
const cache = new Map<string, PosterAccent | null>();

const toHsl = (r: number, g: number, b: number) => {
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const l = (max + min) / 2;
  const d = max - min;
  if (d === 0) return { h: 0, s: 0, l };
  const s = d / (1 - Math.abs(2 * l - 1));
  const sector = max === r ? ((g - b) / d + 6) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return { h: sector * 60, s, l };
};

// Relative luminance (WCAG) of an HSL colour, used to pick readable button text.
const luminance = (h: number, s: number, l: number) => {
  const channel = (n: number) => {
    const k = (n + h / 30) % 12;
    const v = l - s * Math.min(l, 1 - l) * Math.max(-1, Math.min(k - 3, 9 - k, 1));
    return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * channel(0) + 0.7152 * channel(8) + 0.0722 * channel(4);
};

/** The most prominent colourful hue in the image, or null for a near-greyscale poster. */
const readAccent = (image: HTMLImageElement): PosterAccent | null => {
  const canvas = document.createElement("canvas");
  canvas.width = 24;
  canvas.height = 36;
  const context = canvas.getContext("2d", { willReadFrequently: true });
  if (!context) return null;
  context.drawImage(image, 0, 0, canvas.width, canvas.height);
  const { data } = context.getImageData(0, 0, canvas.width, canvas.height);

  const buckets = Array.from({ length: HUE_BUCKETS }, () => ({ weight: 0, h: 0, s: 0 }));
  for (let i = 0; i < data.length; i += 4) {
    const { h, s, l } = toHsl(data[i] / 255, data[i + 1] / 255, data[i + 2] / 255);
    if (s < 0.25 || l < 0.15 || l > 0.85) continue; // skip greys, shadows and highlights
    const weight = s * (1 - Math.abs(l - 0.5));
    const bucket = buckets[Math.floor(h / (360 / HUE_BUCKETS)) % HUE_BUCKETS];
    bucket.weight += weight;
    bucket.h += h * weight;
    bucket.s += s * weight;
  }

  const top = buckets.reduce((best, bucket) => (bucket.weight > best.weight ? bucket : best));
  if (top.weight < 4) return null;

  const h = Math.round(top.h / top.weight);
  const s = Math.min(0.85, Math.max(0.55, top.s / top.weight));
  const l = 0.48;

  return {
    background: `hsl(${h} ${Math.round(s * 100)}% ${l * 100}%)`,
    text: luminance(h, s, l) > 0.18 ? "#0b0c11" : "#ffffff",
  };
};

/** Button colours taken from a movie poster. Null means "use the default theme". */
export function usePosterAccent(imageUrl?: string | null) {
  const [accent, setAccent] = useState<PosterAccent | null>(null);

  useEffect(() => {
    if (!imageUrl) return;
    let active = true;
    const apply = (value: PosterAccent | null) => {
      if (active) setAccent(value);
    };

    const image = new window.Image();
    image.onload = () => {
      const value = cache.get(imageUrl) ?? readAccent(image);
      cache.set(imageUrl, value);
      apply(value);
    };
    image.onerror = () => apply(null);
    // Read a tiny copy through the Next image optimizer: same origin, so the canvas may read it.
    image.src = `/_next/image?url=${encodeURIComponent(imageUrl)}&w=64&q=75`;

    return () => {
      active = false;
    };
  }, [imageUrl]);

  return imageUrl ? accent : null;
}
