# Divakar Pot Maker — Supabase Website

This is the approved pottery website converted into a deployable project with:

- Supabase PostgreSQL database
- Secure owner email/password login
- Live price and stock updates
- Responsive product catalogue
- Persistent shopping cart
- WhatsApp checkout
- 30 km delivery checker
- Google Maps location
- Phone and Instagram contact links

## Project structure

```text
divakar-pot-maker-supabase/
├── index.html
├── assets/
├── css/style.css
├── js/config.js
├── js/app.js
└── supabase/schema.sql
```

## 1. Create the Supabase database

1. Create a project at Supabase.
2. Open **SQL Editor**.
3. Open `supabase/schema.sql`, copy all SQL, and run it.
4. Open **Authentication → Users → Add user**.
5. Create the owner's email and password.
6. Copy the new user's UUID.
7. Run this in SQL Editor after replacing the UUID:

```sql
insert into public.admin_users(user_id)
values ('PASTE_OWNER_USER_UUID_HERE');
```

## 2. Connect the website to Supabase

Open `js/config.js`.

Replace:

```js
SUPABASE_URL: "PASTE_YOUR_SUPABASE_URL_HERE",
SUPABASE_ANON_KEY: "PASTE_YOUR_SUPABASE_ANON_KEY_HERE",
```

Get both values from:

**Supabase Dashboard → Project Settings → API**

Use the public **anon/publishable key**. Never put the Supabase service-role key in frontend code.

## 3. Test locally

Use VS Code Live Server:

1. Open the project folder in VS Code.
2. Right-click `index.html`.
3. Click **Open with Live Server**.
4. Test products, cart, delivery, contacts and owner login.

The location checker normally needs HTTPS or localhost. It may not work when opening the file directly with `file:///`.

## 4. Deploy on Vercel

### Easy GitHub method

1. Create a new GitHub repository.
2. Upload all files from this folder.
3. Log in to Vercel.
4. Click **Add New → Project**.
5. Import the GitHub repository.
6. Framework preset: **Other**.
7. Build command: leave empty.
8. Output directory: leave empty.
9. Click **Deploy**.

Vercel will provide a public HTTPS URL.

### Vercel CLI method

```bash
npm install -g vercel
cd divakar-pot-maker-supabase
vercel
vercel --prod
```

## Owner workflow

1. Open the website.
2. Scroll to **Owner Dashboard**.
3. Log in using the Supabase owner email and password.
4. Change the product price or stock.
5. Click **Save**.
6. The update is stored in Supabase and becomes visible to customers.

## Security

- Product reading is public.
- Product insert/update/delete is permitted only when the logged-in user's UUID exists in `admin_users`.
- Row Level Security is enabled.
- The service-role key is not used in the browser.
