import { Mic, Search, X } from "lucide-react";
import type { KeyboardEventHandler } from "react";
import { Button } from "@/components/ui/button";
import { useVoiceInput } from "@/hooks/useVoiceInput";

export function SearchBar({
  value,
  onChange,
  placeholder = "Tìm hãng xe, đời xe, năm SX, phụ kiện...",
  onFocus, onKeyDown, expanded, controls, activeDescendant,
}: {
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  onFocus?: () => void;
  onKeyDown?: KeyboardEventHandler<HTMLInputElement>;
  expanded?: boolean;
  controls?: string;
  activeDescendant?: string | undefined;
}) {
  // Nói tên xe thay vì gõ — chỉ hiện khi trình duyệt hỗ trợ (Chrome/Safari/Android).
  const voice = useVoiceInput(onChange);
  return (
    <div className="relative">
      <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
      <input
        type="search"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        aria-label="Tìm kiếm"
        onFocus={onFocus}
        onKeyDown={onKeyDown}
        role={controls ? "combobox" : undefined}
        aria-autocomplete={controls ? "list" : undefined}
        aria-expanded={controls ? expanded : undefined}
        aria-controls={controls && expanded ? controls : undefined}
        aria-activedescendant={activeDescendant}
        className="h-11 w-full rounded-md border border-border bg-card pr-11 pl-9 text-sm outline-none placeholder:text-muted-foreground lux-search"
      />
      {value ? (
        <Button variant="ghost" size="icon"
          type="button"
          aria-label="Xoá tìm kiếm"
          onClick={() => onChange("")}
          className="absolute top-1/2 right-1 flex size-9 -translate-y-1/2 items-center justify-center rounded-md text-muted-foreground active:bg-secondary"
        >
          <X className="size-4" />
        </Button>
      ) : voice.supported ? (
        <Button
          variant="ghost"
          size="icon"
          type="button"
          aria-label={voice.listening ? "Dừng nghe" : "Tìm bằng giọng nói"}
          aria-pressed={voice.listening}
          onClick={voice.listening ? voice.stop : voice.start}
          className={`absolute top-1/2 right-1 flex size-9 -translate-y-1/2 items-center justify-center rounded-md ${voice.listening ? "text-gold" : "text-muted-foreground"}`}
        >
          <Mic className={`size-4 ${voice.listening ? "animate-pulse" : ""}`} />
        </Button>
      ) : null}
    </div>
  );
}
