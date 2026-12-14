import {FaArrowDownShortWide} from "react-icons/fa6";

interface FilterSelectProps {
    label: string,
    option: {value: string
                label: string}[],
    currentValue: string
    onChange: (value: string) => void
    disabled?: boolean
}

export default function FilterSelect({label, option, currentValue, onChange, disabled}: FilterSelectProps) {

    return (
        <div className="relative">
            <select aria-label={label} disabled={disabled} onChange={(event) => onChange(event.target.value)} value={currentValue} className="border-2 bg-panel border-input-border px-3 py-2 rounded-lg text-muted appearance-none pr-8" >
                {option.map((option) => (
                    <option key={option.value} value={option.value}>{option.label}</option>
                ))}
            </select>
            <FaArrowDownShortWide className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-muted" />
        </div>
    )

}