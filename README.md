# My Food Album · আমার খাবারের অ্যালবাম

My Food Album is a website, in Bangla and English, where people pick the dishes they have eaten, see their food plate and album score, and share a picture of it. It is a Next.js (Node.js) app. Everything needed to run it is in this repository: the code, the food catalog and the 365 dish photos.

- **Run it on the PC it was built on:** double-click `start-site.cmd`, then open the address it prints.
- **How to edit the catalog, test, back up and go live:** `SETUP-GUIDE.md`
- **What was tested, what is draft, decisions before launch:** `HANDOVER-REPORT.md`

## What is in this repository, and what is not

Included: all the code, the catalog (`catalog/`), the dish photos (`public/photos/`), the tests and the start scripts.

Left out on purpose, because they are rebuilt automatically or are private:

| Not in GitHub | Why |
|---|---|
| `node_modules/` | The packages the site uses. `npm install` downloads them again. |
| `.next/`, `src/generated/`, `public/dishes/`, `public/fonts/`, `assets/fonts/` | Made automatically each time the site starts or is built. |
| `.data/` | Plates published while testing on your computer. |
| `.env.local`, `.env` | Private settings and passwords. Never put these in GitHub. `.env.example` lists the setting names instead. |

## Run it on a computer (Windows)

On the PC it was built on, just double-click `start-site.cmd`.

On any other computer:

1. Install **Node.js** version 20 or newer (the "LTS" version from https://nodejs.org). The site was built with version 24.
2. Download this repository: on its GitHub page press **Code**, then **Download ZIP**, and unzip it. If Git is installed, you can instead run `git clone https://github.com/imranruhul/my-food-album.git`.
3. Open the folder, click the File Explorer address bar, type `cmd` and press Enter.
4. In the black window, run these two lines. The first one takes a few minutes, and only the first time:

   ```
   npm install
   npm run dev
   ```

5. Open **http://localhost:3000** in your browser. Close the black window to stop the site.

`start-site.cmd` works only on the original PC, because it points to the Node.js folder there (`C:\Users\alimr\Projects\tools\...`). On another computer, use the steps above, or change that path in the file.

To see unreviewed dishes with a "draft" banner while you work, make a file called `.env.local` in the folder with this one line, then start the site again:

```
CATALOG_INCLUDE_UNREVIEWED=true
```

## Edit the food catalog

All dishes, names, categories and photos are defined in `catalog/`: one file per country in `catalog/dishes/`, plus `categories.json`. A dish shows on the live site only when its `"status"` is `"reviewed"`. `SETUP-GUIDE.md` explains each field, how to switch a country on, and how to add photos with `npm run import-photos`.

After a change, check that everything still works with `npm test`.

To save a change to GitHub from the PC, run these three lines in the website folder, with your own short note in the quotes:

```
git add -A
git commit -m "Updated the dish catalog"
git push
```

## Put it on the internet (hosting)

Nothing is deployed yet. Going live needs three things, each from a service you sign up for:

1. **A host that runs a Node.js app**, version 20 or newer. Railway, Render, Fly.io or a small VPS all work. Most can connect straight to this GitHub repository and rebuild the site each time you push a change.
2. **A PostgreSQL database.** Many hosts include one. It gives you a "connection string" that starts with `postgres://`.
3. **S3-compatible storage** for the pictures people share: Cloudflare R2, Backblaze B2, AWS S3 or similar.

On the host, set these:

| Host setting | Value |
|---|---|
| Build command | `npm install && npm run build` |
| Start command | `npm start` |
| Node.js version | 20 or newer |

Then set these "environment variables" on the host. They are the only difference between your computer and the live site. `.env.example` has the same list.

| Variable | What to put |
|---|---|
| `SITE_URL` | The site's address, for example `https://myfoodalbum.com` |
| `CATALOG_INCLUDE_UNREVIEWED` | `false` (only reviewed dishes go live) |
| `DATABASE_URL` | The PostgreSQL connection string |
| `S3_BUCKET` | The storage bucket name |
| `S3_ENDPOINT` | The storage service's endpoint address (leave empty for AWS itself) |
| `S3_REGION` | The region, or `auto` for Cloudflare R2 |
| `S3_ACCESS_KEY_ID` | The storage access key (keep it secret) |
| `S3_SECRET_ACCESS_KEY` | The storage secret key (keep it secret) |
| `S3_FORCE_PATH_STYLE` | `true` only if your storage service asks for "path-style" addresses; otherwise leave it empty |
| `NEXT_PUBLIC_RESULT_DAYS` | `90` (how many days a shared link stays open) |
| `NEXT_PUBLIC_FB_APP_ID` | Your Facebook app id, if you make one (optional) |

The database table is created automatically the first time the site starts. Put passwords and keys only in the host's settings, never in a file in this repository.

Last, point your domain at the host (each host's own guide covers this) and test one shared link in Meta's Sharing Debugger: https://developers.facebook.com/tools/debug/

For whoever deploys it: the server draws share images with the files in `assets/fonts`, `public/dishes` and `public/photos`. `npm run build` makes the first two, and the deployment must keep all three.

## Map of the code

| Folder | What is in it |
|---|---|
| `catalog/` | The food catalog: the only place dish ids, names, categories and images are defined |
| `scripts/` | Checks the catalog, draws placeholder images, prepares fonts (runs automatically) |
| `src/lib/` | Catalog access, scoring and title rules, search, wording in both languages, browser storage |
| `src/lib/plate/` | The plate layout system and its painters (page, download) |
| `src/server/` | Database, object storage, server image painter, published plates, public page |
| `src/components/` | The screens |
| `src/app/` | Addresses of the site (`/`, `/plates`, `/make/…`, `/result/…`, `/rules`, `/p/…`) |
| `tests/` | Automated tests (`npm test`) |
