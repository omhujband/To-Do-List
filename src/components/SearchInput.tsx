import React from 'react';
import { Search, X } from 'lucide-react';

interface SearchInputProps {
    value: string;
    onChange: (value: string) => void;
    placeholder: string;
    className?: string;
    inputClassName?: string;
    iconClassName?: string;
}

export const SearchInput: React.FC<SearchInputProps> = ({
    value,
    onChange,
    placeholder,
    className = 'relative',
    inputClassName = 'w-full bg-surface border border-border-main rounded-lg pl-10 pr-9 py-2 text-sm focus:outline-none focus:border-primary text-text-main placeholder-text-muted transition-colors',
    iconClassName = 'w-4 h-4',
}) => {
    return (
        <div className={className}>
            <Search className={`absolute left-3 top-1/2 -translate-y-1/2 text-text-muted ${iconClassName}`} />
            <input
                type="text"
                placeholder={placeholder}
                value={value}
                onChange={(e) => onChange(e.target.value)}
                className={inputClassName}
            />
            {value && (
                <button
                    type="button"
                    onClick={() => onChange('')}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-text-muted hover:text-text-main p-0.5 rounded"
                    title="Clear search"
                >
                    <X className="w-4 h-4" />
                </button>
            )}
        </div>
    );
};
