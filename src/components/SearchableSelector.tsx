"use client";

import { useEffect, useRef, useState } from "react";
import { ChevronDown, Loader2, Plus, Search } from "lucide-react";
import type { FieldError } from "react-hook-form";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export interface SearchableOption {
  id: string;
  name: string;
  model?: string;
  brand?: string;
}

interface SearchableSelectorProps {
  label: string;
  value?: string;
  selectedLabel?: string;
  placeholder?: string;
  initialOptions: SearchableOption[];
  onSelect: (id: string) => void;
  onSearch: (term: string) => Promise<SearchableOption[]>;
  onResolveValue?: (id: string) => Promise<SearchableOption | null>;
  error?: FieldError;
  onAdd?: () => void;
  addLabel?: string;
  disabled?: boolean;
}

export default function SearchableSelector({
  label,
  value,
  selectedLabel,
  placeholder = "Selecciona",
  initialOptions,
  onSelect,
  onSearch,
  onResolveValue,
  error,
  onAdd,
  addLabel = "Agregar",
  disabled,
}: SearchableSelectorProps) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [options, setOptions] = useState<SearchableOption[]>(initialOptions);
  const [loading, setLoading] = useState(false);
  const [selectedOption, setSelectedOption] = useState<SearchableOption | null>(
    null,
  );

  const containerRef = useRef<HTMLDivElement>(null);
  const onSearchRef = useRef(onSearch);
  const resolvingRef = useRef<string | null>(null);

  useEffect(() => {
    onSearchRef.current = onSearch;
  }, [onSearch]);

  useEffect(() => {
    if (!value || !onResolveValue) return;
    if (selectedOption?.id === value) return;
    if (initialOptions.some((option) => option.id === value)) return;
    if (resolvingRef.current === value) return;

    let active = true;
    resolvingRef.current = value;

    void onResolveValue(value)
      .then((option: SearchableOption | null) => {
        if (active && option) setSelectedOption(option);
      })
      .finally(() => {
        if (active) resolvingRef.current = null;
      });

    return () => {
      active = false;
      if (resolvingRef.current === value) resolvingRef.current = null;
    };
  }, [value, initialOptions, onResolveValue, selectedOption]);

  const selectedName = value
    ? selectedOption?.id === value
      ? selectedOption.name
      : (initialOptions.find((option) => option.id === value)?.name ??
        selectedLabel ??
        "")
    : "";

  useEffect(() => {
    if (!open) return;

    const handleOutside = (event: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setOpen(false);
      }
    };

    document.addEventListener("mousedown", handleOutside);
    return () => document.removeEventListener("mousedown", handleOutside);
  }, [open]);

  useEffect(() => {
    if (!open) return;

    const term = query.trim();
    if (!term) return;

    let active = true;
    const timer = setTimeout(async () => {
      setLoading(true);
      try {
        const results = await onSearchRef.current(term);
        if (active) setOptions(results);
      } catch {
        if (active) setOptions([]);
      } finally {
        if (active) setLoading(false);
      }
    }, 300);

    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [open, query]);

  const handleToggle = () => {
    if (disabled) return;

    const nextOpen = !open;
    setOpen(nextOpen);

    if (nextOpen) {
      setQuery("");
      setOptions(initialOptions);
    }
  };

  const handleQueryChange = (nextQuery: string) => {
    setQuery(nextQuery);

    if (!nextQuery.trim()) {
      setOptions(initialOptions);
      setLoading(false);
    }
  };

  const handleSelect = (option: SearchableOption) => {
    setSelectedOption(option);
    setQuery("");
    setOpen(false);
    onSelect(option.id);
  };

  return (
    <div className="flex flex-col gap-1" ref={containerRef}>
      <div className="flex items-center justify-between">
        <label className="text-sm">{label}</label>

        {onAdd && (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="h-7 px-2 text-xs"
            onClick={onAdd}
          >
            <Plus className="mr-1 h-3.5 w-3.5" />
            {addLabel}
          </Button>
        )}
      </div>

      <div className="relative">
        <button
          type="button"
          className="flex h-8 w-full items-center justify-between rounded-md border border-input bg-background px-3 text-left text-sm disabled:cursor-not-allowed disabled:opacity-50"
          onClick={handleToggle}
          disabled={disabled}
        >
          <span
            className={
              selectedName ? "truncate" : "truncate text-muted-foreground"
            }
          >
            {selectedName || placeholder}
          </span>
          <ChevronDown className="h-4 w-4 shrink-0 opacity-50" />
        </button>

        {open && (
          <div className="absolute left-0 right-0 top-full z-50 mt-1 overflow-hidden rounded-lg border bg-popover shadow-lg">
            <div className="relative border-b p-2">
              <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                autoFocus
                value={query}
                onChange={(event) => handleQueryChange(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === "Escape") {
                    setOpen(false);
                  }
                }}
                placeholder="Buscar..."
                className="h-8 pl-8"
              />
            </div>

            <div className="max-h-60 overflow-y-auto p-1">
              {loading ? (
                <div className="flex items-center px-3 py-3 text-sm text-muted-foreground">
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Buscando...
                </div>
              ) : options.length > 0 ? (
                options.map((option) => (
                  <button
                    key={option.id}
                    type="button"
                    className="w-full rounded-md px-3 py-2 text-left text-sm hover:bg-accent hover:text-accent-foreground"
                    onClick={() => handleSelect(option)}
                  >
                    {option.name} · {option.brand} · {option.model}
                  </button>
                ))
              ) : (
                <div className="px-3 py-3 text-sm text-muted-foreground">
                  No se encontraron resultados
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {error && (
        <span className="-my-2 px-2 py-1 text-[13px] text-red-500">
          {error.message}
        </span>
      )}
    </div>
  );
}
