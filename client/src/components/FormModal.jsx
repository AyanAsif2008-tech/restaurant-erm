import { useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { Button, Field, IconButton, Modal } from './ui.jsx';
import ImageInput from './ImageInput.jsx';
import { useAction } from '../hooks/useAction.js';
import { label as toLabel } from '../utils/format.js';

const optionsOf = (field) => field.options.map((o) => (typeof o === 'string' ? { value: o, label: toLabel(o) } : o));

function Control({ field, value, onChange }) {
  if (field.type === 'select') {
    return (
      <select className="input" value={value} required={field.required} onChange={(e) => onChange(e.target.value)}>
        <option value="">{field.required ? 'Choose one' : 'None'}</option>
        {optionsOf(field).map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
      </select>
    );
  }
  if (field.type === 'textarea') return <textarea className="input" rows={3} value={value} required={field.required} onChange={(e) => onChange(e.target.value)} />;
  if (field.type === 'checkbox') return <input type="checkbox" className="size-5 accent-[#ea5212]" checked={Boolean(value)} onChange={(e) => onChange(e.target.checked)} />;
  return <input className="input" type={field.type || 'text'} step={field.type === 'number' ? 'any' : undefined} min={field.type === 'number' ? 0 : undefined} minLength={field.minLength} value={value} required={field.required} onChange={(e) => onChange(e.target.value)} />;
}

/** A repeating group of inputs, used for sizes, add-ons, recipe lines and purchase lines. */
export function Rows({ fields, rows, onChange, addLabel }) {
  const update = (i, key, value) => onChange(rows.map((row, n) => (n === i ? { ...row, [key]: value } : row)));
  return (
    <div className="space-y-2">
      {rows.map((row, i) => (
        <div key={i} className="flex flex-wrap items-end gap-2 rounded-xl bg-card p-2 sm:flex-nowrap">
          {fields.map((f) => <Field key={f.name} label={f.label} className="min-w-28 flex-1"><Control field={f} value={row[f.name] ?? ''} onChange={(v) => update(i, f.name, v)} /></Field>)}
          <IconButton icon={Trash2} label="Remove line" onClick={() => onChange(rows.filter((_, n) => n !== i))} />
        </div>
      ))}
      <Button variant="secondary" size="sm" icon={Plus} onClick={() => onChange([...rows, {}])}>{addLabel}</Button>
    </div>
  );
}

/** Builds a form from a list of fields and saves it. */
export default function FormModal({ title, fields, initial = {}, onSubmit, onClose, submitLabel = 'Save', success = 'Saved', wide }) {
  const [values, setValues] = useState(() => Object.fromEntries(fields.map((f) => [f.name, initial[f.name] ?? f.default ?? (f.type === 'rows' ? [] : f.type === 'checkbox' ? false : '')])));
  const [run, busy] = useAction();
  const set = (name, value) => setValues((v) => ({ ...v, [name]: value }));

  async function submit(event) {
    event.preventDefault();
    const body = { ...values };
    // An empty optional number or choice is "not provided".
    fields.forEach((f) => { if (['number', 'date'].includes(f.type) && body[f.name] === '') delete body[f.name]; });
    if (await run(() => onSubmit(body), success)) onClose();
  }

  return (
    <Modal title={title} onClose={onClose} wide={wide}>
      <form onSubmit={submit} className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        {fields.map((f) => {
          const span = f.full || ['rows', 'textarea', 'image'].includes(f.type) ? 'sm:col-span-2' : '';
          if (f.type === 'rows') return <fieldset key={f.name} className={span}><legend className="mb-1 text-[13px] font-medium text-mute">{f.label}</legend><Rows fields={f.fields} rows={values[f.name]} onChange={(v) => set(f.name, v)} addLabel={f.addLabel} /></fieldset>;
          if (f.type === 'image') return <fieldset key={f.name} className={span}><legend className="mb-1 text-[13px] font-medium text-mute">{f.label}</legend><ImageInput value={values[f.name]} onChange={(v) => set(f.name, v)} /></fieldset>;
          return <Field key={f.name} label={f.label} hint={f.hint} className={span}><Control field={f} value={values[f.name]} onChange={(v) => set(f.name, v)} /></Field>;
        })}
        <div className="flex justify-end gap-2 pt-2 sm:col-span-2">
          <Button variant="secondary" onClick={onClose}>Cancel</Button>
          <Button type="submit" disabled={busy}>{busy ? 'Saving' : submitLabel}</Button>
        </div>
      </form>
    </Modal>
  );
}
