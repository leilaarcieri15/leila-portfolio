# Leila Arcieri — The Studio
## GitHub Pages + Cloudflare gallery · Setup and editing guide

**What is included:** an editable HTML/CSS/JavaScript portfolio, all three studio images, six original PDF booklets and 28 booklet page images, an eight-book interactive shelf, painter, PNG download, cat sound, lamp toggle, background-music placeholder and a shared, moderated visitor gallery.

The website itself has no build step or paid website builder. GitHub Pages hosts the static portfolio. Cloudflare Workers and D1 provide the gallery API and persistent artwork storage. Both have free usage tiers; stay within the quotas and avoid enabling paid services unless desired. The live ChatGPT-hosted version is separate and remains private. Artwork does not automatically migrate between separate hosts.

### 1. Publish the portfolio on GitHub Pages

1. Make or sign in to a GitHub account at https://github.com. Create a repository named e.g. `leila-portfolio` (public for GitHub Free Pages). Review the images and PDFs for any private information before making them public.
2. Download and extract the ZIP. Open the extracted directory. The root must contain `docs/`, `backend/` and `README.md`.
3. Upload the entire extracted contents (including hidden files) to the new repository. You can use GitHub Desktop (https://desktop.github.com/) or the Git command line. With Git installed, in the extracted directory run:
   ```sh
   git init
   git add .
   git commit -m "Initial studio portfolio"
   git branch -M main
   git remote add origin https://github.com/YOUR-USERNAME/leila-portfolio.git
   git push -u origin main
   ```
   Use your own GitHub username and repository name instead of the examples. Complete GitHub sign-in when prompted.
4. In GitHub, open the repository → Settings → Pages. Under Build and deployment choose Deploy from a branch; select main and /docs; click Save. Wait for the deployment URL.
5. Open the website (usually https://YOUR-USERNAME.github.io/leila-portfolio/). The portfolio, painting activity and download work immediately. The shared gallery needs step 2 below.

Official docs: https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site

### 2. Connect the shared gallery (one-time Cloudflare setup)

You will need a free Cloudflare account, Node.js (current LTS from https://nodejs.org/), and a terminal on a computer. Install Node.js, then open Terminal (Mac) or PowerShell (Windows) within the extracted repository and follow these steps.

1. Go into the backend directory and sign in:
   ```sh
   cd backend
   npx wrangler@4 login
   npx wrangler@4 d1 create leila-atelier-gallery
   ```
2. Cloudflare prints a database ID. Open `backend/wrangler.toml` and replace REPLACE-WITH-DATABASE-ID with that ID. Replace YOUR-GITHUB-USERNAME.github.io with your real website origin. The origin is just https://your-username.github.io — no repository folder or trailing slash. If you use a custom domain later, update the origin.
3. Create the database table and deploy the worker:
   ```sh
   npx wrangler@4 d1 execute leila-atelier-gallery --remote --file=./schema.sql
   npx wrangler@4 deploy
   npx wrangler@4 secret put ADMIN_KEY
   ```
   Run the SQL once on a new database, not for routine changes. When the secret command asks for a value, choose a strong unique passphrase (at least 20 random characters); do not store it in the repository or share publicly. Save it privately in a password manager. Wrangler may prompt you to create a workers.dev subdomain. Do not sign up for paid features.
4. Copy the deployed HTTPS Worker URL printed by Wrangler (for example https://leila-arcieri-gallery.YOUR-SUBDOMAIN.workers.dev). Edit `docs/gallery-config.js` to set the URL:
   ```js
   window.GALLERY_CONFIG = { apiBase: "https://YOUR-ACTUAL-WORKER-URL", mode: "portable" };
   ```
5. Commit the edited `docs/gallery-config.js` and `backend/wrangler.toml` to GitHub. Wait for Pages to redeploy.
6. Test: draw a line on the easel, click Submit to the gallery, enter a title and nickname, consent, and submit. The artwork will not appear publicly yet. Open Gallery → Gallery administration, enter the secret passphrase, approve the painting, then refresh the gallery. It should appear. Test Remove on your own test painting if desired.

The Worker checks the server-side passphrase for every moderation action; only approved artwork is returned to public visitors. Images are stored as bounded JPEGs in D1. Submission consent is required; use a nickname instead of personal information. There are per-hour and overall gallery limits to control abuse. Review the Cloudflare dashboard regularly for use and quota alerts. GitHub Pages by itself cannot store shared artwork.

Official docs: https://developers.cloudflare.com/d1/cli-commands/ and https://developers.cloudflare.com/workers/wrangler/commands/workers/

### 3. Editing the site after publication
Use GitHub's file editor for small changes or edit on your computer and upload/commit. GitHub automatically republishes front-end changes on main; you rarely need to redeploy Cloudflare.

| What to change | File |
| --- | --- |
| Home welcome text, button labels, section headings | docs/index.html |
| Colours, fonts, spacing, mobile styling | docs/style.css (palette is at the top) |
| Book titles, PDF links, page-image lists and music source | docs/portfolio.js |
| Bookshelf click positions, lamp, cat, painting controls | docs/studio.js |
| Gallery form and moderation UI | docs/gallery.js, docs/index.html, docs/style.css |
| Gallery service URL | docs/gallery-config.js |
| Gallery server logic or limits | backend/worker.mjs |
| Gallery database connection and website origin | backend/wrangler.toml |
| Background images | docs/assets/ |
| Original PDFs and displayed booklet pages | docs/books/ |

**Small edit directly on GitHub:** Navigate to a file, click the pencil/edit button, make your change, select Commit changes, add a short message, and commit to main. Check the Actions/Pages deployment before refreshing the site. Use the repository's History to inspect or revert edits.

**Edit locally:** Clone your repository or open the downloaded project in VS Code (https://code.visualstudio.com/). Make changes, start a local web server from docs/ with `python -m http.server 8000` if Python is installed, and open http://localhost:8000. Gallery requests are restricted to your deployed site origin by default, so test gallery changes on the published site. Commit and push using GitHub Desktop or:
```sh
git add docs
git commit -m "Update portfolio"
git push
```
If you change backend/worker.mjs or backend/wrangler.toml, first test changes and then run `npx wrangler@4 deploy` from backend/. Do not recreate the database or rerun the schema on normal edits. The gallery retains stored art across Worker updates.

### 4. Add the two upcoming project booklets
The fourth (Detailed Drawings) and fifth (O'Neil Residence) are already set up with Coming soon states. To add a booklet:
1. Create a folder in docs/books/ called details or oneil, as appropriate.
2. Save the PDF as booklet.pdf. Export each page as JPG, PNG or WebP, e.g. page-01.webp, page-02.webp.
3. In docs/portfolio.js locate its entry, and replace the empty pages array and null pdf with the new paths:
   ```js
   "pages": ["books/details/page-01.webp", "books/details/page-02.webp"],
   "pdf": "books/details/booklet.pdf"
   ```
   Adjust the number and names of pages. These paths are relative to docs/index.html. The book automatically becomes readable when page paths are present.
4. Commit and push the folder and the edited portfolio.js together. Try opening the book and advancing through each page.
To change a completed project, replace its PDF and page assets; update the array to match the number of pages.

### 5. Add your own music
Place an original or licensed-for-web music file in docs/assets/ (e.g. studio-music.mp3). In docs/portfolio.js change `"music": null` to `"music": "assets/studio-music.mp3"`. Commit both files. The top-right Music button starts and stops a quiet loop; browsers require visitors to initiate playback.

### 6. Manage visitor artwork
- Visitors create their painting, download it as a PNG, or submit it with a title and optional nickname.
- Open Gallery → Gallery administration. On the GitHub version enter the passphrase you set in Cloudflare. The live ChatGPT-hosted version uses authorized sign-in instead.
- Review pending art, approve appropriate submissions or remove artwork. Removal is permanent. Approved work is visible only to those who can open the gallery; public Pages visitors can browse approved items.
- If access is lost, set a new passphrase using `npx wrangler@4 secret put ADMIN_KEY` inside backend/. Never hardcode it in site or JavaScript files.

### Troubleshooting
- Blank site: confirm docs/index.html exists and Pages publishes main /docs.
- Missing PDF or picture: verify uppercase/lowercase filenames and relative paths match exactly.
- Gallery unavailable: check the Worker is published, the exact URL is in gallery-config.js, ALLOWED_ORIGIN matches your website origin and the D1 binding is DB.
- Passphrase rejected: reset ADMIN_KEY in Cloudflare; do not edit the front-end to bypass authorization.
- Old changes still showing: check the latest deployment in GitHub Actions/Pages, then refresh the page.
- Exported paintings are PNG downloads; submitted gallery paintings are separately stored as compressed JPEG previews.

Keep a backup of your repository and database before major changes.
