# Project Progress Board

A private project and task management web app built with HTML, CSS, JavaScript, Firebase Authentication, and Cloud Firestore.

## Features

- Email/password sign up, sign in, and logout
- Private projects for each authenticated user
- Project CRUD: create, view, update, delete
- Task CRUD: create, view, update, delete
- Move tasks between **To Do**, **In Progress**, and **Completed**
- Firestore Security Rules restrict every user's data to their own UID
- Responsive dashboard design

## 1. Create Firebase project (Spark/free plan)

1. Open https://console.firebase.google.com/ and create a project.
2. Keep the plan on **Spark (free)**. Do not enable billing or upgrade.
3. In Project settings → General → Your apps, add a Web app.
4. Copy the Firebase configuration object.
5. In `app.js`, replace the placeholder values inside `firebaseConfig` with your real config.

## 2. Enable Authentication

1. Firebase Console → Build → Authentication → Get started.
2. Open Sign-in method.
3. Enable **Email/Password** and save.

## 3. Create Firestore database

1. Firebase Console → Build → Firestore Database → Create database.
2. Choose production mode.
3. Select a region and create the database.
4. Open the Rules tab and publish the contents of `firestore.rules`.

The app stores data at:
`users/{uid}/projects/{projectId}/tasks/{taskId}`

## 4. Run locally

Because this uses JavaScript modules, run it through a local web server (not by double-clicking `index.html`).

For example, with VS Code install the **Live Server** extension, right-click `index.html`, and choose **Open with Live Server**.

Or use Python from this folder:
`python -m http.server 5500`
Then open `http://localhost:5500`.

## 5. Deploy to Vercel

1. Create a public GitHub repository and upload all files in this folder.
2. Sign in at https://vercel.com/ using GitHub.
3. Import the repository.
4. Framework preset: **Other**. Build command: leave blank. Output directory: `.` (root).
5. Deploy. Your live URL will be shown by Vercel.

## 6. Give instructor Viewer access

After deployment/submission, Firebase Console → Project settings → Users and permissions → Add member. Enter the instructor's actual email address and select **Viewer**. The assignment notice shows `theibrarbashir` without a complete email address, so confirm the full address before adding.

## Important

- Never publish private service-account keys. This app uses the Firebase web config, which is intended for client apps; Firestore Security Rules protect user data.
- Test by creating two separate accounts. Each account should see only its own projects and tasks.
- Project deletion removes its tasks first, then the project document.
- Use only Firebase Spark/free plan as required by the assignment.
