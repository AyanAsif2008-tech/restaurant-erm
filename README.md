# Restaurant ERP

POS, tables, kitchen display, menu, inventory, purchasing, staff, customers, finance and reports.
React + plain CSS (`client/src/style.css`) + Recharts, Express + Mongoose (MongoDB Atlas), Socket.IO.

## Run on your computer

You need Node.js 22 and a free MongoDB Atlas cluster.

```bash
npm install
cp .env.example .env        # fill in MONGODB_URI, JWT_SECRET, SEED_ADMIN_PASSWORD
npm run seed                # roles and your Super Admin
npm run dev                 # http://localhost:5173
```

In Atlas: create a database user, then under Network Access allow your IP address.
Choose the Mumbai region if you are in Pakistan (it matches the region in `vercel.json`).

### Sample data (optional, for trying it out)

`npm run seed -- --demo` adds a menu with photos, stock, tables, staff and 60 days of orders.
On Atlas it can take several minutes. It also creates these logins, all with your
`SEED_ADMIN_PASSWORD`: manager@, cashier@, waiter@, chef@, inventory@, accountant@restaurant.local.
Do not load sample data into the database you will use for real business.

## Accounts

- `/signup/customer`: customers can sign in straight away and see only their own points, orders and feedback.
- `/signup/staff`: the account stays off until a Super Admin opens Settings > Users, edits it, ticks Active and saves.
- Email addresses and phone numbers are not verified.

## Approval emails

Set `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `MAIL_FROM` and `APP_URL` (in `.env` locally, or in Vercel > Settings > Environment Variables). With Gmail, turn on 2-step verification and create an App Password. Without these, approval still works and the screen says no email was sent.

## Put it live on Vercel

1. Push this folder to a GitHub repository (`.env` is ignored and must stay that way).
2. In Vercel: Add New > Project > import the repository. Leave the build settings as they are.
3. Add environment variables `MONGODB_URI` and `JWT_SECRET` (use a new secret, not your local one).
4. In Atlas > Network Access allow `0.0.0.0/0`, because Vercel has no fixed IP.
   Use a long, unique database password.
5. Deploy. Then run `npm run seed` on your computer with `.env` pointing at the same database.
6. Check: sign in, open Kitchen in one window, place an order in another. The ticket should appear
   within a second and the screen should say "Live".

Things to know on Vercel:

- A live connection is closed every 5 minutes (function time limit) and reconnects by itself.
  Screens also refresh every 30 seconds as a fallback.
- The sign-in attempt limit is counted per server instance.
- Vercel's free Hobby plan is for non-commercial use. A real restaurant needs a paid plan.

## Structure

```
api/index.js          Vercel entry point
client/src/           components, layouts, pages, routes, services, hooks, context, utils
server/modules/<name> model.js, validation.js, service.js, controller.js, routes.js
server/middleware/    authentication, permissions, validation, errors
server/sockets/       live updates (MongoDB change streams)
server/scripts/       seed and sample data
```

A request goes: route (permission and validation) > controller (HTTP) > service (business rules) > model.

## Rules the system enforces

- Prices, tax and totals are calculated on the server.
- Placing an order deducts recipe ingredients in the same database transaction.
  Cancelling returns them only if the kitchen has not started.
- Every stock change is written to `stockMovements`, every money movement to `transactions`.
- Permissions are checked on the server for every request and can be edited in Settings.
- Profit = sales without tax - ingredient cost - wastage - expenses - salaries paid.

## Not included

- Card and online payments are recorded, not processed: there is no payment gateway.
- One restaurant. Branches can be listed, but stock, tables and reports are not split by branch.
- No password reset by email: a Super Admin sets a new password in Settings > Users.
- Printing uses the browser's print dialog.

Food photo credits: `client/public/food/CREDITS.txt`.
