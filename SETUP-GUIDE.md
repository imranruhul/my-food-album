# My Food Album · আমার খাবারের অ্যালবাম: setup guide

Written for someone who is not a developer. Everything here runs on your own computer; nothing is public until you deploy.

## Where things are

| What | Where |
|---|---|
| The website | `C:\Users\alimr\Projects\my-food-plate` |
| Node.js (the program that runs it) | `C:\Users\alimr\Projects\tools\node-v24.22.3-win-x64` (portable, not installed system-wide) |
| Your briefs and copies of these guides | `D:\OneDrive\Website_Social_Media\My_Food_Album` |

The website folder is outside OneDrive on purpose: it holds over 100,000 helper files that OneDrive should not sync. It is **not backed up**. See "Back up the code" below.

## Run the site on your computer

1. Open the folder `C:\Users\alimr\Projects\my-food-plate`.
2. Double-click **`start-site.cmd`**. A black window opens and, after about 15 seconds, prints a line like `Local: http://localhost:3000`.
3. Open that address in your browser. If port 3000 is busy, the window shows a different number (for example 3001); use the one it shows.
4. To stop the site, close the black window.

To see it on your phone, connect the phone to the same Wi-Fi and open the `Network:` address the window prints (for example `http://192.168.0.106:3000`).

### Starts by itself after a restart

A shortcut named "My Food Album (start both sites)" in the Windows Startup folder runs **`start-both.cmd`** each time you sign in. It starts the real site (port 3000) and the all-countries test version (port 3002) in two minimized windows on the taskbar, about 20 seconds after sign-in. Double-click `start-both.cmd` to start them by hand; a site that is already running is left alone. To stop it starting by itself, delete that shortcut (press Win+R, type `shell:startup`, press Enter).

On a phone, the number address (for example `http://192.168.0.108:3000`) can change after a restart, because the router hands out addresses. The launcher window prints today's address. iPhones and newer Android phones can also use the computer's name, which does not change: `http://DESKTOP-5TOFDFO.local:3000`.

### The all-countries test version (port 3002)

Double-click **`start-all-countries.cmd`** in the same folder. It shows every hidden country switched on, so you can test country albums before their photos are finished. Each time it starts, it refreshes a separate copy in `C:\Users\alimr\Projects\my-food-plate-all-countries` from this folder, so it always has your latest changes, and it never changes the real site. The window prints two addresses: `http://localhost:3002` for this computer and a `Phone:` address for a phone on the same Wi-Fi. Both versions can run at once. Close the window to stop it.

Ticks and names are saved in each browser separately, and separately for the real site and the test version.

## Edit the food catalog (no code needed)

The catalog is two kinds of plain-text file in the `catalog` folder. Open them with Notepad.

- `catalog\categories.json`: the categories and the subcategory filter names.
- `catalog\dishes\bangladeshi.json` (and one file per country): one record per dish.
- `catalog\districts.json`: the places on the local-food map.

After saving a change, close the black window and double-click `start-site.cmd` again. If you made a mistake (a missing comma, a dish id used twice, an unknown category), the window stops and tells you which dish has the problem.

**Approve a dish.** Each dish has:

```json
"review": { "status": "needs_review", ... }
```

Change `needs_review` to `reviewed` once you are happy with its names, spelling, description and associations. Only reviewed dishes appear on the live site.

**Add a dish.** Copy an existing record, give it a new `id` (lowercase letters, digits and hyphens only; never change an id later, because saved plates refer to it), and fill in the fields. List every category it belongs to in `categories`. A dish is always one record, however many categories it is in.

**Add a category.** Add an entry to `categories.json` with `"status": "published"`. It appears on the site automatically once at least one publishable dish lists it. No code changes are needed.

**Switch a country on (when its photos are complete).** Ten countries are in the catalog: Bangladeshi plus Thai, Japanese, Indian, Italian, Turkish, Chinese, Korean, American and British. Each one in `catalog\categories.json` has a `"status"`:

- `"hidden"`: the country and all its dishes stay off the site. All nine foreign countries start like this.
- `"published"`: the country gets its own album ("থাই খাবার") in the chooser, picker and results, and its own section with flag and ratio ("থাই ৩/২৫") in "আমি যেসব খাবার খেয়েছি".

To switch one on, change its `"hidden"` to `"published"`, save, and restart the site. If even one of its dishes has no photo, the black window stops and lists the missing ones by number; import those photos, or set it back to `"hidden"`. That way a country's total never counts too few dishes.

