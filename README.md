# Tech Unwind 2026 Football Championship

Tech Talent Academy's event site shows the teams, fixtures, match-day schedule, and event flyers. Players choose a team and register through a two-step form.

## Run locally

Open [index.html](index.html) with VS Code Live Server. You can also run `python3 -m http.server 8000` from the project folder and visit `http://localhost:8000/`. The site uses static HTML, CSS, and JavaScript and has no build step.

The scrolling trophy uses [assets/trophy.glb](assets/trophy.glb) on browsers with WebGL and access to the Three.js CDN. A local image of the same cup follows the scroll when the page is opened from disk or the 3D model is unavailable.

## Registration and Google Forms

[register.html](register.html) takes players through team selection and registration. **Back to Event** sits at the top right of the registration panel on both steps. The form sends the player's full name, WhatsApp number, email, role, team, preferred position, and optional note to Google Forms.

To connect a replacement form:

1. Publish a form with all seven questions. Use the same team and position options as the site, and keep the note optional.
2. Generate a pre-filled link with sample answers for every question. Copy the published `viewform` URL into `CONFIG.googleForm` and the seven `entry.` IDs into the matching keys in [config.js](config.js).
3. Submit a dummy registration from the site and confirm all values in the Google Form's **Responses** tab. This checks that Google recorded the submission.

## Update event details

Edit [config.js](config.js) to change the event details, teams, fixtures, and schedule. You can also open [admin.html](admin.html) locally. It saves draft changes in your browser. Use **Preview site** to review them, then **Publish** to download a replacement `config.js`. Keep `admin.html` and `admin.js` out of the public deployment because the admin editor has no login.

To preview the champion celebration, open `index.html?champion=FE` while the site is running locally.
