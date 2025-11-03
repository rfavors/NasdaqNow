import { useState, useEffect, useRef } from "react";
import { Search } from "lucide-react";
import { Input } from "@/components/ui/input";
import { useQuery } from "@tanstack/react-query";
import { useDebounce } from "@/hooks/useDebounce";

type SymbolSearchProps = {
  onSelectSymbol?: (symbol: string) => void;
  placeholder?: string;
  autoFocus?: boolean;
};

export function SymbolSearch({ onSelectSymbol, placeholder = "Search symbols...", autoFocus = false }: SymbolSearchProps) {
  const [query, setQuery] = useState("");
  const [isOpen, setIsOpen] = useState(false);
  const debouncedQuery = useDebounce(query, 300);
  const containerRef = useRef<HTMLDivElement>(null);

  const { data: results = [] } = useQuery({
    queryKey: ["/api/market/search", debouncedQuery],
    enabled: debouncedQuery.length >= 1,
  });

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleSelect = (symbol: string) => {
    setQuery("");
    setIsOpen(false);
    if (onSelectSymbol) {
      onSelectSymbol(symbol);
    } else {
      window.location.href = `/symbol/${symbol}`;
    }
  };

  return (
    <div className="relative" ref={containerRef}>
      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        <Input
          type="search"
          placeholder={placeholder}
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setIsOpen(true);
          }}
          onFocus={() => setIsOpen(true)}
          autoFocus={autoFocus}
          className="pl-10 h-12"
          data-testid="input-symbol-search"
        />
      </div>

      {isOpen && results.length > 0 && (
        <div className="absolute top-full mt-2 w-full bg-popover border border-popover-border rounded-md shadow-lg z-50 max-h-96 overflow-y-auto">
          {results.map((result: any) => (
            <button
              key={result.symbol}
              onClick={() => handleSelect(result.symbol)}
              className="w-full px-4 py-3 text-left hover-elevate active-elevate-2 border-b border-popover-border last:border-0"
              data-testid={`option-symbol-${result.symbol}`}
            >
              <div className="flex items-center justify-between">
                <div>
                  <div className="font-bold font-mono text-lg">{result.symbol}</div>
                  <div className="text-sm text-muted-foreground line-clamp-1">
                    {result.name}
                  </div>
                </div>
                {result.type && (
                  <div className="text-xs text-muted-foreground uppercase">
                    {result.type}
                  </div>
                )}
              </div>
            </button>
          ))}
        </div>
      )}

      {isOpen && debouncedQuery && results.length === 0 && (
        <div className="absolute top-full mt-2 w-full bg-popover border border-popover-border rounded-md shadow-lg z-50 p-4">
          <p className="text-sm text-muted-foreground text-center">
            No symbols found for "{debouncedQuery}"
          </p>
        </div>
      )}
    </div>
  );
}
