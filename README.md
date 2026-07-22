# BuildFlow Dashboard

A responsive React dashboard for a software house to manage Android applications, build links, developers, QA results and release stages.

## Architecture

- **Firebase Authentication:** email/password sign-in and password reset
- **Cloud Firestore:** stores users, app records, build metadata, URLs, QA notes and status history
- **Cloudinary:** stores optional application icons; direct APK upload is available only as an explicitly disabled advanced mode
- **Netlify Functions:** creates signed Cloudinary upload requests without exposing the Cloudinary API secret
- **Netlify:** hosts the React app and serverless signing function

Firebase does not store image or APK binary data in this version. Firestore stores only text values, IDs, metadata and URLs.

## Included features

- First registered account becomes the administrator
- Later accounts remain pending until approved
- Roles: Administrator, Developer, QA and Viewer
- Multiple Android applications with package name, icon and lead developer
- Application icon upload to Cloudinary or manual icon URL
- Debug/release build records with version name and version code
- External build-link support for App Distribution, Play testing, Drive or another approved provider
- Optional Cloudinary raw APK upload switch
- Developer name and email recorded on each build
- QA states: Pending, Testing, Passed and Failed
- Release stages: Development, QA, Release Ready, Released and Deprecated
- QA notes, tester name and review timestamp
- Responsive sidebar and light/dark themes
- Firestore rules and Netlify configuration

## Important Cloudinary APK limitation

Cloudinary rejects `.apk` files by default because they are executable packages. The dashboard therefore keeps direct APK upload disabled and uses secure build links by default.

Only enable direct APK upload after Cloudinary Support has approved APK delivery for your paid account:

```env
VITE_CLOUDINARY_APK_UPLOAD_ENABLED=true
CLOUDINARY_ALLOW_APK_UPLOAD=true
```

For normal use, keep both values false and paste a link from Firebase App Distribution, Google Play Internal Testing, Google Drive or another internal file provider.

## 1. Install

Requirements:

- Node.js 20 or newer
- npm
- Firebase project
- Cloudinary account for app icons
- Netlify account

```bash
npm install
cp .env.example .env
```

For normal UI development:

```bash
npm run dev
```

For testing Cloudinary uploads locally, install Netlify CLI and run the app through Netlify Dev so the serverless signing function is available:

```bash
npm install -g netlify-cli
netlify dev
```

## 2. Configure Firebase

### Register the web app

Create or select a Firebase project, register a Web app, then add these values to `.env` and Netlify:

```env
VITE_FIREBASE_API_KEY=...
VITE_FIREBASE_AUTH_DOMAIN=...
VITE_FIREBASE_PROJECT_ID=...
VITE_FIREBASE_MESSAGING_SENDER_ID=...
VITE_FIREBASE_APP_ID=...
```

There is no Firebase Storage bucket variable because Firebase Storage is not used.

### Enable authentication

Open Firebase Authentication and enable Email/Password.

### Create Firestore

Create Cloud Firestore and deploy the included rules:

```bash
npm install -g firebase-tools
firebase login
firebase use --add
firebase deploy --only firestore:rules
```

## 3. Create a Firebase Admin service account

The Netlify function verifies the Firebase ID token and checks that the uploader is an active administrator or developer.

1. Open Firebase project settings.
2. Open **Service accounts**.
3. Generate a private key.
4. Minify the downloaded JSON into one line.
5. Save it in Netlify as:

```env
FIREBASE_SERVICE_ACCOUNT_JSON={"type":"service_account",...}
```

Never add this value to a committed `.env` file, browser code or any `VITE_` variable.

## 4. Configure Cloudinary

Add these variables to Netlify under **Site configuration → Environment variables**:

```env
CLOUDINARY_CLOUD_NAME=your_cloud_name
CLOUDINARY_API_KEY=your_api_key
CLOUDINARY_API_SECRET=your_api_secret
CLOUDINARY_IMAGE_FOLDER=buildflow/app-icons
CLOUDINARY_BUILD_FOLDER=buildflow/builds
CLOUDINARY_ALLOW_APK_UPLOAD=false

VITE_CLOUDINARY_IMAGE_UPLOAD_ENABLED=true
VITE_CLOUDINARY_APK_UPLOAD_ENABLED=false
VITE_CLOUDINARY_SIGN_ENDPOINT=/.netlify/functions/cloudinary-sign
```

The API secret is used only inside `netlify/functions/cloudinary-sign.mjs`. It is never bundled into the React application.

## 5. Create the first administrator

The first account that registers becomes the active administrator. Register the intended administrator before publicly sharing the Netlify URL.

Later accounts are created as:

```text
role: developer
status: pending
```

The administrator activates users and assigns roles from the Team page.

## 6. Recommended workflow

### Administrator

1. Create each app in **Applications**.
2. Upload an icon to Cloudinary or paste an icon URL.
3. Add the package name and lead developer.
4. Approve developer and QA accounts.

### Developer

1. Open **Builds & QA**.
2. Select **Add build**.
3. Choose the app, version, version code and build type.
4. Paste a secure APK/distribution URL.
5. Add issue references and release notes.

### QA

1. Open the build link.
2. Test the build.
3. Open **QA review**.
4. Mark Pending, Testing, Passed or Failed.
5. Add devices, Android versions, evidence links and notes.

## 7. Deploy to Netlify

### Git deployment

1. Push the project to GitHub, GitLab or Bitbucket.
2. Import the repository in Netlify.
3. Netlify uses the included configuration:

```text
Build command: npm run build
Publish directory: dist
Functions directory: netlify/functions
Node version: 20
```

4. Add all Firebase, Cloudinary and Firebase Admin variables in Netlify.
5. Deploy.

### Manual deployment

A manual `dist` upload can host the UI, but Cloudinary upload signing requires the Netlify Function. Git-based Netlify deployment is recommended.

## 8. Firestore data structure

```text
system/bootstrap
  adminUid
  createdAt

users/{uid}
  name
  email
  role: admin | developer | qa | viewer
  status: pending | active | disabled
  createdAt
  updatedAt

apps/{appId}
  name
  packageName
  description
  color
  iconUrl
  iconPublicId
  leadDeveloperUid
  leadDeveloperName
  createdByUid
  createdByName
  createdAt
  updatedAt

builds/{buildId}
  appId
  appName
  versionName
  versionCode
  buildType: debug | release
  releaseStage
  sourceType: link | cloudinary
  downloadUrl
  cloudinaryPublicId
  cloudinaryResourceType
  cloudinaryVersion
  fileName
  fileSize
  releaseNotes
  issueRefs
  uploadedByUid
  uploadedByName
  uploadedByEmail
  qaStatus
  qaNotes
  testedByUid
  testedByName
  testedAt
  createdAt
  updatedAt
```

## 9. Security behavior

- Pending and disabled users can read only their own profile.
- Active users can read application and build records.
- Administrators manage apps, users and builds.
- Developers can add builds.
- QA users update only QA fields and release stage.
- The Cloudinary signing function verifies the Firebase ID token.
- The signing function checks the user document and role before generating a signature.
- The Cloudinary API secret never reaches the browser.
- External APK access is governed by the provider behind the stored URL.

## 10. Notes

- Deleting an app or build record does not automatically delete an associated Cloudinary asset.
- Keep APK links restricted to approved testers.
- Increase Android `versionCode` for every shared build.
- Never store keystores, signing passwords, Firebase service-account JSON or Cloudinary API secrets in Firestore or source control.
