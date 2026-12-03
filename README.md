# Portfolio website (HTML + Firebase)

## 1. Firebase setup (once), at console.firebase.google.com, project soof-1e218
1. Authentication > Sign-in method > enable Email/Password.
2. Authentication > Users > Add user (your email and a strong password). Copy the User UID.
3. Firestore Database > Create database (production mode).
4. Firestore > Rules: paste all of firestore.rules, replace PASTE_YOUR_USER_UID with your UID, then Publish.
   If this project already has other apps using Firestore, merge the rules instead of replacing them.

## 2. Upload
Upload everything in this folder (build/ and firestore.rules are not needed on the host) to
Netlify, Vercel, Cloudflare Pages, GitHub Pages, Firebase Hosting or similar.
Opening the files directly from your computer (file://) will not work; use a host.
Local test: python3 -m http.server 8000

## 3. First login
Open yoursite/admin.html. In Settings add your email, social links and main site address, then Save.

## Search engines
- Choose ONE main address and enter it in Settings. Other copies then point to it (canonical link).
- Admin > SEO & password > Download sitemap.xml, upload it to the main host.
- Add this line to robots.txt: Sitemap: https://your-main-address/sitemap.xml
- Submit the sitemap in Google Search Console.
- Admin edits appear through JavaScript. The text written inside the .html files stays as built,
  so some search and social preview bots will see the original text.
- 404.html assumes the site is at the root of the address, not in a subfolder.

## Before going live
Check the statistics are true, replace the sample projects, and review Privacy and Terms.
