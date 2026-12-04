# MongoDB Atlas local setup

The application reads `MONGODB_URI` from `.env.local`. Do not paste the URI
into chat, commit it, or put it in a `NEXT_PUBLIC_` variable.

1. In MongoDB Atlas, open the cluster and choose **Connect → Drivers**.
2. Copy the Node.js connection URI. Use the Atlas **database user** credentials,
   not your MongoDB website login.
3. In **Network Access**, allow the public IP of the machine running Next.js.
4. Open `.env.local` in the project root and replace the entire placeholder
   `MONGODB_URI` value with the URI. If the database user's password contains
   URL-reserved characters, URL-encode those characters in the URI.
5. Keep `APP_URL=http://localhost:3000` and optionally set
   `PLATFORM_DB_NAME=platform`.
6. Save the file and restart `npm run dev`.

Verify the actual Atlas connection and tenant-database operations without
printing credentials:

```powershell
npm run db:verify
```

The command pings the platform database, creates a uniquely named temporary
tenant database, writes and reads settings, creates the tenant indexes, and
drops only that temporary database. It reports sanitized error categories and
never prints the URI. A successful result verifies connectivity and database
permissions; it does not replace end-to-end testing of every application flow.

The live endpoint provides a non-mutating check:

```text
http://localhost:3000/api/health
```

It reports HTTP 200 only after a real MongoDB ping succeeds. It does not expose
the URI or raw driver error text.
