"use client";

import React, { useEffect, useRef, useState } from "react";
import { Check, ChevronDown } from "lucide-react";

export interface DropdownOption<T extends string | number> {
  value: T;
  label: string;
  sublabel?: string;
}

interface CustomDropdownProps<T extends string | number> {
  value: T;
  options: Array<DropdownOption<T>>;
  onChange: (value: T) => void;
  prefix?: string;
  icon?: React.ReactNode;
  align?: "left" | "right";
  size?: "sm" | "md";
  fullWidth?: boolean;
  ariaLabel?: string;
  className?: string;
}

export function CustomDropdown<T extends string | number>({
  value,
  options,
  onChange,
  prefix,
  icon,
  align = "left",
  size = "md",
  fullWidth = false,
  ariaLabel,
  className = "",
}: CustomDropdownProps<T>) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!open) return;

    const handlePointerDown = (e: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };

    document.addEventListener("mousedown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [open]);

  const activeOption = options.find((opt) => opt.value === value) ?? options[0];
  const padClass = size === "sm" ? "px-3 py-1.5 text-[11px]" : "px-3.5 py-2 text-xs";

  return (
    <div
      ref={rootRef}
      className={`relative ${fullWidth ? "w-full" : "inline-block"} ${className}`}
    >
      <button
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={ariaLabel ?? prefix}
        onClick={() => setOpen((prev) => !prev)}
        className={`group inline-flex items-center justify-between gap-2 rounded-full border bg-white font-semibold text-ink transition-all duration-200 active:scale-[0.98] ${
          fullWidth ? "w-full" : ""
        } ${padClass} ${
          open
            ? "border-coral ring-2 ring-coral/20 shadow-sm"
            : "border-hairline shadow-[0_1px_6px_rgba(15,23,42,0.04)] hover:-translate-y-0.5 hover:border-ink/30 hover:shadow-md"
        }`}
      >
        <span className="flex min-w-0 items-center gap-1.5">
          {icon && <span className="shrink-0 text-coral">{icon}</span>}
          {prefix && (
            <span className="shrink-0 font-normal text-muted">{prefix}:</span>
          )}
          <span className="truncate font-bold text-ink">
            {activeOption?.label ?? String(value)}
          </span>
        </span>

        <ChevronDown
          className={`h-3.5 w-3.5 shrink-0 text-muted transition-transform duration-200 group-hover:text-ink ${
            open ? "rotate-180 text-coral" : ""
          }`}
        />
      </button>

      {open && (
        <div
          role="listbox"
          className={`animate-dropdown-in absolute top-full z-50 mt-2 max-h-64 min-w-[205px] overflow-y-auto rounded-[20px] border border-hairline bg-white/95 p-1.5 shadow-[0_16px_40px_rgba(15,23,42,0.14)] backdrop-blur-md ${
            fullWidth ? "w-full" : ""
          } ${align === "right" ? "right-0" : "left-0"}`}
        >
          {options.map((opt) => {
            const isSelected = opt.value === value;
            return (
              <button
                key={String(opt.value)}
                type="button"
                role="option"
                aria-selected={isSelected}
                onClick={() => {
                  onChange(opt.value);
                  setOpen(false);
                }}
                className={`flex w-full items-center justify-between gap-2.5 rounded-xl px-3 py-2 text-left text-xs transition-all duration-150 ${
                  isSelected
                    ? "bg-coral-soft font-bold text-coral"
                    : "font-medium text-ink hover:translate-x-0.5 hover:bg-well hover:text-coral"
                }`}
              >
                <div className="min-w-0">
                  <div className="truncate">{opt.label}</div>
                  {opt.sublabel && (
                    <div className="truncate text-[10px] font-normal text-muted">
                      {opt.sublabel}
                    </div>
                  )}
                </div>

                {isSelected && (
                  <Check className="h-3.5 w-3.5 shrink-0 text-coral" />
                )}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
