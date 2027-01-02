# Expense Tracker

[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)

Track spending, split it with people and see where it goes. Works on the web and installs on your phone.

**[Open the app](https://expense.harshgovind.com)**

- **Accounts**: bank accounts, credit cards, debit cards, cash and wallets. A debit card spends from its bank account. Paying a credit card bill is a transfer.
- **Entries**: expenses, income and transfers with a title, note, category and tags. Each category has an icon from a custom SVG set.
- **Refunds**: link money that came back to the expense it was for, in full or in parts. It comes off that expense in analytics and budgets instead of counting as income. On a split, what people owe goes down by their part.
- **People**: split equally, by percent or by amount, whoever paid. See who owes whom, settle up and share a balance with a link. People don't need an account.
- **Budgets**: cap all spending or any mix of categories, tags and accounts. Repeat weekly, monthly, every 3 months or yearly from any date, or run once. Carry over what's left, get warned before you go over, and look back at past periods.
- **Recurring**: rent, subscriptions and salary add themselves, or remind you. See everything coming up, with card bills.
- **Cards**: statement day, due date, what's left to pay and what you've spent since. Cards from the same bank can share one credit limit.
- **Search**: by title, note, person, account, tag, attachment or amount. Put `-` before a word to leave it out. Filter by dates, amounts, and several categories, accounts, tags and people at once, and see the total.
- **Goals**: save towards an amount by a date and see how much to put aside each month.
- **Attachments**: photos and PDFs on an entry, each with a type like receipt, warranty or your own.
- **Notifications**: budget warnings, bills and card due dates, in the app and on your phone.
- **Import and export**: read a bank or card statement from CSV or PDF, with a password if it has one, and skip what's already there. Download everything, and restore what's missing from a backup. Connected apps can add up to 2,000 rows at once from CSV text, each with its own time, account, note and tags.
- **Hide amounts**: the eye button on Home and Accounts hides your amounts across the app, except in forms, and the device remembers it.
- **Analytics**: spending by day or month, category, account and tag, and income against spending. Split expenses count only your share.
- **MCP**: connect Claude or any MCP app and manage everything by asking. You sign in, choose view only or changes, see a log of every call and disconnect at any time.
- **History**: every addition, edit, deletion and sign-in, by you or a connected app, with a year of activity, a commit graph and line by line diffs. Restore what was deleted or go back to before an edit.

## Stack

- Next.js 16 (App Router, server actions)
- Prisma 7 with Postgres
- Base UI for every control, styled in `src/components/ui`, React DayPicker for dates
- Better Auth with email, password and Google
- Tailwind CSS 4

## Getting started

Needs Node 24, pnpm and a local Postgres.

```bash
pnpm install
createdb expense_tracker
cp .env.example .env     # fill in the values below
pnpm db:deploy           # apply migrations
pnpm dev
```

Open http://localhost:4100.

| Variable | Purpose |
| --- | --- |
| `DATABASE_URL` | Postgres connection string |
| `DATABASE_URL_UNPOOLED` | Optional. Direct Postgres address for migrations. Set it when `DATABASE_URL` is pooled, like on Neon |
| `BETTER_AUTH_SECRET` | Session secret (`openssl rand -hex 32`) |
| `BETTER_AUTH_URL` | The address you open the app from |
| `TRUSTED_ORIGINS` | Optional. Other addresses you open it from, comma separated |
| `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` | Optional. Google OAuth client with the redirect URI `<BETTER_AUTH_URL>/api/auth/callback/google`. Without them the Google button is hidden |
| `RESEND_API_KEY`, `EMAIL_FROM` | Optional. Sends password reset and email confirmation emails with Resend. New sign-ups then have to confirm their address. The sender must be on a domain verified in Resend. Without them "Forgot password?" is hidden, except in development, where the link is printed in the terminal |
| `R2_ENDPOINT`, `R2_BUCKET`, `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY` | Optional. Private Cloudflare R2 bucket for attachments. Without them attachments are hidden |
| `ATTACHMENT_ENCRYPTION_KEY` | Needed for attachments (`openssl rand -base64 32`). Files are encrypted before they are stored. Back it up: losing it makes every attachment unreadable |
| `ONESIGNAL_APP_ID`, `ONESIGNAL_API_KEY` | Optional. Sends notifications to phones and browsers with OneSignal. Without them they only show inside the app |

## On your phone

Installing a PWA needs HTTPS, so put the app behind an address like Tailscale Serve or a Cloudflare Tunnel that points to port 4100.

1. Set `BETTER_AUTH_URL` to the HTTPS address, and `TRUSTED_ORIGINS` to `http://localhost:4100` to keep using it on your computer.
2. Run `pnpm build && pnpm start`. The service worker is only on in production builds.
3. Open the address on your phone. On iPhone, use Share, then Add to Home Screen. On Android, use Install in settings.

Without a connection you can still add entries, as long as you've opened the app once before. They wait on the phone and are added once, the next time the app is open with a connection. Everything else needs a connection.

## Deploy to Heroku

The `Procfile` starts the app and applies migrations on every release.

```bash
heroku config:set DATABASE_URL=... BETTER_AUTH_URL=https://<your-app> BETTER_AUTH_SECRET=$(openssl rand -hex 32)
git push heroku main
```

Add the optional variables above for Google and email, and `https://<your-app>/api/auth/callback/google` to the Google client.

## Connect Claude

The MCP server is at `<BETTER_AUTH_URL>/api/mcp`. Claude on the web and phone needs a public HTTPS address.

- **Claude**: Settings, Connectors, add a custom connector and paste the address.
- **Claude Code**: `claude mcp add --transport http expense-tracker <address>`, then `/mcp` to sign in.

Connected apps and their log are in Settings, under Connections.

## Scripts

| Command | What it does |
| --- | --- |
| `pnpm dev` | Start the dev server |
| `pnpm build` / `pnpm start` | Production build and server |
| `pnpm typecheck` | TypeScript check |
| `pnpm lint` | ESLint |
| `pnpm test` | Unit tests |
| `pnpm db:migrate` | Create a migration from schema changes |
| `pnpm db:deploy` | Apply pending migrations |

## How it fits together

- Money is stored as whole paise, so splits always add up to the total.
- An entry stores the full `amount` and `myShare`. Account balances use the amount, analytics use the share.
- An entry can have a `time` (24-hour, India time) next to its `date`. It only orders entries within a day, blank ones last, so budgets and analytics ignore it.
- A refund is income with `refundOfId`. It adds to the account balance, and takes your part of it off the expense on the expense's own date, category, account and tags. Refunds can't add up to more than the expense.
- A person's balance is what they owe from expenses you paid, minus your share of expenses they paid, adjusted by settlements. A refund on a split expense takes each person's part off too.
- The currency and timezone are in `src/constants/app/app.constants.ts`.
