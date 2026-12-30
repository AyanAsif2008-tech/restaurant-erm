// The POS has no collection of its own: it creates orders, order items and kitchen tickets.
export { Order, OrderItem, OrderStatusHistory } from '../orders/model.js';
export { KitchenOrder } from '../kitchen/model.js';
