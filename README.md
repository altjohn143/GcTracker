# GiftCheck Tracker

Draft OJT inventory tracker built with Vite + React and an Express/MongoDB API.

## Local use

1. Copy `.env.example` to `.env` and start MongoDB locally (or provide an Atlas URI).
2. Run `npm run seed` once to add all 124 Gift Check, Gift Card, and Goods records from the spreadsheet.
3. Run `npm run server` in one terminal and `npm run dev` in another.

The public tracker has no account or role system. MongoDB stores the shared inventory at `http://localhost:5000/api`.

## Deployment

- Frontend: Vercel using `npm run build`.
- API: Render using `render.yaml`; set `MONGODB_URI` and `CLIENT_URL`.
