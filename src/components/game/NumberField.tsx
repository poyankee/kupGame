/** Türkçe sayı girişi: ondalık virgül, binlik nokta. "2.5" yazılırsa nazik uyarı. */
import { useState } from 'react';
import { parseTrNumber } from '../../core/units';
import { tr } from '../../data/tr';

export function NumberField({
  onSubmit, unit, disabled, label, autoFocus, submitLabel,
}: {
  onSubmit: (value: number) => void;
  unit?: string;
  disabled?: boolean;
  label: string;
  autoFocus?: boolean;
  submitLabel?: string;
}) {
  const [text, setText] = useState('');
  const [warn, setWarn] = useState<string | null>(null);
  const submit = () => {
    const r = parseTrNumber(text);
    if (r.ok) {
      setWarn(null);
      onSubmit(r.value);
    } else if (r.reason === 'dot-decimal') setWarn(tr.game.commaWarn(text.trim().replace('.', ',')));
    else if (r.reason === 'empty') setWarn(tr.game.enterNumber);
    else setWarn(tr.game.invalidNumber);
  };
  return (
    <form className="numfield" onSubmit={(e) => { e.preventDefault(); if (!disabled) submit(); }}>
      <label className="numfield-row">
        <span className="visually-hidden">{label}</span>
        <input
          inputMode="decimal"
          autoComplete="off"
          value={text}
          disabled={disabled}
          autoFocus={autoFocus}
          aria-label={label}
          onChange={(e) => { setText(e.target.value.replace(/[^\d.,\s-]/g, '').slice(0, 16)); setWarn(null); }}
        />
        {unit && <span className="numfield-unit">{unit}</span>}
        <button className="btn btn-primary" type="submit" disabled={disabled}>{submitLabel ?? tr.game.check}</button>
      </label>
      {warn && <p className="numfield-warn" role="alert">{warn}</p>}
    </form>
  );
}
