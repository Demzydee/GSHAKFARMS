import { Minus, Plus } from 'lucide-react';
export function Stepper({ value, onChange, min = 0, small, disabled }: { value: number; onChange: (n: number) => void; min?: number; small?: boolean; disabled?: boolean }) {
  return (
    <div className={`stepper ${small ? 'sm' : ''}`}>
      <button type="button" aria-label="Decrease" onClick={() => onChange(value - 1)} disabled={disabled || value <= min}>
        <Minus size={18} />
      </button>
      <span>{value}</span>
      <button type="button" aria-label="Increase" onClick={() => onChange(value + 1)} disabled={disabled}>
        <Plus size={18} />
      </button>
    </div>
  );
}
