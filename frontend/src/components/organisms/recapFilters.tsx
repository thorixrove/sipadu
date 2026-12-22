import Select from '@/components/atoms/select';
import SearchBar from '@/components/molecules/searchBar';
import SegmentedControl from '@/components/molecules/segmentedControl';
import { MONTH_NAMES, QUARTER_OPTIONS } from '@/lib/months';
import type { RecapScope } from '@/types/report';
import type { Category } from '@/types/category';

export interface RecapFilterValues {
    scope: RecapScope;
    year: number;
    month: number;
    quarter: number;
    // Kosong = semua kategori.
    categoryId: string;
    searchInput: string;
}

interface RecapFiltersProps {
    values: RecapFilterValues;
    currentYear: number;
    categories: Category[];
    onChange: (changes: Partial<RecapFilterValues>) => void;
}

const SCOPE_OPTIONS: { value: RecapScope; label: string }[] = [
    { value: 'monthly', label: 'Bulanan' },
    { value: 'quarterly', label: 'Triwulan' },
    { value: 'yearly', label: 'Tahunan' },
];

export default function RecapFilters({
    values,
    currentYear,
    categories,
    onChange,
}: RecapFiltersProps) {
    const years = Array.from({ length: 5 }, (_, i) => currentYear - 3 + i);

    return (
        <div className="flex flex-wrap items-center gap-3">
            <SegmentedControl
                label="Jenis rekap"
                options={SCOPE_OPTIONS}
                value={values.scope}
                onChange={(scope) => onChange({ scope })}
            />

            {values.scope === 'monthly' && (
                <Select
                    aria-label="Bulan"
                    className="w-auto"
                    value={values.month}
                    onChange={(event) => onChange({ month: Number(event.target.value) })}
                >
                    {MONTH_NAMES.map((name, index) => (
                        <option key={name} value={index + 1}>
                            {name}
                        </option>
                    ))}
                </Select>
            )}

            {values.scope === 'quarterly' && (
                <Select
                    aria-label="Triwulan"
                    className="w-auto"
                    value={values.quarter}
                    onChange={(event) => onChange({ quarter: Number(event.target.value) })}
                >
                    {QUARTER_OPTIONS.map((option) => (
                        <option key={option.value} value={option.value}>
                            {option.label}
                        </option>
                    ))}
                </Select>
            )}

            <Select
                aria-label="Tahun"
                className="w-auto"
                value={values.year}
                onChange={(event) => onChange({ year: Number(event.target.value) })}
            >
                {years.map((year) => (
                    <option key={year} value={year}>
                        {year}
                    </option>
                ))}
            </Select>

            <Select
                aria-label="Filter kategori"
                className="w-auto"
                value={values.categoryId}
                onChange={(event) => onChange({ categoryId: event.target.value })}
            >
                <option value="">Semua kategori</option>
                {categories.map((category) => (
                    <option key={category.id} value={category.id}>
                        {category.name}
                    </option>
                ))}
            </Select>

            <div className="sm:ml-auto">
                <SearchBar
                    value={values.searchInput}
                    onChange={(searchInput) => onChange({ searchInput })}
                    placeholder="Cari nama petugas"
                />
            </div>
        </div>
    );
}