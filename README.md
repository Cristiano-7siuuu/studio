
# LoveLens - Deployment & Setup Guide

This app is ready to be hosted on **Netlify**, **Vercel**, or **GitHub Pages**. Because it uses Firebase as a cloud backend, your data will stay synced even after you move the code.

## 1. Setup your own Firebase Project
If you move this code away from Firebase Studio, you need to create your own Firebase project to keep the data:
1. Go to the [Firebase Console](https://console.firebase.google.com/).
2. Create a new project named "LoveLens".
3. Add a **Web App** to the project.
4. Copy the `firebaseConfig` object and paste it into `src/firebase/config.ts`.

## 2. Enable Services
In your Firebase Console, you **must** enable these two things:
- **Authentication**: Enable the "Anonymous" provider.
- **Firestore Database**: Create a database in "Production Mode" and copy the contents of `firestore.rules` from this project into the "Rules" tab in the Firebase Console.

## 3. Hosting on Netlify
1. Connect your GitHub repository to Netlify.
2. Set the build command to: `npm run build`
3. Set the publish directory to: `.next`
4. **Important**: Since this is a Next.js app, using the Netlify Next.js Runtime is recommended.

## 4. How to Access Your Data (The Easy Way)
Once hosted (e.g., `https://your-app.netlify.app`):
1. **The Admin Page**: You do NOT need to check the Firebase console. Just go to `https://your-app.netlify.app/admin`.
2. **Unlock Console**: Click the **"Unlock Console"** button. This creates your secure session and links you to your database.
3. **Live Sync**: Every 10 seconds, new photos and GPS coordinates will appear here automatically.

## 5. Security & Accuracy
- **Cross-Device**: Works on iPhone, Android, and Desktop browsers.
- **Network Independence**: Works across WiFi, 4G, and 5G because it uses the Cloud.
- **10m Precision**: Geolocation is optimized for the highest possible sensor accuracy (10-meter target).
- **Hidden Admin**: Only you know the `/admin` path. It is not visible to regular users.
