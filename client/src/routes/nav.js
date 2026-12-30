import { LayoutGrid, ShoppingCart, ClipboardList, Armchair, ChefHat, UtensilsCrossed, Package, Truck, UsersRound, Contact, Wallet, ChartColumn, Settings } from 'lucide-react';

export const NAV = [
  { path: '/', title: 'Overview', subtitle: 'Sales, costs and your team today', icon: LayoutGrid, needs: ['dashboard:read'] },
  { path: '/pos', title: 'Point of sale', subtitle: 'Dine-in, takeaway and delivery', icon: ShoppingCart, needs: ['pos:write'] },
  { path: '/orders', title: 'Orders', subtitle: 'Bills, payments and receipts', icon: ClipboardList, needs: ['orders:read'] },
  { path: '/tables', title: 'Tables', subtitle: 'Floor, reservations and waiters', icon: Armchair, needs: ['tables:read'] },
  { path: '/kitchen', title: 'Kitchen', subtitle: 'Live tickets', icon: ChefHat, needs: ['kitchen:read'] },
  { path: '/menu', title: 'Menu', subtitle: 'Dishes, categories and recipes', icon: UtensilsCrossed, needs: ['menu:write', 'kitchen:write'] },
  { path: '/inventory', title: 'Inventory', subtitle: 'Ingredients and stock movements', icon: Package, needs: ['inventory:read'] },
  { path: '/suppliers', title: 'Suppliers', subtitle: 'Purchase orders and payments', icon: Truck, needs: ['suppliers:read'] },
  { path: '/staff', title: 'Staff', subtitle: 'Attendance, shifts, leave and salaries', icon: UsersRound, needs: ['staff:read'] },
  { path: '/customers', title: 'Customers', subtitle: 'Profiles, loyalty and feedback', icon: Contact, needs: ['customers:read'] },
  { path: '/finance', title: 'Finance', subtitle: 'Expenses, cash book and profit', icon: Wallet, needs: ['finance:read'] },
  { path: '/reports', title: 'Reports', subtitle: 'Export to PDF or Excel', icon: ChartColumn, needs: ['reports:read'] },
  { path: '/settings', title: 'Settings', subtitle: 'Restaurant, billing and access', icon: Settings, needs: ['settings:write', 'users:manage'], bottom: true },
];
