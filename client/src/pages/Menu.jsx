import { useState } from 'react';
import { CookingPot } from 'lucide-react';
import { api } from '../services/api.js';
import { useApi } from '../hooks/useApi.js';
import { useAction } from '../hooks/useAction.js';
import { useAuth } from '../context/AuthContext.jsx';
import Crud from '../components/Crud.jsx';
import { Rows } from '../components/FormModal.jsx';
import { Badge, Button, Field, Food, IconButton, Loading, Modal, Tabs } from '../components/ui.jsx';

function RecipeModal({ product, ingredients, canWrite, onClose }) {
  const { data } = useApi(`/menu/products/${product._id}/recipes`);
  const [variation, setVariation] = useState('');
  const [edits, setEdits] = useState({});
  const [run, busy] = useAction();
  const saved = data?.find((r) => r.variation === variation)?.items.map((i) => ({ ingredient: i.ingredient?._id, qty: i.qty })) ?? [];
  const rows = edits[variation] ?? saved;
  const options = ingredients.map((i) => ({ value: i._id, label: `${i.name} (${i.unit})` }));
  return (
    <Modal title={`Recipe: ${product.name}`} onClose={onClose}>
      <p className="mb-3 text-sm text-mute">Stock used by one portion. It is deducted automatically when the dish is ordered.</p>
      {product.variations.length > 0 && <Field label="Size" className="mb-3"><select className="input" value={variation} onChange={(e) => setVariation(e.target.value)}><option value="">Default</option>{product.variations.map((v) => <option key={v.name} value={v.name}>{v.name}</option>)}</select></Field>}
      {!data ? <Loading /> : !canWrite ? (
        <ul className="space-y-1 text-sm">{rows.length === 0 && <li>No recipe set</li>}{rows.map((r) => <li key={r.ingredient}>{r.qty} {options.find((o) => o.value === r.ingredient)?.label ?? 'ingredient'}</li>)}</ul>
      ) : (
        <>
          <Rows rows={rows} addLabel="Add ingredient" onChange={(next) => setEdits({ ...edits, [variation]: next })} fields={[{ name: 'ingredient', label: 'Ingredient', type: 'select', options, required: true }, { name: 'qty', label: 'Quantity', type: 'number', required: true }]} />
          <Button className="mt-4 w-full" disabled={busy} onClick={async () => { if (await run(() => api.put(`/menu/products/${product._id}/recipes`, { variation, items: rows }), 'Recipe saved')) onClose(); }}>Save recipe</Button>
        </>
      )}
    </Modal>
  );
}

export default function Menu() {
  const { can, money } = useAuth();
  const write = can('menu:write');
  const [tab, setTab] = useState('dishes');
  const [recipe, setRecipe] = useState(null);
  const categories = useApi('/menu/categories');
  const ingredients = useApi(can('inventory:read', 'menu:write') ? '/inventory/ingredients?limit=500' : null);
  const categoryOptions = categories.data?.items.map((c) => ({ value: c._id, label: c.name })) ?? [];
  const ingredientOptions = ingredients.data?.items.map((i) => ({ value: i._id, label: `${i.name} (${i.unit})` })) ?? [];
  const picture = (row) => <Food src={row.image} name={row.name} className="size-12" />;

  return (
    <>
      <Tabs tabs={['dishes', 'categories']} value={tab} onChange={setTab} />
      {tab === 'dishes' ? (
        <Crud
          key="dishes" path="/menu/products" noun="dish" plural="dishes" canWrite={write} searchable
          columns={[
            { key: 'image', label: 'Photo', render: picture },
            { key: 'name', label: 'Name', render: (p) => <><p className="font-medium">{p.name}</p><p className="max-w-72 truncate text-xs text-mute">{p.description}</p></> },
            { key: 'category', label: 'Category', render: (p) => p.category?.name },
            { key: 'price', label: 'Price', right: true, render: (p) => money(p.price) },
            { key: 'available', label: 'Availability', render: (p) => <Badge value={p.available ? 'available' : 'sold_out'} /> },
          ]}
          rowActions={(product) => <IconButton icon={CookingPot} label={`Recipe for ${product.name}`} onClick={() => setRecipe(product)} />}
          toForm={(p) => ({ ...p, category: p.category?._id, addons: p.addons.map((a) => ({ ...a, ingredient: a.ingredient ?? '' })) })}
          toBody={({ name, category, description, image, price, variations, addons, available }) => ({ name, category, description, image, price, available, variations, addons: addons.map((a) => ({ ...a, qty: a.qty || 0 })) })}
          fields={[
            { name: 'name', label: 'Name', required: true },
            { name: 'category', label: 'Category', type: 'select', options: categoryOptions, required: true },
            { name: 'price', label: 'Price', type: 'number', required: true },
            { name: 'available', label: 'Available to order', type: 'checkbox', default: true },
            { name: 'description', label: 'Description', type: 'textarea' },
            { name: 'image', label: 'Photo', type: 'image' },
            { name: 'variations', label: 'Sizes (a size price replaces the base price)', type: 'rows', addLabel: 'Add size', fields: [{ name: 'name', label: 'Size', required: true }, { name: 'price', label: 'Price', type: 'number', required: true }] },
            { name: 'addons', label: 'Add-ons', type: 'rows', addLabel: 'Add add-on', fields: [{ name: 'name', label: 'Name', required: true }, { name: 'price', label: 'Price', type: 'number', required: true }, { name: 'ingredient', label: 'Uses stock of', type: 'select', options: ingredientOptions }, { name: 'qty', label: 'Quantity', type: 'number' }] },
          ]}
        />
      ) : (
        <Crud
          key="categories" path="/menu/categories" noun="category" plural="categories" canWrite={write} onChanged={categories.reload}
          columns={[{ key: 'image', label: 'Photo', render: picture }, { key: 'name', label: 'Name' }, { key: 'sort', label: 'Order' }]}
          toBody={({ name, image, sort }) => ({ name, image, sort: sort || 0 })}
          fields={[{ name: 'name', label: 'Name', required: true }, { name: 'sort', label: 'Display order', type: 'number' }, { name: 'image', label: 'Photo', type: 'image' }]}
        />
      )}
      {recipe && <RecipeModal product={recipe} ingredients={ingredients.data?.items ?? []} canWrite={write} onClose={() => setRecipe(null)} />}
    </>
  );
}
