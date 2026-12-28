# Firebase FCM Setup

This project uses Firebase Cloud Messaging for Phase 10 notification delivery.
Firebase credentials must stay out of Git.

## Local Web App Config

Add Firebase web app config values to `.env.local`:

```env
NEXT_PUBLIC_FIREBASE_API_KEY=""
NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=""
NEXT_PUBLIC_FIREBASE_PROJECT_ID="your-firebase-project-id"
NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET=""
NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=""
NEXT_PUBLIC_FIREBASE_APP_ID=""
NEXT_PUBLIC_FIREBASE_VAPID_KEY=""
```

These values come from Firebase Console > Project settings > Your apps > Web
app config. They are public app identifiers, not service-account secrets.

## Server Credentials

FCM send credentials are server-only. Store them as Supabase Edge Function
secrets or deployment environment variables:

```env
FIREBASE_PROJECT_ID="your-firebase-project-id"
FIREBASE_CLIENT_EMAIL=""
FIREBASE_PRIVATE_KEY=""
```

Do not commit service-account JSON files. If a service-account JSON was placed
inside the repo root, rotate that key in Google Cloud IAM, delete the local file
after copying the values into a secure secret store, and keep the file ignored.

## Local Files

The following Firebase artifacts are ignored by Git and ESLint:

- `firebase.js`
- `*-firebase-adminsdk-*.json`
- `google-services.json`
- `GoogleService-Info.plist`
