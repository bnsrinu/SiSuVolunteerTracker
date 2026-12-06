// FILE: portal/config.js. Settings of the public web pages (GitHub Pages). Everything here is public:
// it is sent to every visitor's browser, so no secret may ever be put in this file.
// The only file you edit: where your SiSu server is.
// Supabase: https://<project-ref>.supabase.co/functions/v1/sisu-api
window.SISU_PORTAL = {
  // apiUrl: the server function the pages call (public actions only, such as certificate check).
  apiUrl: 'https://csebnueunfohtyzdsadi.supabase.co/functions/v1/sisu-api',
  // appName: the name in the header and footer. androidPackage: the app's id, for the Google Play link.
  appName: 'SiSu Volunteer Tracker',
  androidPackage: 'com.bavirisetty.sisu',
};
