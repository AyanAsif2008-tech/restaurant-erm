import { useAuth } from '../context/AuthContext.jsx';
import { label } from '../utils/format.js';

export default function Receipt({ order }) {
  const { money, dateTime, settings } = useAuth();
  const { restaurant, config } = settings;
  const line = (name, value, bold) => <div className={`flex justify-between ${bold ? 'text-base font-semibold' : ''}`}><span>{name}</span><span className="num">{money(value)}</span></div>;
  return (
    <div className="print-area mx-auto w-full max-w-xs rounded-xl bg-white p-4 text-[13px]">
      <div className="text-center">
        {restaurant.logo && <img src={restaurant.logo} alt="" className="mx-auto mb-2 h-12" />}
        <p className="text-base font-semibold">{restaurant.name}</p>
        <p>{restaurant.address}</p><p>{restaurant.phone}</p>
        <p className="mt-2">{order.paymentStatus === 'paid' ? 'Receipt' : 'Invoice'} {order.invoiceNo}</p>
        <p>{order.orderNo}, {dateTime(order.createdAt)}</p>
        <p>{label(order.type)}{order.tableName && `, table ${order.tableName}`}{order.customerName && `, ${order.customerName}`}</p>
        {order.deliveryAddress && <p>{order.deliveryAddress}, {order.phone}</p>}
      </div>
      <ul className="my-3 space-y-1 border-y border-dashed border-mute py-2">
        {order.items.map((i) => (
          <li key={i._id} className="flex justify-between gap-2">
            <span>{i.qty} × {i.name}{i.variation && ` (${i.variation})`}{i.addons.map((a) => <span key={a.name} className="block pl-4 text-mute">+ {a.name}</span>)}</span>
            <span className="num">{money(i.lineTotal)}</span>
          </li>
        ))}
      </ul>
      {line('Subtotal', order.subtotal)}
      {order.discount > 0 && line(`Discount ${order.discountPercent}%`, -order.discount)}
      {order.pointsDiscount > 0 && line('Loyalty points', -order.pointsDiscount)}
      {line(`${config.taxName} ${order.taxRate}%`, order.tax)}
      {order.serviceCharge > 0 && line('Service charge', order.serviceCharge)}
      {order.deliveryFee > 0 && line('Delivery', order.deliveryFee)}
      {line('Total', order.total, true)}
      {order.payments?.map((p) => <div key={p._id}>{line(`${p.kind === 'refund' ? 'Refunded' : 'Paid'} by ${p.method}`, p.amount)}</div>)}
      {order.total - order.paid > 0 && order.status !== 'cancelled' && line('Balance due', order.total - order.paid, true)}
      <p className="mt-3 text-center">{config.invoiceFooter}</p>
    </div>
  );
}
