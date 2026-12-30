import { Category, Product, Recipe } from './model.js';
import { createService } from '../../utils/crud.js';
import { badRequest, notFound } from '../../utils/apiError.js';

const categoryCrud = createService(Category, { sort: { sort: 1, name: 1 } });
export const categories = {
  ...categoryCrud,
  async remove(id) {
    if (await Product.exists({ category: id })) throw badRequest('Move or delete the products in this category first');
    return categoryCrud.remove(id);
  },
};

const productCrud = createService(Product, { sort: { name: 1 }, populate: { path: 'category', select: 'name' }, label: 'Product' });
export const products = {
  ...productCrud,
  async remove(id) {
    const product = await productCrud.remove(id); // past orders keep their own copy of name and price
    await Recipe.deleteMany({ product: id });
    return product;
  },
};

export const getRecipes = (productId) => Recipe.find({ product: productId }).populate('items.ingredient', 'name unit costPerUnit');

export async function saveRecipe(productId, { variation, items }) {
  const product = await Product.findById(productId);
  if (!product) throw notFound('Product');
  if (variation && !product.variations.some((v) => v.name === variation)) throw badRequest('Unknown variation');
  if (!items.length) {
    await Recipe.deleteOne({ product: productId, variation });
    return { product: productId, variation, items: [] };
  }
  return Recipe.findOneAndUpdate({ product: productId, variation }, { items }, { upsert: true, returnDocument: 'after', runValidators: true });
}
