# cemc

Cambridge English Medium Coaching

Cloned website with a Cloudflare D1-backed content editor (`/admin`) deployed on Cloudflare Workers.

## Local Development

```sh
npm install
npx cf d1 migrations apply 8a2f9032-10ac-4cbe-9909-1798439b5b50 --local
npm run dev
```

## Checks & Tests

```sh
npm run check
npm test
npm run build
```

## Editing Content

Open `/admin` on your local or deployed site. On first visit, set an admin password (stored as a PBKDF2-SHA256 hash in D1). From `/admin`, you can edit all page headings, hero text, navigation links, courses, pricing cards, book links, contact branches, YouTube tutorials, testimonials, and footer details without editing HTML.

## Deployment

```sh
npx cf auth login
npx cf d1 migrations apply 8a2f9032-10ac-4cbe-9909-1798439b5b50
npm run deploy
```
