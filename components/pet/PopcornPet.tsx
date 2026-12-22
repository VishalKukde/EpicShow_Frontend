"use client";

import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";
import styles from "./pet.module.css";

/**
 * Poppy, a popcorn kernel that lives on the EpicShow logo. It plays there, can be picked up and put
 * anywhere, and finds its own way home: hopping if it is close, on wings or thrusters if not.
 */

const WIDTH = 28;
const HEIGHT = 31;
/** Closer to home than this, it hops back instead of flying. */
const HOP_RANGE = 220;

type Ride = "wings" | "booster" | "hop";
type Act = "sit" | "look" | "dance" | "walk" | "hop" | "paint" | "lift" | "hide" | "slip" | "wave" | "sleep" | "push" | "happy";
type Point = { x: number; y: number };

// How long each pastime lasts, in milliseconds.
const ACTS: Record<Act, number> = { sit: 2600, look: 2800, dance: 2600, walk: 4200, hop: 2400, paint: 10000, lift: 5200, hide: 4600, slip: 5600, wave: 1800, sleep: 5000, push: 1400, happy: 900 };
const PASTIMES: Act[] = ["sit", "paint", "look", "lift", "slip", "walk", "hide", "hop", "dance", "wave", "push", "sit", "sleep"];
const PAINT = "#6366f1, #6366f1";
const RIDES: Record<Ride, number> = { wings: 3200, booster: 1900, hop: 1400 };

// The body, one letter a pixel: o is the outline, c the popped corn, y the butter.
const KERNEL = [
  "......oooo......",
  "..ooooccccoo....",
  ".occccccyycoooo.",
  ".occccccccccccco",
  "oyyccccccccccyyo",
  "oycccccccccccyco",
  ".occccccccccccco",
  ".occccccccccccco",
  "occccccccccccco.",
  "occccccccccccco.",
  "oyccccccccccccco",
  ".oyycccccccccyco",
  "..ooocccooocccco",
  ".....ooo...oooo.",
];
// Each colour is drawn as a single shape over the one before, so no hairlines show between pixels at small sizes.
const shape = (letters: RegExp) =>
  KERNEL.flatMap((row, y) => [...row.matchAll(letters)].map((run) => `M${2 + run.index} ${4 + y}h${run[0].length}v1h-${run[0].length}z`)).join("");
const LAYERS = [
  { d: shape(/[^.]+/g), fill: "#c2630a" },
  { d: shape(/[cy]+/g), fill: "#fff3cf" },
  { d: shape(/y+/g), fill: "#fcc63d" },
];
const LIMB = "#8a4306";
const FACE = "#3f2a14";
/** The colour it paints the logo: the site's indigo. */
const BLUE = "#6366f1";

/** Draws rows of letters as pixels, joining neighbours of one colour into a single bar. */
const pixels = (rows: string[], left: number, top: number, ink: Record<string, string>) =>
  rows.flatMap((row, y) =>
    [...row.matchAll(/([^.])\1*/g)].map((run) => <rect key={`${y}-${run.index}`} x={left + run.index} y={top + y} width={run[0].length} height={1} fill={ink[run[1]]} />)
  );

// One wing, feather by feather from the shoulder: angle and length. The other wing is its mirror image.
const FEATHERS = [[-18, 0.62], [-4, 0.78], [10, 0.95], [24, 1.12], [38, 1.2], [52, 1.05], [66, 0.8]];
const COVERTS = [[-6, 0.5], [14, 0.62], [34, 0.68], [54, 0.55]];
const FEATHER = "M0 0C-3-1.9-9-2-13-.3-12.6 1.1-10 1.6-7 1.6-4 1.6-1.5 1.1 0 0Z";

const wing = (
  <>
    {FEATHERS.map(([angle, size]) => (
      <g key={angle} transform={`translate(3 12) rotate(${angle}) scale(${size})`}>
        <path d={FEATHER} fill="#dbe4f5" stroke="#8b9bc0" strokeWidth=".3" />
        <path d="M-1 0Q-6-.3-11.5 0" fill="none" stroke="#a9b6d6" strokeWidth=".25" />
      </g>
    ))}
    {COVERTS.map(([angle, size]) => (
      <path key={angle} d={FEATHER} transform={`translate(3 12) rotate(${angle}) scale(${size})`} fill="#fff" stroke="#b6c2de" strokeWidth=".35" />
    ))}
  </>
);

