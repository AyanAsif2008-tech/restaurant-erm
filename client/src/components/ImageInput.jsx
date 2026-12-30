import { useState } from 'react';
import { Upload } from 'lucide-react';
import { Button, Food } from './ui.jsx';
import { resizeImage } from '../utils/format.js';
import { api } from '../services/api.js';
import { useToast } from '../context/ToastContext.jsx';

export const LIBRARY = ['cheeseburger', 'chicken-burger', 'margherita-pizza', 'steak-frites', 'fish-and-chips', 'grilled-salmon', 'chicken-biryani', 'carbonara', 'gnocchi', 'fries', 'loaded-potatoes', 'hummus', 'falafel-wrap', 'chocolate-cake', 'tiramisu', 'cola', 'mint-lemonade', 'lemonade'].map((n) => `/food/${n}.webp`);

export default function ImageInput({ value, onChange }) {
  const [showLibrary, setShowLibrary] = useState(false);
  const toast = useToast();
  async function upload(file) {
    if (!file) return;
    try {
      const data = await resizeImage(file);
      onChange((await api.post('/settings/images', { data })).url);
    } catch (error) { toast(error.message || 'That file is not a readable image', 'error'); }
  }
  return (
    <div>
      <div className="flex flex-wrap items-center gap-2">
        {value && <Food src={value} name="Selected" className="size-16" />}
        <label className="inline-flex min-h-10 cursor-pointer items-center gap-2 rounded-[10px] border border-line bg-white px-4 text-sm font-medium focus-within:outline-2 focus-within:outline-brand">
          <Upload size={16} /> Upload photo
          <input type="file" accept="image/png,image/jpeg,image/webp" className="sr-only" onChange={(e) => upload(e.target.files[0])} />
        </label>
        <Button variant="secondary" onClick={() => setShowLibrary(!showLibrary)}>Food library</Button>
        {value && <Button variant="ghost" onClick={() => onChange('')}>Remove</Button>}
      </div>
      {showLibrary && (
        <div className="mt-2 grid max-h-48 grid-cols-4 gap-2 overflow-y-auto rounded-xl bg-card p-2 sm:grid-cols-6">
          {LIBRARY.map((src) => (
            <button key={src} type="button" className="rounded-lg bg-white p-1" onClick={() => { onChange(src); setShowLibrary(false); }}>
              <img src={src} alt={src.slice(6, -5).replace(/-/g, ' ')} loading="lazy" className="h-14 w-full object-contain" />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
