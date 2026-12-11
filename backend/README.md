# StockNest backend

## Setup

1. Install dependencies with `npm install`.
2. Set `DATABASE_URL` and `JWT_SECRET` in the backend environment.
3. Apply the database migrations with `npm run db:deploy`.
4. Seed marketplace categories with `npm run db:seed`.
5. Start the API with `npm run dev` (or `npm start` for production).

To create the initial admin account during seeding, also set `SEED_ADMIN_EMAIL` and `SEED_ADMIN_PASSWORD` (at least 8 characters). `SEED_ADMIN_NAME` is optional. The seed script does not reset an existing admin password.

The API listens on port `5000` by default; set `PORT` to override it.

## Vercel deployment

Create a Vercel project with the backend directory as its root. The backend targets Node.js 22.x. Prisma Client is generated during dependency installation and again by the Vercel build; `vercel.json` includes the generated client directory in the Express function. Set `DATABASE_URL`, `JWT_SECRET`, and `FRONTEND_URL` in the Vercel project environment; set `FRONTEND_URL` to `https://stocknest-frontend.vercel.app`. Configure the Safepay variables listed above when online payments are enabled.

Database migrations are not run automatically during deployment. Apply them deliberately with `npm run db:deploy` from the backend project when the production database is ready.

## Online payments

Online checkout uses Safepay hosted checkout. Copy `.env.example` to `.env` and add sandbox credentials supplied by Safepay:

- `SAFEPAY_ENVIRONMENT=sandbox`
- `SAFEPAY_PUBLIC_KEY` and `SAFEPAY_SECRET_KEY`
- `SAFEPAY_WEBHOOK_SECRET` for signed webhook verification
- `FRONTEND_URL` for the buyer return URL

Configure Safepay to send webhook events to `/api/payments/webhook/safepay`. Keep all credentials on the backend, use sandbox credentials until the merchant account is approved, and never rely on the browser return URL to confirm a payment. Payment status is updated only after a verified webhook or server-side tracker lookup. The hosted checkout displays only payment methods enabled for the merchant account.

Database changes are additive; run `npm run db:deploy` to apply the checked-in migrations. The monetary column conversions round existing floating-point values to two decimal places. Back up the database before applying migrations to a production Neon database.

## Delivery locations

Checkout and seller pickup selection use OpenStreetMap tiles and Nominatim geocoding. The map attributes OpenStreetMap; Nominatim requests are throttled and should be used in accordance with the public service usage policy.
