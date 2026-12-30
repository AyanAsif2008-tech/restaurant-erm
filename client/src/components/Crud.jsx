// List + add + edit + delete for any resource, so pages only describe their columns and fields.
import { useState } from 'react';
import { Pencil, Plus, Search, Trash2 } from 'lucide-react';
import { api, qs } from '../services/api.js';
import { useApi } from '../hooks/useApi.js';
import { useToast } from '../context/ToastContext.jsx';
import { useAction } from '../hooks/useAction.js';
import FormModal from './FormModal.jsx';
import { Button, DataTable, ErrorNote, IconButton } from './ui.jsx';

export default function Crud({ path, noun, plural = `${noun}s`, columns, fields, canWrite, toForm = (x) => x, toBody = (x) => x, searchable, rowActions, onChanged }) {
  const [search, setSearch] = useState('');
  const { data, error, reload } = useApi(path + qs({ search, limit: 500 }));
  const [editing, setEditing] = useState(null);
  const [run] = useAction();
  const toast = useToast();
  const done = () => { reload(); onChanged?.(); };

  async function remove(row) {
    if (window.confirm(`Delete ${row.name ?? noun}?`) && (await run(() => api.delete(`${path}/${row._id}`), 'Deleted'))) done();
  }

  const actions = (canWrite || rowActions) && {
    key: 'actions', label: '', right: true,
    render: (row) => (
      <div className="flex items-center justify-end gap-1" onClick={(e) => e.stopPropagation()}>
        {rowActions?.(row, done)}
        {canWrite && <IconButton icon={Pencil} label={`Edit ${noun}`} onClick={() => setEditing(row)} />}
        {canWrite && <IconButton icon={Trash2} label={`Delete ${noun}`} onClick={() => remove(row)} />}
      </div>
    ),
  };

  return (
    <>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        {searchable ? (
          <label className="relative w-full max-w-xs">
            <Search size={16} className="absolute left-3 top-3 text-mute" />
            <input className="input pl-9!" placeholder={`Search ${plural}`} aria-label={`Search ${plural}`} value={search} onChange={(e) => setSearch(e.target.value)} />
          </label>
        ) : <span />}
        {canWrite && <Button icon={Plus} onClick={() => setEditing({})}>Add {noun}</Button>}
      </div>
      <ErrorNote error={error} retry={reload} />
      <DataTable columns={actions ? [...columns, actions] : columns} rows={data && (data.items ?? data)} empty={`No ${plural} yet`} />
      {editing && (
        <FormModal
          title={editing._id ? `Edit ${noun}` : `Add ${noun}`}
          fields={typeof fields === 'function' ? fields(editing) : fields}
          initial={editing._id ? toForm(editing) : {}}
          onClose={() => setEditing(null)}
          onSubmit={async (values) => {
            const body = toBody(values);
            const saved = await (editing._id ? api.put(`${path}/${editing._id}`, body) : api.post(path, body));
            if (saved?.notice) toast(saved.notice, 'alert');
            done();
          }}
        />
      )}
    </>
  );
}
