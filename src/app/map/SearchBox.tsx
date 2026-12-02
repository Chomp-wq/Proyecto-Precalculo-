import { Search } from 'lucide-react';
import s from './map.module.css';

/** Buscador de temas. `data-allow-select` permite el teclado y la selección de texto en este campo. */
export function SearchBox({ value, onChange, label, placeholder }: { value: string; onChange: (v: string) => void; label: string; placeholder: string }) {
  return (
    <div className={s.search} data-allow-select="">
      <span className={s.searchIcon}>
        <Search size={20} aria-hidden={true} />
      </span>
      <input
        type="search"
        className={s.input}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        aria-label={label}
        placeholder={placeholder}
        autoComplete="off"
        autoCapitalize="off"
        spellCheck={false}
        enterKeyHint="search"
      />
    </div>
  );
}
