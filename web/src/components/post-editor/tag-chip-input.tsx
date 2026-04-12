'use client';

import { X } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

const DEFAULT_MAX_TAGS = 12;

export function normalizeTag(rawValue: string) {
  return rawValue
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 30);
}

type TagChipInputProps = {
  value: string[];
  onChange: (nextValue: string[]) => void;
  suggestions?: string[];
  disabled?: boolean;
  placeholder?: string;
  maxTags?: number;
};

export function TagChipInput({
  value,
  onChange,
  suggestions = [],
  disabled = false,
  placeholder = 'Tambahkan tag lalu tekan Enter',
  maxTags = DEFAULT_MAX_TAGS,
}: TagChipInputProps) {
  const [draft, setDraft] = useState('');
  const [isFocused, setIsFocused] = useState(false);

  const normalizedSuggestions = useMemo(
    () =>
      [...new Set(suggestions.map((tag) => normalizeTag(tag)).filter(Boolean))]
        .filter((tag) => !value.includes(tag))
        .slice(0, 50),
    [suggestions, value],
  );

  const filteredSuggestions = useMemo(() => {
    const query = normalizeTag(draft);
    if (!query) {
      return normalizedSuggestions.slice(0, 8);
    }

    return normalizedSuggestions.filter((tag) => tag.includes(query)).slice(0, 8);
  }, [draft, normalizedSuggestions]);

  const addTag = (rawTag: string) => {
    const normalized = normalizeTag(rawTag);
    if (!normalized || value.includes(normalized) || value.length >= maxTags) {
      setDraft('');
      return;
    }

    onChange([...value, normalized]);
    setDraft('');
  };

  const removeTag = (tagToRemove: string) => {
    onChange(value.filter((tag) => tag !== tagToRemove));
  };

  const handleKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (disabled) {
      return;
    }

    if (event.key === 'Enter' || event.key === ',' || event.key === 'Tab') {
      if (!draft.trim()) {
        return;
      }

      event.preventDefault();
      addTag(draft);
      return;
    }

    if (event.key === 'Backspace' && !draft && value.length > 0) {
      event.preventDefault();
      removeTag(value[value.length - 1]);
    }
  };

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center gap-2 rounded-xl border border-slate-200 bg-white p-2 dark:border-white/10 dark:bg-neutral-950">
        {value.map((tag) => (
          <Badge
            key={tag}
            variant="secondary"
            className="inline-flex items-center gap-1 rounded-full px-2 py-1 text-xs font-semibold"
          >
            <span>#{tag}</span>
            {!disabled ? (
              <button
                type="button"
                onClick={() => removeTag(tag)}
                className="rounded-full p-0.5 text-[#0644C0] transition-colors hover:bg-[#0644C0]/10"
                aria-label={`Hapus tag ${tag}`}
              >
                <X className="size-3" />
              </button>
            ) : null}
          </Badge>
        ))}

        <Input
          value={draft}
          disabled={disabled || value.length >= maxTags}
          onChange={(event) => setDraft(event.target.value)}
          onKeyDown={handleKeyDown}
          onFocus={() => setIsFocused(true)}
          onBlur={() => {
            setTimeout(() => setIsFocused(false), 120);
          }}
          placeholder={value.length >= maxTags ? `Maksimal ${maxTags} tag` : placeholder}
          className="h-8 min-w-[210px] flex-1 border-none px-1 shadow-none focus-visible:border-transparent focus-visible:ring-0"
        />
      </div>

      {isFocused && filteredSuggestions.length > 0 ? (
        <div className="flex flex-wrap gap-2 rounded-xl border border-slate-200 bg-slate-50 p-2 dark:border-white/10 dark:bg-neutral-900/70">
          {filteredSuggestions.map((suggestion) => (
            <Button
              key={suggestion}
              type="button"
              variant="outline"
              size="sm"
              onClick={() => addTag(suggestion)}
              disabled={disabled}
              className="rounded-full bg-white dark:border-white/10 dark:bg-neutral-900 dark:text-neutral-200"
            >
              #{suggestion}
            </Button>
          ))}
        </div>
      ) : null}

      <p className="text-xs text-slate-500 dark:text-neutral-400">Pilih dari saran tag atau buat tag baru. Maksimal {maxTags} tag.</p>
    </div>
  );
}
