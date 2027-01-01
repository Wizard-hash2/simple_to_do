# RuralAI Workspace

A private, general-purpose to-do list for the ATF warm-up. Create and rename lists, add and edit tasks, complete or reopen them, and confirm deletions. Each list shows its open count. On phones, open the menu to switch lists or sign out.

[Open RuralAI Workspace](https://ruralai-workspace.vercel.app) · [GitHub repository](https://github.com/Wizard-hash2/simple_to_do) · [Judge setup and demo](SUBMISSION.md)

YOUTUBE VIDEO (https://youtu.be/oA1fC74C-Zs)

Here is demo credentials:
Email: ruralai-judge-4c13ddfea4@example.com

Password: qMWoGV22n6FE2Vqtx6jhqNYDMXwcaA9!

## First sign-in and appearance

1. Register with an email you control and a password of at least eight characters. Check your inbox and spam folder. Open the Firebase verification link and choose **Complete verification** if prompted. Firebase reports expired or invalid codes on its hosted page.
2. Return to the app and choose **Check verification**. This reloads the account and requests a fresh ID token. If the message is missing, check spam and use **Resend verification email**. There is a 60-second cooldown between requests on this browser. Firebase also enforces its own limits.
3. Accounts created before this change keep their data. Unverified users can sign in and request a link but cannot open lists until verification succeeds. A verified account opens directly on sign-in.
4. Select the moon or sun beside the logo to switch themes. The app follows the device setting until you choose one, then remembers your choice locally.

## Technology and hosting

- React, TypeScript, Vite and Tailwind CSS provide the responsive interface. DM Sans is served locally.
- Firebase Authentication manages email and password accounts. The browser persists the session on the current device until sign-out or invalidation. Passwords go to Firebase Auth and are never written to Firestore.
- Cloud Firestore Standard stores private lists and tasks. [Firestore Security Rules](firestore.rules) authorize each document request. The app uses the Firebase web SDK with user permissions only.
- The dedicated Firebase project uses the Spark plan. Vercel Hobby serves the sign-in page over public HTTPS. [vercel.json](vercel.json) specifies the routing fallback, allowed network destinations and browser security headers.

## Run locally with emulators

Use Node.js 24, npm, Firebase CLI 16 and Java 25. Install the tools from trusted sources and check that `firebase` and `java` are on your PATH. The emulators run on loopback, using a demo project and temporary data. No Google account, billing or hosted project is needed for these tests.

1. Run `npm ci`. If the CLI is missing, install it with `npm install -g firebase-tools@16`.
2. Run `npm run emulators` to start the Auth and Firestore emulators. Keep this terminal open.
3. In a second terminal, run `npm run dev:local` and open the printed URL. Create a fictional account. Open the verification link printed by the Auth emulator in the first terminal, then click **Check verification** and create a list. Use test passwords only.
4. Stop both commands with Ctrl+C before running the automated tests, which start their own emulators.

## Run against an approved Firebase project

For this workspace, use the existing dedicated project and its private local configuration. Do not re-create it. To set up a new, independent installation:

1. Select an approved Firebase Spark project, register a web app and enable **Authentication → Email/Password**. Use the default Firestore Standard database in production mode, with access denied initially.
2. Review [firestore.rules](firestore.rules) and publish them to the intended database before using the app. If using the CLI, check the project ID first, then run `firebase deploy --only firestore:rules --project YOUR_PROJECT_ID`. This replaces the target database's rules.
3. Copy `.env.example` to `.env.local`. From the web app's SDK configuration, use `apiKey` for `VITE_FIREBASE_API_KEY`, `projectId` for `VITE_FIREBASE_PROJECT_ID` and `appId` for `VITE_FIREBASE_APP_ID`. Restart Vite after changes. The Firebase web configuration is public at build time. Never use admin keys, service-account credentials or passwords in Vite variables.
4. Run `npm run dev`. This mode reads and writes **live Firebase data**. If configuration is missing, the sign-in form stays disabled. For a local production check use `npm run build` followed by `npm run preview`.

## Security and code map

- [Firebase initialization](src/firebase.ts) connects to local emulators only in emulator mode. [Session routing](src/main.tsx) redirects signed-out visits to `/login` and resets the workspace when the account changes. [Auth](src/Auth.tsx) handles registration, sign-in and validation.
- [Data access](src/api.ts) uses `users/{uid}/lists/{listId}` and its `tasks/{taskId}` subcollection. Rules require both a matching authenticated UID and a signed `email_verified` claim equal to true. They also validate field names, types, lengths, creation timestamps and task parents. No URL parameter grants access.
- [Workspace](src/Workspace.tsx) derives counts from the tasks and displays changes after writes succeed. List deletion batches the current child tasks and list document together. [Dialogs](src/Dialog.tsx) use native modal focus handling.

## Verification

| Command | Coverage |
| --- | --- |
| `npm run lint` | ESLint on source and tests |
| `npm run typecheck` | Strict TypeScript |
| `npm test` | Firebase emulators with two accounts, anonymous and unverified access, token refresh, cross-user queries and changes, validation and owner operations |
| `npm run test:browser` | Local Chrome with Firebase emulators, registration, verification, resend cooldown, light and dark themes, login, reload, CRUD, counts, multiple browser contexts, mobile and desktop. Screenshots go to ignored `test-results/`. |
| `npm run build` | Type-check and build to `dist/` |

For Playwright Chromium instead of installed Chrome, run `npx playwright install chromium`, then `BROWSER_CHANNEL=chromium npm run test:browser`.

### Hosted isolation test

Use two separate, email-verified QA accounts on the approved project. Keep the judge account separate. Provide the project ID again as `TEST_TARGET_PROJECT_ID` in a private, ignored `.env.qa.local` alongside `TEST_EMAIL_A`, `TEST_PASSWORD_A`, `TEST_EMAIL_B` and `TEST_PASSWORD_B`. Use restrictive file permissions. Run `npm run test:hosted` only after checking the target. It signs in to the live service, creates temporary test documents, verifies anonymous and cross-account restrictions in both directions, and attempts to remove the test documents. An interrupted run can leave test data. Never commit or upload credential files.

## Coordinating app and rules releases

Keep the last working app revision, deployment ID and matching Firestore rules together. Confirm that the dedicated judge can sign in with a verified Firebase token before enforcing the new rules. Check for any live rules changes since the last release and preserve them. Publish only the reviewed Firestore rules and frontend to their existing projects. No migrations, data resets, new environment variables or per-user exceptions are required.

If the frontend needs rollback, use the saved Vercel production deployment. Firestore rules are independent. Keep verification enforcement in place unless the owner explicitly approves rolling back a security change. Recheck access with the judge account after recovery.

## Release and limitations

For updates, publish the reviewed source to GitHub and deploy the same revision to the dedicated Vercel project. The initial release uses the Vercel CLI. Pushing a commit alone does not release it. Set the three public web configuration values before building. Use `npm run build` and output directory `dist`. Verify a signed-out browser can reach the HTTPS site without a Vercel login and follow [the submission checklist](SUBMISSION.md).

- Cross-device changes appear on reload or when returning to an idle tab. Concurrent edits to a field use the last successful write. There is no offline queue.
- Names support 100 characters and tasks 500. This design loads all of one user's lists and tasks. It is intended for small personal workspaces. Avoid adding tasks from another device while deleting a list. Firestore does not cascade subcollection deletions and a concurrent addition could leave an unreachable document.
- [Firebase Spark](https://firebase.google.com/docs/projects/billing/firebase-pricing-plans) has [usage limits](https://firebase.google.com/docs/firestore/quotas). Check usage and sign-in before and during judging. Keep billing disconnected unless a plan change is separately approved.