const clamp = (value: number, min: number, max: number) => Math.min(Math.max(value, min), max);
const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

export default function PopcornPet() {
  const pathname = usePathname();
  const petRef = useRef<HTMLDivElement>(null);
  // A new page puts the pet back on the logo.
  const sendHome = useRef(() => {});

  useEffect(() => {
    sendHome.current();
  }, [pathname]);

  useEffect(() => {
    const pet = petRef.current;
    if (!pet) return;
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    let mode: "home" | "drag" | "fly" = "home";
    let act: Act = "sit";
    let actStart = performance.now();
    let turn = 0;
    let landed = -1;
    const at: Point = { x: 0, y: 0 };
    let placed = false;
    let tilt = 0;
    let grab: Point = { x: 0, y: 0 };
    let pressed: Point = { x: 0, y: 0 };
    let flight = { from: { x: 0, y: 0 }, start: 0, ride: "wings" as Ride, puffed: 0 };
    let rides: Ride[] = [];
    let frame = 0;
    let painted = 0;
    // Where the logo was before being lifted; its box changes once it tilts.
    let lifting: DOMRect | null = null;

    const logo = () => document.querySelector<HTMLElement>(".site-nav-logo");
    const logoBox = () => {
      const box = logo()?.getBoundingClientRect();
      return box && box.width && box.bottom > 8 ? box : null;
    };
    const perch = (box: DOMRect, along: number): Point => ({
      x: box.left + along * (box.width - WIDTH * 0.6) - WIDTH * 0.2,
      y: Math.max(0, box.top - HEIGHT + 8),
    });
    // Where it rests and lands: standing on the tall "h" near the end of the word.
    const seat = (box: DOMRect): Point => ({ x: box.left + box.width * 0.68 - WIDTH / 2, y: Math.max(0, box.top - HEIGHT + 8) });
    const between = (a: Point, b: Point, t: number): Point => ({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t });

    /** Colours the logo from the left as far as `upTo` (0 to 1), or puts it back as it was. */
    const paint = (upTo: number, strength = 1) => {
      const style = logo()?.style;
      if (!style) return;
      const edge = `${upTo * 100}%`;
      style.backgroundImage = upTo > 0 ? `linear-gradient(90deg, transparent ${edge}, currentColor ${edge}), linear-gradient(90deg, ${PAINT})` : "";
      style.backgroundClip = upTo > 0 ? "text" : "";
      style.webkitBackgroundClip = upTo > 0 ? "text" : "";
      style.webkitTextFillColor = upTo > 0 ? `color-mix(in srgb, currentColor ${Math.round((1 - strength) * 100)}%, transparent)` : "";
    };

    /** Tips the logo up from its right end, by `degrees`; nothing puts it back. */
    const tip = (degrees: number) => {
      const style = logo()?.style;
      if (!style) return;
      style.transition = degrees ? "none" : "";
      style.transformOrigin = degrees ? "0% 100%" : "";
      style.transform = degrees ? `rotate(${-degrees}deg)` : "";
    };

    const setAct = (next: Act) => {
      paint(0);
      tip(0);
      lifting = null;
      delete pet.dataset.hold;
      delete pet.dataset.tool;
      delete pet.dataset.lift;
      act = next;
      actStart = performance.now();
      landed = -1;
      pet.dataset.act = next;
      pet.style.setProperty("--face", "1");
      if (next === "push") {
        logo()?.animate(
          [{ transform: "rotate(0)" }, { transform: "rotate(-6deg)" }, { transform: "rotate(5deg)" }, { transform: "rotate(-2deg)" }, { transform: "rotate(0)" }],
          { duration: 900, delay: 250, easing: "ease-in-out" }
        );
      }
    };
    const setMode = (next: typeof mode, ride?: Ride) => {
      mode = next;
      pet.dataset.mode = next;
      if (ride) pet.dataset.ride = ride;
      else delete pet.dataset.ride;
    };

    /** Picks how to get home from where it is and sets off. */
    const goHome = () => {
      const box = logoBox();
      const goal = box ? seat(box) : { x: 16, y: 4 };
      let ride: Ride = "hop";
      if (Math.hypot(goal.x - at.x, goal.y - at.y) > HOP_RANGE) {
        // Wings and thrusters take turns.
        if (!rides.length) rides = Math.random() < 0.5 ? ["wings", "booster"] : ["booster", "wings"];
        ride = rides.pop()!;
      }
      flight = { from: { ...at }, start: performance.now(), ride, puffed: 0 };
      pet.style.setProperty("--face", goal.x < at.x ? "-1" : "1");
      setAct("sit");
      pet.style.setProperty("--face", goal.x < at.x ? "-1" : "1");
      setMode("fly", ride);
    };

    /** The logo gives a little under each landing. */
    const squash = () =>
      logo()?.animate([{ transform: "scale(1, 1)" }, { transform: "scale(1.05, 0.86) translateY(2px)" }, { transform: "scale(1, 1)" }], { duration: 260, easing: "ease-out" });

    const puff = (x: number, y: number) => {
      const smoke = document.createElement("span");
      smoke.className = styles.puff;
      smoke.style.left = `${x}px`;
      smoke.style.top = `${y}px`;
      document.body.appendChild(smoke);
      smoke.animate(
        [{ transform: "scale(.6)", opacity: 0.9 }, { transform: `translate(${Math.random() * 14 - 7}px, 16px) scale(2.2)`, opacity: 0 }],
        { duration: 650, easing: "ease-out" }
      ).onfinish = () => smoke.remove();
    };

    /** A drop of paint in the colour being laid down. */
    const drip = (x: number, y: number, along: number) => {
      const drop = document.createElement("span");
      const colours = PAINT.split(", ");
      drop.className = styles.puff;
      drop.style.cssText = `left:${x - 2}px;top:${y}px;width:4px;height:5px;background:${colours[Math.min(colours.length - 1, Math.floor(along * colours.length))]}`;
      document.body.appendChild(drop);
      drop.animate([{ transform: "translateY(0)", opacity: 1 }, { transform: `translate(${Math.random() * 8 - 4}px, ${18 + Math.random() * 14}px)`, opacity: 0 }], { duration: 750, easing: "ease-in" }).onfinish = () => drop.remove();
    };

    // Where it wants to be while living on the logo.
    const athome = (box: DOMRect, now: number): Point => {
      const t = clamp((now - actStart) / ACTS[act], 0, 1);
      if (act === "walk") {
        // Climbs up, strolls to the first letter and back, and climbs down.
        pet.style.setProperty("--face", t < 0.5 ? "-1" : "1");
        if (t < 0.12) return between(seat(box), perch(box, 1), t / 0.12);
        if (t > 0.88) return between(perch(box, 1), seat(box), (t - 0.88) / 0.12);
        return perch(box, 1 - Math.sin(((t - 0.12) / 0.76) * Math.PI));
      }
      if (act === "hop") {
        const hops = 4;
        const count = Math.min(Math.floor(t * hops), hops - 1);
        const part = t * hops - count;
        const places = [seat(box), perch(box, 0.66), perch(box, 0.2), perch(box, 0.66), seat(box)];
        if (count !== landed) {
          if (landed >= 0) squash();
          landed = count;
        }
        const spot = between(places[count], places[count + 1], part);
        return { x: spot.x, y: spot.y - Math.sin(part * Math.PI) * 16 };
      }
      if (act === "paint") {
        // Below the word: brushes the colour on from the first letter to the last, admires it, wipes it off again.
        const under = (along: number): Point => ({ x: box.left + along * box.width - WIDTH * 0.85, y: box.bottom - 9 });
        const on = clamp((t - 0.08) / 0.4, 0, 1);
        const off = clamp((t - 0.58) / 0.32, 0, 1);
        const upTo = off > 0 ? 1 - off : on;
        paint(upTo);
        const working = (on > 0 && on < 1) || (off > 0 && off < 1);
        if (t < 0.56) {
          if (t < 0.48) pet.dataset.tool = "brush";
          else delete pet.dataset.tool;
        } else if (t < 0.92) pet.dataset.tool = "sponge";
        else delete pet.dataset.tool;
        if (t < 0.08) return between(seat(box), under(0), t / 0.08);
        if (t > 0.92) return between(under(0), seat(box), (t - 0.92) / 0.08);
        if (working) {
          if (off === 0 && now - painted > 130) {
            painted = now;
            drip(box.left + on * box.width, box.top + box.height * 0.6, on);
          }
          return { x: under(upTo).x + Math.sin(now / (off > 0 ? 60 : 150)) * (off > 0 ? 6 : 3), y: under(upTo).y + Math.sin(now / 90) * 4 };
        }
        // A proud little bounce before cleaning up.
        return { x: under(1).x, y: under(1).y - Math.abs(Math.sin(now / 130)) * 6 };
      }
      if (act === "lift") {
        // Gets under the right end, heaves the word up, wobbles under the weight, and lets it drop.
        lifting ??= box;
        const word = lifting;
        const rise = t < 0.22 ? 0 : t < 0.5 ? ease((t - 0.22) / 0.28) : t < 0.72 ? 1 + Math.sin(now / 45) * 0.06 : t < 0.8 ? 1 - ease((t - 0.72) / 0.08) : 0;
        const degrees = rise * 16;
        tip(degrees);
        const under = { x: word.right - WIDTH - 4, y: word.bottom - 9 - Math.sin((degrees * Math.PI) / 180) * (word.width - WIDTH / 2) };
        if (t >= 0.18 && t < 0.72) pet.dataset.lift = "1";
        else delete pet.dataset.lift;
        if (t < 0.18) return between(seat(word), under, t / 0.18);
        if (t < 0.8) return under;
        if (landed < 0) {
          landed = 0;
          squash();
        }
        return between(under, seat(word), (t - 0.8) / 0.2);
      }
      if (act === "hide") {
        // Slips behind the word, peeks over the top twice, and comes out again.
        const behind = (along: number): Point => ({ x: box.left + along * (box.width - WIDTH), y: box.top + box.height / 2 - HEIGHT / 2 });
        if (t < 0.2) return between(seat(box), behind(0.8), t / 0.2);
        if (t > 0.82) return between(behind(0.2), seat(box), (t - 0.82) / 0.18);
        const part = (t - 0.2) / 0.62;
        const spot = behind(0.8 - 0.6 * part);
        const peek = Math.max(0, Math.sin(part * Math.PI * 4 - Math.PI)) * 18;
        return { x: spot.x, y: spot.y - peek };
      }
      if (act === "slip") {
        // Wobbles on top, falls, catches the word by its hands and hauls itself back up.
        const top = perch(box, 0.55);
        const below = { x: top.x, y: box.bottom - 12 };
        const holding = t >= 0.34 && t < 0.66;
        if (holding) pet.dataset.hold = "1";
        else delete pet.dataset.hold;
        if (t < 0.12) return between(seat(box), top, t / 0.12);
        if (t < 0.26) return { x: top.x + Math.sin(now / 45) * 4, y: top.y };
        if (t < 0.34) {
          const fall = (t - 0.26) / 0.08;
          return between(top, { x: below.x, y: below.y + 6 }, fall * fall);
        }
        if (holding) {
          if (landed < 0) {
            landed = 0;
            squash();
          }
          return { x: below.x + Math.sin(now / 200) * 4, y: below.y + Math.max(0, 1 - (t - 0.34) * 12) * 6 };
        }
        if (t < 0.84) {
          // Up in three heaves.
          const climb = (t - 0.66) / 0.18;
          const heave = (Math.floor(climb * 3) + ease((climb * 3) % 1)) / 3;
          return between(below, top, heave);
        }
        return between(top, seat(box), (t - 0.84) / 0.16);
      }
      if (act === "happy") {
        const spot = seat(box);
        return { x: spot.x, y: spot.y - Math.sin(t * Math.PI) * 14 };
      }
      return seat(box);
    };

    const tick = (now: number) => {
      frame = window.requestAnimationFrame(tick);
      const box = logoBox();
      let shown = true;

      if (mode === "home") {
        if (!box) shown = false;
        else {
          if (!calm && now - actStart > ACTS[act]) {
            turn += 1;
            setAct(PASTIMES[turn % PASTIMES.length]);
          }
          const goal = athome(box, now);
          // Ease into place after a change of pastime; follow closely otherwise.
          const follow = placed ? (act === "sit" || act === "sleep" ? 0.16 : 0.45) : 1;
          at.x += (goal.x - at.x) * follow;
          at.y += (goal.y - at.y) * follow;
          placed = true;
          tilt = pet.dataset.hold ? Math.sin((now - actStart) / 200) * 10 : 0;
        }
      } else if (mode === "fly") {
        const goal = box ? seat(box) : { x: 16, y: 4 };
        const { from, ride } = flight;
        const t = clamp((now - flight.start) / (calm ? 300 : RIDES[ride]), 0, 1);
        const dx = goal.x - from.x;
        const dy = goal.y - from.y;
        if (ride === "hop") {
          // Little bounces, one after another.
          const hops = Math.max(2, Math.ceil(Math.hypot(dx, dy) / 45));
          at.x = from.x + dx * t;
          at.y = from.y + dy * t - Math.abs(Math.sin(t * Math.PI * hops)) * 14;
          tilt = 0;
        } else if (ride === "wings") {
          // Flaps up in a wide curve, rising and dipping with each beat.
          const side = from.x < window.innerWidth / 2 ? 1 : -1;
          const control = { x: from.x + side * window.innerWidth * 0.3, y: from.y + dy * 0.4 };
          const u = ease(t);
          const beat = Math.sin(now / 67) * 7 * (1 - t);
          at.x = (1 - u) * (1 - u) * from.x + 2 * (1 - u) * u * control.x + u * u * goal.x;
          at.y = (1 - u) * (1 - u) * from.y + 2 * (1 - u) * u * control.y + u * u * goal.y + beat;
          tilt = clamp((2 * (1 - u) * (control.x - from.x) + 2 * u * (goal.x - control.x)) / 36, -18, 18);
        } else {
          // Shakes while the boosters light, then shoots home.
          const lift = 0.22;
          if (t < lift) {
            at.x = from.x + Math.sin(now / 18) * 2;
            at.y = from.y;
            tilt = 0;
          } else {
            const u = ease((t - lift) / (1 - lift));
            at.x = from.x + dx * u;
            at.y = from.y + dy * u - Math.sin(u * Math.PI) * 70;
            tilt = clamp(dx / 14, -30, 30) * Math.sin(u * Math.PI);
          }
          if (!calm && t < 0.94 && now - flight.puffed > 45) {
            flight.puffed = now;
            puff(at.x + WIDTH / 2 - 5, at.y + HEIGHT - 4);
          }
        }
        if (t >= 1) {
          setMode("home");
          setAct("happy");
          squash();
        }
      } else if (mode === "drag") {
        tilt *= 0.85;
      }

      pet.style.visibility = shown ? "visible" : "hidden";
      const x = clamp(at.x, 0, window.innerWidth - WIDTH);
      const y = clamp(at.y, 0, window.innerHeight - HEIGHT);
      pet.style.transform = `translate3d(${x}px, ${y}px, 0) rotate(${tilt}deg)`;
    };

    const onDown = (event: PointerEvent) => {
      if (event.button !== 0) return;
      event.preventDefault();
      // Nothing underneath should treat this as a tap of its own.
      event.stopPropagation();
      pet.setPointerCapture(event.pointerId);
      grab = { x: event.clientX - at.x, y: event.clientY - at.y };
      pressed = { x: event.clientX, y: event.clientY };
      pet.style.setProperty("--face", "1");
      setMode("drag");
      setAct("sit");
    };
    const onMove = (event: PointerEvent) => {
      if (mode !== "drag") return;
      const x = event.clientX - grab.x;
      tilt = clamp((x - at.x) * 2.5, -32, 32);
      at.x = x;
      at.y = event.clientY - grab.y;
    };
    const onUp = (event: PointerEvent) => {
      if (mode !== "drag") return;
      // A tap rather than a drag just cheers it up.
      if (Math.hypot(event.clientX - pressed.x, event.clientY - pressed.y) < 5 && logoBox() && at.y < 70) {
        setMode("home");
        setAct("happy");
        return;
      }
      tilt = 0;
      goHome();
    };
    const swallow = (event: Event) => event.stopPropagation();

    sendHome.current = () => {
      placed = false;
      tilt = 0;
      setMode("home");
      setAct("sit");
    };

    pet.addEventListener("pointerdown", onDown);
    pet.addEventListener("pointermove", onMove);
    pet.addEventListener("pointerup", onUp);
    pet.addEventListener("pointercancel", onUp);
    pet.addEventListener("click", swallow);
    sendHome.current();
    frame = window.requestAnimationFrame(tick);

    return () => {
      window.cancelAnimationFrame(frame);
      paint(0);
      tip(0);
      pet.removeEventListener("pointerdown", onDown);
      pet.removeEventListener("pointermove", onMove);
      pet.removeEventListener("pointerup", onUp);
      pet.removeEventListener("pointercancel", onUp);
      pet.removeEventListener("click", swallow);
      document.querySelectorAll(`.${styles.puff}`).forEach((node) => node.remove());
    };
  }, []);

  return (
    <div ref={petRef} className={styles.pet} style={{ visibility: "hidden" }} data-pet aria-hidden title="Drag me">
      <svg viewBox="0 0 20 22">
        {/* Wings and boosters sit behind the body */}
        <g className={styles.wings} shapeRendering="geometricPrecision">
          <g className={styles.wing}>{wing}</g>
          <g transform="matrix(-1 0 0 1 20 0)">
            <g className={styles.wing}>{wing}</g>
          </g>
        </g>
        <g className={styles.booster}>
          {[-1, 17].map((x) => (
            <g key={x}>
              <rect x={x} y="9" width="4" height="9" fill="#64748b" />
              <rect x={x + 1} y="10" width="1" height="6" fill="#cbd5e1" />
              <g className={styles.flame}>
                <rect x={x} y="18" width="4" height="2" fill="#fb923c" />
                <rect x={x + 1} y="20" width="2" height="3" fill="#fb923c" />
                <rect x={x + 1} y="18" width="2" height="2" fill="#fde047" />
              </g>
            </g>
          ))}
        </g>

        <g style={{ transform: "scaleX(var(--face, 1))", transformOrigin: "10px 11px" }}>
          <g className={styles.leg} fill={LIMB}>
            <rect x="6" y="17" width="2" height="4" />
            <rect x="5" y="20" width="1" height="1" />
          </g>
          <g className={styles.leg} fill={LIMB}>
            <rect x="12" y="17" width="2" height="4" />
            <rect x="14" y="20" width="1" height="1" />
          </g>
          <g className={styles.body}>
            <rect className={`${styles.arm} ${styles.armLeft}`} x="0" y="11" width="2" height="5" fill={LIMB} />
            <rect className={`${styles.arm} ${styles.armRight}`} x="18" y="11" width="2" height="5" fill={LIMB} />
            {LAYERS.map((layer) => (
              <path key={layer.fill} d={layer.d} fill={layer.fill} />
            ))}

            <g className={styles.face}>
              <g className={styles.eyes}>
                <rect x="7" y="10" width="2" height="3" fill={FACE} />
                <rect x="12" y="10" width="2" height="3" fill={FACE} />
                <rect x="7" y="10" width="1" height="1" fill="#fff" />
                <rect x="12" y="10" width="1" height="1" fill="#fff" />
              </g>
              <g className={styles.asleep} fill={FACE}>
                <rect x="6" y="12" width="3" height="1" />
                <rect x="12" y="12" width="3" height="1" />
              </g>
              <rect x="5" y="13" width="2" height="1" fill="#fb7185" opacity=".65" />
              <rect x="14" y="13" width="2" height="1" fill="#fb7185" opacity=".65" />
              <g className={styles.smile} fill={FACE}>
                <rect x="9" y="14" width="1" height="1" />
                <rect x="10" y="15" width="1" height="1" />
                <rect x="11" y="14" width="1" height="1" />
              </g>
              <rect className={styles.surprised} x="9" y="14" width="3" height="3" fill={FACE} />
            </g>
          </g>
        </g>

        <g className={styles.brush}>
          <rect x="17" y="6" width="2" height="8" fill="#a16207" />
          <rect x="16" y="4" width="4" height="2" fill="#cbd5e1" />
          <rect x="16" y="0" width="4" height="4" fill={BLUE} />
          <rect x="17" y="-1" width="2" height="1" fill={BLUE} />
        </g>

        <g className={styles.sponge}>
          <rect x="15" y="2" width="6" height="4" fill="#fff" stroke="#94a3b8" strokeWidth=".7" />
          <rect x="17" y="3" width="1" height="1" fill="#94a3b8" />
          <rect x="19" y="4" width="1" height="1" fill="#94a3b8" />
        </g>

        <g className={styles.snore}>
          {pixels(["zzz", ".z.", "zzz"], 17, 3, { z: "#818cf8" })}
          {pixels(["zz", "zz"], 20, 0, { z: "#818cf8" })}
        </g>
        <g className={styles.heart}>{pixels([".h.h.", "hhhhh", ".hhh.", "..h.."], 15, 1, { h: "#fb7185" })}</g>
      </svg>
    </div>
  );
}
