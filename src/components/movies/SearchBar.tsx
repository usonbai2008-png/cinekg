import { useEffect, useState } from 'react';
import { Search, X } from 'lucide-react';
import { useDebounce } from '../../hooks/useDebounce';

interface Props {
  value: string;
  onChange: (v: string) => void;
  placeholder: string;
}

// Поиск по названию с debounce — запрос уходит через 400 мс после ввода
export function SearchBar({ value, onChange, placeholder }: Props) {
  const [text, setText] = useState(value);
  const debounced = useDebounce(text);

  useEffect(() => setText(value), [value]);
  useEffect(() => {
    if (debounced !== value) onChange(debounced);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [debounced]);

  return (
    <div className="search">
      <Search size={18} className="search__icon" />
      <input value={text} onChange={(e) => setText(e.target.value)} placeholder={placeholder} aria-label={placeholder} />
      {text && (
        <button className="search__clear" onClick={() => setText('')} aria-label="clear">
          <X size={16} />
        </button>
      )}
    </div>
  );
}
