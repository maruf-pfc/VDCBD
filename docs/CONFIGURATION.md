# Configuration

Use environment variables; do not commit real secrets.

## Backend

See `server/.env.example` for database, JWT, Cloudinary, SSLCommerz, Google OAuth, Gemini, WhatsApp, CORS, and admin seed settings.

Required in production:

- `ConnectionStrings__DefaultConnection`
- `Jwt__Key` (32+ bytes, not placeholder)
- `Jwt__Issuer`
- `Jwt__Audience`
- `Cloudinary__CloudName`
- `Cloudinary__ApiKey`
- `Cloudinary__ApiSecret`
- `SSLCommerz__StoreId`
- `SSLCommerz__StorePassword`
- `Frontend__BaseUrl`
- `Backend__BaseUrl`
- `Authentication__Google__ClientId` if Google login is enabled
- `Admin__Email`
- `Admin__Password`

## Frontend

See `client/.env.example`.

- `NEXT_PUBLIC_SITE_URL`
- `NEXT_PUBLIC_API_URL`
- `NEXT_PUBLIC_LOCAL_API_URL`
- `GEMINI_API_KEY` for the server-side Next route
- `WEB3FORMS_ACCESS_KEY`
