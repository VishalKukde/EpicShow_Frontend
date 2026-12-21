"use client";

import { useEffect, useId, useRef, useState, type KeyboardEvent, type RefObject } from "react";
import Image from "next/image";
import { createPortal } from "react-dom";
import { CalendarDays, Check, MapPin, Search, SlidersHorizontal, X } from "lucide-react";
import { apiFetch } from "@/lib/api";
import { toLocalDateString } from "@/lib/localDate";
import styles from "./catalogSearch.module.css";

type Category = "movies" | "events" | "sports" | "gaming";

type SearchItem = {
  id: string;
  title: string;
  subtitle: string;
  imageUrl: string;
  startsAt?: string | null;
  completed?: boolean;
};

type SearchGroup = {
  category: Category;
  label: string;
  /** Filters the category has no data for, so they were not applied. */
  unfiltered: string[];
  items: SearchItem[];
};

type CatalogSearchProps = {
  onSelect: (href: string) => void;
  inputRef?: RefObject<HTMLInputElement | null>;
  className?: string;
};

const MIN_QUERY_LENGTH = 2;
const DEBOUNCE_MS = 300;

const buildHref = (category: Category, id: string) => `/${category}/${id}`;

const formatDay = (value: string) => {
  // A bare YYYY-MM-DD would otherwise be read as UTC midnight.
  const parsed = new Date(value.length === 10 ? `${value}T00:00:00` : value);
  if (Number.isNaN(parsed.getTime())) return value;
  return parsed.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
};