**Add a country.** In `categories.json`, add a category with `"kind": "cuisine"`, `"status": "hidden"`, a `"country"` code and a `"short"` name such as `"থাই"` (copy the Thai entry). Add its dishes in a new file in `catalog\dishes\`, each with the next free `"photoNo"`. Flags, colours and landmark drawings exist for `bd`, `th`, `jp`, `in`, `it`, `tr`, `cn`, `kr`, `us` and `gb`. Any other country still works, without a flag or landmark; ask for them to be drawn.

**Everyday dishes.** Dishes such as rice, dal, ruti and tea are in the group `"everyday"` instead of `"bangladeshi"`. They appear in আজকের স্পেশাল, পার্টি, ট্রিট and the favourites album, but count in no album. To move a dish into or out of the Bangladeshi album, swap `"everyday"` and `"bangladeshi"` in its `categories`.

**The local-food map album (আঞ্চলিক খাবার).** A dish is in it when its `categories` include `"local"` and it has a `"district"`, for example `"district": "natore"`. The districts and their map positions are in `catalog\districts.json`. To add a place, copy an entry there and set its `lat` and `lon` (any map site shows them). If a district is unknown or missing, the black window says which dish has the problem.

**Drawn stand-ins.** A category with `"standIns": true` (Bangladeshi and local food) shows a simple drawn picture for a dish whose photo is not in yet, instead of stopping the site.

**Photo numbers.** Every dish has a permanent `"photoNo"`, the number in `DISH-PHOTO-PROMPTS.md`. Never change it. A new dish takes the next free number (366 at present). Adding dishes or countries never renumbers anything.

**See a hidden country before switching it on.** Run `npm run country-samples` (in a command window, as under "Check that everything still works"). It saves pictures of every hidden country's album to `.data\samples\countries`, using simple drawn stand-ins where photos are missing, and leaves the site itself unchanged.

**Your profile ("Made by Imran Ruhul").** Edit `catalog\profile.json`: `about` (a short text in Bangla and English), `photo` (a file you put in the `public` folder) and `links`.

**Add or replace dish photos (the easy way).** Save the photo in its country's folder inside `D:\OneDrive\Website_Social_Media\My_Food_Album\ChatGPT_images` (for example `bangladeshi-food` or `thai-food`), named by the dish id (for example `kacchi-biryani.png`) or its number in `DISH-PHOTO-PROMPTS.md` (for example `220.png`). The photo should be square, taken from straight above, with the whole plate or bowl visible on a plain background. Then open a command window in the website folder (see "Check that everything still works" below) and run `npm run import-photos` for Bangladeshi photos, or `npm run import-photos -- "D:\OneDrive\Website_Social_Media\My_Food_Album\ChatGPT_images\thai-food"` for another country's folder. It crops, resizes and connects every photo in that folder, and tells you about any file it could not match. `DISH-PHOTO-PROMPTS.md` has a ready prompt for each dish; `npm run photo-prompts` rewrites that list after you add dishes.

**Replace a picture by hand.** Put your licensed image in `public\dishes\` (a square overhead image, about 400 × 400 pixels, as JPEG, PNG or WebP; it is cropped to a circle automatically), set `image.asset` to its path, for example `dishes/kacchi-biryani.jpg`, delete the `placeholderRecipe` line, and update `rights` (`status`, `source`, `license`, `productionImageNeeded: false`).

**Preview mode.** The file `.env.local` has `CATALOG_INCLUDE_UNREVIEWED=true`, which shows unreviewed dishes with a "draft" banner. Set it to `false` to see exactly what the live site would show.

## Check that everything still works

Open the website folder, click the address bar of the File Explorer window, type `cmd` and press Enter. In the window that opens, run these two lines:

```
set "PATH=C:\Users\alimr\Projects\tools\node-v24.22.3-win-x64;%PATH%"
npm test
```

You should see `136 passed` (and some "skipped": those are the country sample pictures, which run only through `npm run country-samples`). The tests cover dish counts, the "আরও Xটি পদ" number, category completion, the overall score, each country's ratio, pages with all ten countries, title rules, search spellings, consent, link closing and expiry. They also write sample images to `.data\samples` that you can open and look at.

## Back up the code

Simplest: every so often, copy the whole `my-food-plate` folder **except** `node_modules` and `.next` to a USB drive or into OneDrive as a zip. Those two folders are rebuilt automatically (`npm install`, then start the site).

Better, when you work with a developer: put the folder in a private GitHub repository.

## Going live (needs your decisions and accounts)

I have not deployed anything, registered or configured the domain, or created any account. Going live needs three things that cost money or need accounts, so they are your call:

1. **A host that runs a Node.js app** (version 20 or newer). Any host that can run `npm run build` and then `npm start` works: a small VPS, Railway, Render, Fly.io, and similar.
2. **A PostgreSQL database.** Many hosts include one. You get a "connection string" that starts with `postgres://`.
3. **S3-compatible storage** for the generated preview images: Cloudflare R2, Backblaze B2, AWS S3, or similar.

Then set these settings ("environment variables") on the host. This is the only difference between your computer and production:

| Setting | Value |
|---|---|
| `SITE_URL` | `https://myfoodalbum.com` |
| `CATALOG_INCLUDE_UNREVIEWED` | `false` |
| `DATABASE_URL` | the PostgreSQL connection string |
| `S3_BUCKET` | the bucket name |
| `S3_ENDPOINT` | the storage service's endpoint address (not needed for AWS itself) |
| `S3_REGION` | the region, or `auto` for Cloudflare R2 |
| `S3_ACCESS_KEY_ID`, `S3_SECRET_ACCESS_KEY` | the storage keys (keep these secret) |
| `NEXT_PUBLIC_RESULT_DAYS` | `90` (days a public link lives) |
| `NEXT_PUBLIC_FB_APP_ID` | your Facebook app id, if you create one (optional) |

The database table is created automatically the first time the site starts.

Finally, point the `myfoodalbum.com` domain at the host (the host's own instructions cover this), and test one shared link in Meta's Sharing Debugger: https://developers.facebook.com/tools/debug/

Tell whoever deploys it: the server draws images using the files in `assets/fonts` and `public/dishes`, so those folders must be part of the deployment (they are produced by `npm run build`).
