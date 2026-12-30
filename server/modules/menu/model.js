import mongoose from 'mongoose';
const { Schema, model } = mongoose;
const opts = { timestamps: true };
const price = { type: Number, required: true, min: 0 };

const categorySchema = new Schema({
  name: { type: String, required: true, unique: true, trim: true },
  image: String,
  sort: { type: Number, default: 0 },
}, opts);

const productSchema = new Schema({
  name: { type: String, required: true, unique: true, trim: true },
  category: { type: Schema.Types.ObjectId, ref: 'Category', required: true, index: true },
  description: String,
  image: String,
  price,
  variations: [{ name: { type: String, required: true }, price }],
  addons: [{ name: { type: String, required: true }, price, ingredient: { type: Schema.Types.ObjectId, ref: 'Ingredient' }, qty: { type: Number, min: 0 } }],
  available: { type: Boolean, default: true },
}, opts);

// Ingredients used by ONE portion. `variation: ''` is the default recipe.
const recipeSchema = new Schema({
  product: { type: Schema.Types.ObjectId, ref: 'Product', required: true },
  variation: { type: String, default: '' },
  items: [{ ingredient: { type: Schema.Types.ObjectId, ref: 'Ingredient', required: true }, qty: { type: Number, required: true, min: 0.001 } }],
}, opts);
recipeSchema.index({ product: 1, variation: 1 }, { unique: true });

export const Category = model('Category', categorySchema, 'categories');
export const Product = model('Product', productSchema, 'products');
export const Recipe = model('Recipe', recipeSchema, 'recipes');
