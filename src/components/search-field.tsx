
import * as React from "react";
import type { LucideIcon } from "lucide-react";
import { X } from "lucide-react";

import { cn } from "@/lib/utils";
import { Input } from "./ui/input";

interface SearchFieldProps
  extends Omit<React.ComponentProps<"input">, "size"> {
  icon?: LucideIcon;
  trailing?: React.ReactNode;
  containerClassName?: string;
}

export const SearchField = React.forwardRef<HTMLInputElement, SearchFieldProps>(
  function SearchField(
    {
      icon: Icon,
      trailing,
      className,
      containerClassName,
      value,
      defaultValue,
      onChange,
      ...props
    },
    forwardedRef
  ) {
    const internalRef = React.useRef<HTMLInputElement>(null);

    const currentValue = String(value ?? defaultValue ?? "");

    const setRefs = (node: HTMLInputElement | null) => {
      internalRef.current = node;

      if (typeof forwardedRef === "function") {
        forwardedRef(node);
      } else if (forwardedRef) {
        forwardedRef.current = node;
      }
    };

    const handleClear = () => {
      const input = internalRef.current;
      if (!input) return;

      const setter = Object.getOwnPropertyDescriptor(
        HTMLInputElement.prototype,
        "value"
      )?.set;

      setter?.call(input, "");

      input.dispatchEvent(new Event("input", { bubbles: true }));
      input.focus();
    };

    return (
      <div className={cn("relative", containerClassName)}>
        {Icon && (
          <Icon
            className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
            aria-hidden="true"
          />
        )}

        <Input
          ref={setRefs}
          value={value}
          defaultValue={defaultValue}
          onChange={onChange}
          className={cn(
            "h-10 w-full rounded-lg  pl-9 pr-10 text-sm text-foreground   ",
            className
          )}
          {...props}
        />

        {currentValue.length > 0 ? (
          <button
            type="button"
            onMouseDown={(e) => e.preventDefault()}
            onClick={handleClear}
            disabled={props.disabled}
            aria-label="Limpiar búsqueda"
            className="absolute right-2 top-1/2 flex size-7 -translate-y-1/2 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-foreground disabled:pointer-events-none disabled:opacity-50"
          >
            <X className="size-4" />
          </button>
        ) : (
          trailing && (
            <div className="absolute right-2.5 top-1/2 -translate-y-1/2">
              {trailing}
            </div>
          )
        )}
      </div>
    );
  }
);
