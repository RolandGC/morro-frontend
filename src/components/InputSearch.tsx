
"use client"

import { useEffect, useRef, useState } from "react"
import { Input } from "@/components/ui/input"

interface SearchResult {
    id: string
    label: string
}

interface InputSearchProps {
    label?: string
    placeholder?: string
    value?: string
    results?: SearchResult[]
    loading?: boolean
    onChange?: (value: string) => void
    onSelect?: (item: SearchResult) => void
    onClear?: () => void
    onKeyDown?: (event: React.KeyboardEvent<HTMLInputElement>) => void;
}

export default function InputSearch({
    label,
    placeholder,
    value = "",
    results = [],
    loading = false,
    onChange,
    onSelect,
    onClear,
    onKeyDown,
}: InputSearchProps) {
    const [open, setOpen] = useState(false)
    const [search, setSearch] = useState(value)
    const [activeIndex, setActiveIndex] = useState(0)

    const listRef = useRef<HTMLDivElement>(null)

    useEffect(() => {
        setSearch(value)
    }, [value])

    // Reiniciar selección cuando cambian los resultados
    useEffect(() => {
        setActiveIndex(0)
    }, [results])

    // Desplazar automáticamente el producto seleccionado
    useEffect(() => {
        if (!open) return

        const activeElement = listRef.current?.children[
            activeIndex
        ] as HTMLElement | undefined

        activeElement?.scrollIntoView({
            block: "nearest",
            behavior: "smooth",
        })
    }, [activeIndex, open])

    const handleChange = (value: string) => {
        setSearch(value)
        onChange?.(value)

        setOpen(value.length > 0)
        setActiveIndex(0)

        if (value.length === 0) {
            onClear?.()
        }
    }

    const handleSelect = (item: SearchResult) => {
        setSearch(item.label)
        setOpen(false)
        setActiveIndex(0)

        onSelect?.(item)
    }

    const handleKeyboard = (
        event: React.KeyboardEvent<HTMLInputElement>
    ) => {

        // Permitir que el componente padre también reciba el evento
        onKeyDown?.(event)

        if (event.defaultPrevented) return

        if (event.key === "ArrowDown") {
            event.preventDefault()

            if (results.length === 0) return

            setOpen(true)

            setActiveIndex((prev) =>
                Math.min(prev + 1, results.length - 1)
            )
        }

        if (event.key === "ArrowUp") {
            event.preventDefault()

            if (results.length === 0) return

            setOpen(true)

            setActiveIndex((prev) =>
                Math.max(prev - 1, 0)
            )
        }

        if (event.key === "Enter") {
            if (open && results[activeIndex]) {
                event.preventDefault()
                handleSelect(results[activeIndex])
            }
        }

        if (event.key === "Escape") {
            setOpen(false)
        }
    }

    return (
        <div className="flex flex-col gap-1 relative">
            {label && (
                <label>
                    {label}
                </label>
            )}

            <Input
                type="text"
                value={search}
                onChange={(e) => handleChange(e.target.value)}
                placeholder={placeholder}
                className="h-8 bg-white"
                onKeyDown={handleKeyboard}
                onFocus={() => {
                    if (search.length > 0) {
                        setOpen(true)
                    }
                }}
                onBlur={() => {
                    // Se deja tiempo para permitir selección con mouse
                    setTimeout(() => setOpen(false), 150)
                }}
            />

            {open && (
                <div className="absolute left-0 right-0 top-full z-50 mt-1 overflow-hidden rounded-lg border bg-popover shadow-lg">

                    {loading ? (
                        <div className="px-3 py-3 text-sm text-muted-foreground">
                            Buscando ...
                        </div>
                    ) : results.length > 0 ? (

                        <div
                            ref={listRef}
                            className="max-h-60 overflow-y-auto p-1"
                        >
                            {results.map((item, index) => (
                                <button
                                    key={item.id}
                                    type="button"
                                    className={`w-full rounded-md px-3 py-2 text-left text-sm transition-colors ${activeIndex === index
                                            ? "bg-accent text-accent-foreground"
                                            : "hover:bg-accent hover:text-accent-foreground"
                                        }`}
                                    onMouseEnter={() => setActiveIndex(index)}
                                    onMouseDown={(e) => e.preventDefault()}
                                    onClick={() => handleSelect(item)}
                                >
                                    {item.label}
                                </button>
                            ))}
                        </div>

                    ) : (
                        <div className="px-3 py-3 text-sm text-muted-foreground">
                            No se encontraron resultados
                        </div>
                    )}
                </div>
            )}
        </div>
    )
}
