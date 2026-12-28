# Voyage — private trip gallery

Instagram-style feed for Pierre-Marc’s travel photos (Project Voyage). Built on the `voyage-gallery` branch; `main` remains the original portfolio site.

## Features

- Vertical feed of trip photos with optional caption, trip name, location, and date
- Upload via drag-and-drop or file picker (images resized in the browser before save)
- Photos stored in the app Postgres database; optional large static files in `public/__cursor/assets/` via Grok Build apps-storage
- Mobile-first layout with a warm voyage palette

## Develop

```bash
npm install
env -u DATABASE_URL npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Publish

Browsing is public when the app visibility is **Public** in Grok Build. **Add photo** / **Remove** require a signed-in **gallery owner**: set `GALLERY_OWNER_EMAIL` (App Secrets) to the Cursor account email you sign in with.

```bash
npm run build
```

After push, use `publish-app` from the Cursor cloud agent with `suggested_slug` `voyage-gallery` (or the live app name).