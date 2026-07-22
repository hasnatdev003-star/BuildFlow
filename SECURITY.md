# Security notes

1. Never expose `CLOUDINARY_API_SECRET` in React code or a `VITE_` environment variable.
2. Never expose `FIREBASE_SERVICE_ACCOUNT_JSON` in browser code, Firestore or source control.
3. The Netlify signing function verifies the Firebase ID token and active user role before signing uploads.
4. Firebase web configuration is client configuration; Firestore Rules enforce database access.
5. Register the intended administrator before sharing the first deployment.
6. Review and test Firestore Rules before storing company data.
7. Treat external APK links as confidential and restrict access at the distribution provider.
8. Cloudinary APK upload is disabled by default because APK delivery requires account approval.
9. Disable departed employees in both the Team page and Firebase Authentication.
10. Rotate Cloudinary and Firebase Admin secrets immediately if they are exposed.
