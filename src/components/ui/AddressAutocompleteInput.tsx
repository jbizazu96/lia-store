"use client";

/*
  Street-address field with optional Google suggestions. Choosing a
  suggestion fills the street, city, state, and ZIP fields through onSelect.
  When suggestions are unavailable it is an ordinary text input.
*/
import { useEffect, useId, useRef, useState } from "react";
import { MapPin } from "lucide-react";
import {
  addressPartsFor,
  addressSuggestionsAvailable,
  newSuggestionSession,
  suggestAddresses,
  type AddressParts,
  type AddressSuggestion,
} from "@/services/maps/addressSuggestions";

interface AddressAutocompleteInputProps {
  label: string;
  value: string;
  required?: boolean;
  onChange: (value: string) => void;
  onSelect: (parts: AddressParts) => void;
}

export function AddressAutocompleteInput({ label, value, required, onChange, onSelect }: AddressAutocompleteInputProps) {
  const listId = useId();
  const [suggestions, setSuggestions] = useState<AddressSuggestion[]>([]);
  const [open, setOpen] = useState(false);
  const [highlighted, setHighlighted] = useState(-1);
  const [typed, setTyped] = useState(false);
  const sessionRef = useRef<string | null>(null);

  useEffect(() => {
    if (!typed || !addressSuggestionsAvailable() || value.trim().length < 4) return;
    const controller = new AbortController();
    const timer = window.setTimeout(() => {
      sessionRef.current ??= newSuggestionSession();
      void suggestAddresses(value, sessionRef.current, controller.signal).then((results) => {
        setSuggestions(results);
        setHighlighted(-1);
      });
    }, 300);
    return () => { window.clearTimeout(timer); controller.abort(); };
  }, [typed, value]);

  const choose = async (suggestion: AddressSuggestion) => {
    setOpen(false);
    setSuggestions([]);
    setTyped(false);
    sessionRef.current = null;
    const parts = await addressPartsFor(suggestion);
    if (parts) onSelect(parts);
    else onChange(suggestion.mainText);
  };

  /* Short or untouched input hides stale suggestions without clearing state. */
  const showList = open && typed && value.trim().length >= 4 && suggestions.length > 0;

  return (
    <div className="relative">
      <label className="block text-sm font-medium text-gray-700">
        {label}{required && " *"}
        <input
          value={value}
          autoComplete="street-address"
          role="combobox"
          aria-expanded={showList}
          aria-controls={listId}
          aria-autocomplete="list"
          onChange={(event) => { onChange(event.target.value); setTyped(true); setOpen(true); }}
          onFocus={() => setOpen(true)}
          onBlur={() => window.setTimeout(() => setOpen(false), 150)}
          onKeyDown={(event) => {
            if (!showList) return;
            if (event.key === "ArrowDown") { event.preventDefault(); setHighlighted((index) => Math.min(index + 1, suggestions.length - 1)); }
            if (event.key === "ArrowUp") { event.preventDefault(); setHighlighted((index) => Math.max(index - 1, 0)); }
            if (event.key === "Enter" && highlighted >= 0) { event.preventDefault(); void choose(suggestions[highlighted]); }
            if (event.key === "Escape") setOpen(false);
          }}
          className="mt-1 w-full rounded-xl border border-gray-200 bg-gray-50 px-3 py-2.5 outline-none focus:border-orange-500 focus:ring-2 focus:ring-orange-100"
        />
      </label>
      {showList && (
        <ul id={listId} role="listbox" className="absolute z-30 mt-1 w-full overflow-hidden rounded-xl border border-gray-200 bg-white shadow-lg">
          {suggestions.map((suggestion, index) => (
            <li key={suggestion.placeId} role="option" aria-selected={index === highlighted}>
              <button
                type="button"
                onMouseDown={(event) => event.preventDefault()}
                onClick={() => void choose(suggestion)}
                className={`flex w-full items-start gap-2 px-3 py-2.5 text-left text-sm hover:bg-orange-50 ${index === highlighted ? "bg-orange-50" : ""}`}
              >
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-orange-500" />
                <span><span className="block font-medium text-gray-900">{suggestion.mainText}</span><span className="block text-xs text-gray-500">{suggestion.secondaryText}</span></span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
