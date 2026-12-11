# OERC website

The website of the Ontario Educational Research Consortium, live at [oerc.ca](https://oerc.ca).

It is a React + TypeScript site built with Vite and Tailwind CSS. Content (research papers, events, conferences, FAQs, newsletter subscribers) lives in Supabase, and the built site is hosted on GitHub Pages.

## Run it locally

1. Install [Node.js](https://nodejs.org).
2. Install dependencies: `npm install`
3. Create a file named `.env` in this folder with your Supabase project's details:
   ```
   VITE_SUPABASE_URL=...
   VITE_SUPABASE_ANON_KEY=...
   ```
   `.env` is ignored by git; never commit it.
4. Start the site: `npm run dev`, then open http://localhost:5174

The admin dashboard is at `/admin`.

## Publish the site

```
npm run deploy
```

This builds the site, writes a real HTML page for every page and research paper (titles, link previews and Google Scholar tags, see `scripts/prerender.mjs`), copies each paper's PDF onto oerc.ca, and publishes the result to GitHub Pages. Run it again after adding papers so the new ones get their own pages.

## Database

The SQL files are run by hand in the Supabase dashboard (SQL Editor):

| File | What it does |
| --- | --- |
| `supabase_setup.sql` | Creates the tables and access rules for a new project |
| `supabase_security_fix.sql` | Restricts all changes to the admins listed in `admin_users` |
| `supabase_add_source_license.sql` | Adds the source link and license fields to papers |
| `supabase_add_source_journal.sql` | Adds the "Originally published in" field for reposted papers |
| `supabase_unsubscribe.sql` | Adds newsletter unsubscribe links |

## Email functions

The functions in `supabase/functions` send the newsletter emails through Resend and serve the subscriber list to the dashboard. After changing one, deploy it:

```
npx supabase functions deploy <function-name>
```

They use these secrets (set with `npx supabase secrets set NAME=value`):

- `RESEND_API_KEY`: sends the emails
- `ADMIN_EMAIL`: receives a notice for each new subscriber
- `WEBHOOK_SECRET`: lets only the database trigger the welcome email
- `MAILING_ADDRESS` (optional): postal address shown in the footer of every email