export default function CatalogSearch({ onSelect, inputRef, className = "" }: CatalogSearchProps) {
  const listId = useId();
  const listRef = useRef<HTMLDivElement>(null);
  const [query, setQuery] = useState("");
  const [selectedCities, setSelectedCities] = useState<string[]>([]);
  const [date, setDate] = useState("");
  // The popup edits a copy; nothing is searched until "Show results".
  const [filterOpen, setFilterOpen] = useState(false);
  const [draftCities, setDraftCities] = useState<string[]>([]);
  const [draftDate, setDraftDate] = useState("");
  const city = selectedCities.join(",");
  const filterCount = selectedCities.length + (date ? 1 : 0);
  const [cities, setCities] = useState<string[]>([]);
  const [response, setResponse] = useState<{ key: string; groups: SearchGroup[]; error: string } | null>(
    null
  );
  const [activeIndex, setActiveIndex] = useState(0);

  const text = query.trim();
  const params = new URLSearchParams();
  if (text.length >= MIN_QUERY_LENGTH) params.set("q", text);
  if (city) params.set("city", city);
  if (date) params.set("date", date);
  const requestKey = params.toString();

  const loading = Boolean(requestKey) && response?.key !== requestKey;
  // The previous results stay up while the next ones load.
  const groups = requestKey ? response?.groups ?? [] : [];
  const error = requestKey && !loading ? response?.error ?? "" : "";
  const items = groups.flatMap((group) =>
    group.items.map((item) => ({ ...item, category: group.category }))
  );
  const active = Math.min(activeIndex, Math.max(items.length - 1, 0));
  const optionId = (index: number) => `${listId}-option-${index}`;

  useEffect(() => {
    let current = true;
    apiFetch<{ cities: string[] }>("/search/cities", { publicRequest: true, notifyOnError: false })
      .then((data) => {
        if (current) setCities(data.cities ?? []);
      })
      .catch(() => {
        // Search still works without the city list.
      });
    return () => {
      current = false;
    };
  }, []);

  useEffect(() => {
    if (!requestKey) return;
    const controller = new AbortController();
    const timer = window.setTimeout(async () => {
      try {
        const data = await apiFetch<{ groups: SearchGroup[] }>(`/search?${requestKey}`, {
          publicRequest: true,
          notifyOnError: false,
          signal: controller.signal,
        });
        if (controller.signal.aborted) return;
        setResponse({ key: requestKey, groups: data.groups ?? [], error: "" });
        setActiveIndex(0);
      } catch (err) {
        if (controller.signal.aborted) return;
        setResponse({
          key: requestKey,
          groups: [],
          error: err instanceof Error ? err.message : "Search failed",
        });
      }
    }, DEBOUNCE_MS);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [requestKey]);

  const openFilters = () => {
    setDraftCities(selectedCities);
    setDraftDate(date);
    setFilterOpen(true);
  };

  useEffect(() => {
    if (!filterOpen) return;
    const onKey = (event: globalThis.KeyboardEvent) => {
      if (event.key !== "Escape") return;
      event.stopPropagation();
      setFilterOpen(false);
    };
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  }, [filterOpen]);

  useEffect(() => {
    listRef.current
      ?.querySelector('[aria-selected="true"]')
      ?.scrollIntoView({ block: "nearest" });
  }, [active, response]);

  const select = (index: number) => {
    const item = items[index];
    if (item) onSelect(buildHref(item.category, item.id));
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (!items.length) return;
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      const step = event.key === "ArrowDown" ? 1 : -1;
      setActiveIndex((active + step + items.length) % items.length);
    } else if (event.key === "Enter") {
      event.preventDefault();
      select(active);
    }
  };

  let message = "";
  if (!requestKey) message = "Type at least 2 characters, or use the filter.";
  else if (!loading && !error && items.length === 0) message = "Nothing matches your search.";

  // Position of each group's first option within the flat keyboard order.
  const offsets = groups.map((_, index) =>
    groups.slice(0, index).reduce((total, group) => total + group.items.length, 0)
  );

  return (
    <div className={`${styles.root} ${className}`}>
      <div className={styles.controls}>
        <div className={styles.field}>
          <Search size={16} aria-hidden="true" className={styles.muted} />
          <input
            ref={inputRef}
            type="text"
            role="combobox"
            aria-label="Search movies, events, sports and gaming"
            aria-expanded={items.length > 0}
            aria-controls={listId}
            aria-autocomplete="list"
            aria-activedescendant={items.length ? optionId(active) : undefined}
            autoComplete="off"
            maxLength={60}
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Search movies, events, sports, gaming"
            className={styles.input}
          />
        </div>

        <button type="button" onClick={openFilters} className={styles.filterButton} aria-haspopup="dialog" aria-label={filterCount ? `Filters, ${filterCount} applied` : "Filters"}>
          <SlidersHorizontal size={17} aria-hidden="true" />
          <span className={styles.filterText}>Filter</span>
          {filterCount > 0 && <span className={styles.badge}>{filterCount}</span>}
        </button>
      </div>

      {filterCount > 0 && (
        <div className={styles.chips}>
          {selectedCities.map((name) => (
            <button key={name} type="button" className={styles.chip} onClick={() => setSelectedCities((list) => list.filter((c) => c !== name))} aria-label={`Remove ${name}`}>
              {name}
              <X size={12} aria-hidden="true" />
            </button>
          ))}
          {date && (
            <button type="button" className={styles.chip} onClick={() => setDate("")} aria-label="Remove date">
              {formatDay(date)}
              <X size={12} aria-hidden="true" />
            </button>
          )}
        </div>
      )}

      {filterOpen &&
        createPortal(
          <div className={styles.overlay} onClick={(event) => { event.stopPropagation(); setFilterOpen(false); }}>
            <div role="dialog" aria-modal="true" aria-label="Filter results" className={styles.dialog} onClick={(event) => event.stopPropagation()}>
              <div className={styles.dialogHead}>
                <strong>Filters</strong>
                <button type="button" onClick={() => setFilterOpen(false)} aria-label="Close filters" className={styles.iconButton}>
                  <X size={17} />
                </button>
              </div>

              <div className={styles.dialogBody}>
                <p className={styles.label}>
                  <MapPin size={13} aria-hidden="true" /> City
                  <span>{draftCities.length ? `${draftCities.length} selected` : "All cities"}</span>
                </p>
                <div className={styles.cityGrid}>
                  {cities.map((name) => {
                    const on = draftCities.includes(name);
                    return (
                      <button
                        key={name}
                        type="button"
                        aria-pressed={on}
                        className={styles.city}
                        onClick={() => setDraftCities((list) => (on ? list.filter((c) => c !== name) : [...list, name]))}
                      >
                        {on && <Check size={13} aria-hidden="true" />}
                        {name}
                      </button>
                    );
                  })}
                  {!cities.length && <span className={styles.subtitle}>No cities to show yet.</span>}
                </div>

                <p className={styles.label}>
                  <CalendarDays size={13} aria-hidden="true" /> Date
                </p>
                <input type="date" aria-label="Date" min={toLocalDateString()} value={draftDate} onChange={(event) => setDraftDate(event.target.value)} className={styles.date} />
              </div>

              <div className={styles.dialogFoot}>
                <button type="button" className={styles.secondary} onClick={() => { setDraftCities([]); setDraftDate(""); }}>
                  Clear all
                </button>
                <button type="button" className={styles.primary} onClick={() => { setSelectedCities(draftCities); setDate(draftDate); setFilterOpen(false); }}>
                  Show results
                </button>
              </div>
            </div>
          </div>,
          document.body
        )}

      <div className={styles.results}>
        <p role="status" className={loading || message ? styles.message : styles.srOnly}>
          {loading ? "Searching..." : message || `${items.length} results`}
        </p>
        {error ? (
          <p role="alert" className={styles.error}>
            {error}
          </p>
        ) : null}

        <div ref={listRef} id={listId} role="listbox" aria-label="Search results">
          {groups.map((group, groupIndex) => (
            <div key={group.category} role="group" aria-label={group.label} className={styles.group}>
              <div className={styles.heading} aria-hidden="true">
                <span>{group.label}</span>
                {group.unfiltered.length ? (
                  <span className={styles.note}>
                    Not filtered by {group.unfiltered.join(" or ")}
                  </span>
                ) : null}
              </div>

              {group.items.map((item, itemIndex) => {
                const index = offsets[groupIndex] + itemIndex;
                return (
                  <button
                    key={item.id}
                    id={optionId(index)}
                    type="button"
                    role="option"
                    aria-selected={index === active}
                    tabIndex={-1}
                    onMouseMove={() => setActiveIndex(index)}
                    onClick={() => select(index)}
                    className={styles.option}
                  >
                    <span className={styles.thumb}>
                      {/* Admin-entered images can come from any host, so skip the optimiser. */}
                      <Image
                        src={item.imageUrl || "/dummy.webp"}
                        alt=""
                        fill
                        unoptimized
                        className="object-cover"
                        sizes="44px"
                      />
                    </span>
                    <span className={styles.text}>
                      <span className={styles.title}>{item.title}</span>
                      <span className={styles.subtitle}>{item.subtitle}</span>
                    </span>
                    {item.startsAt ? (
                      <span className={styles.when}>
                        <span>{formatDay(item.startsAt)}</span>
                        {item.completed ? <span>Completed</span> : null}
                      </span>
                    ) : null}
                  </button>
                );
              })}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
