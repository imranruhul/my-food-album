# My Food Album · আমার খাবারের অ্যালবাম: handover report

14 November 2026. The site runs locally and has been through the full journey at phone and desktop widths. Nothing has been deployed, no account was created, and the domain was not touched.

To run it: double-click `start-site.cmd` in `C:\Users\alimr\Projects\my-food-plate` (details in `SETUP-GUIDE.md`).

## Update 7: 30 more common dishes out of the Bangladeshi album (now 66)

You chose these 30 common dishes to leave the Bangladeshi album:
- **Street food and Iftar:** মিষ্টি দই, ঝালমুড়ি, চটপটি, ফুচকা, ভেলপুরি, পিঁয়াজু, বেগুনি, আলুর চপ, ছোলা ভুনা, জিলাপি, ডালপুরি
- **Sweets:** রসগোল্লা, সন্দেশ, সেমাই, পায়েস, ফিরনি, জর্দা
- **Home cooking:** রুই মাছের ঝোল, ইলিশ ভাজা, গরুর মাংস ভুনা, খাসির মাংস, মুরগির রোস্ট, মুরগির কোরমা, বেগুন ভর্তা, লাউ চিংড়ি
- **Others:** ভুনা খিচুড়ি, মোরগ পোলাও, বোরহানি, ভাপা পিঠা, চিতই পিঠা

Like the first 30, they moved to the `everyday` group. They count in no album but can still be picked for আজকের স্পেশাল, পার্টি, ট্রিট and Favourites, as you chose. Street food, wedding and sweets collections still include them.
- **মিষ্টি দই stays in the local-food map album at Bogura.** It no longer counts as Bangladeshi on "আমি যেসব খাবার খেয়েছি".
- **Copies of all 60 removed dishes** (their records and photos) are kept outside the website folder, in OneDrive under `Removed_dishes`. To put one back, change `"everyday"` to `"bangladeshi"` in its `categories`.
- **Sample plates updated:** the sample "Foods I have eaten" plate and the chooser picture now use dishes that are still in the album.
- **Checked:** the type check and 136 tests pass. Both sites answer at the PC and phone addresses: port 3000 is the real site, port 3002 the test copy with all countries.

## Update 6: foreign album design from ChatGPT, checked and touched up

You replaced `src\lib\plate\scene.ts` and `src\lib\plate\passport.ts` with ChatGPT's version. It brings a larger title, ornamental corners in each country's colours, a three-column grid for 4–9 dishes, and the Korean landmark at the bottom.
- **Checked:** the files only draw pictures. They read and send nothing. The local-food map album and the Bangladeshi pages are unchanged. The type check, the 136 tests and the 26 country picture checks pass.
- **Fixed two flaws:**
  - The new corner ornaments touched the explorer title at the bottom left, and the heading on the 1200×630 link preview. Both now start clear of the ornament.
  - The rule after the country name touched longer names such as "কোরিয়ান খাবার".
- **Pictures:** in OneDrive under `Sample_pictures_update6`.

## Update 5: a shorter Bangladeshi album and the local-food map album

This is visible on the site now. New dishes show a simple drawn picture until their photo is imported, as you chose.

- **Everyday dishes left the Bangladeshi album.** 30 dishes no longer count in "বাংলাদেশি …/…": plain rice, polao, chicken biryani, fried fish, chicken curry, egg curry and omelette, aloo and tomato bhorta, the bhajis, dal, greens, mixed vegetables, aloor dom, paratha, ruti, naan, luchi, singara, samosa, both teas, lassi, lemon sharbat, coconut water, sugarcane juice, laddu and kalojam. They are in a new group, `everyday`, which is not an album. They still appear in আজকের স্পেশাল, পার্টি, ট্রিট and the favourites album, and keep their photos and numbers. The 14 borderline dishes stayed, as in the proposal.
- **12 traditional dishes added to the Bangladeshi album** (numbers 331–342): ইলিশ পোলাও, কাচকি মাছের চচ্চড়ি, তেল কই, শোল মাছের ঝোল, চিংড়ি ভর্তা, কালোজিরা ভর্তা, শুঁটকি শিরা, মোরগ মুসাল্লাম, দুধ চিতই, খেজুর গুড়ের পায়েস, দই-চিড়া and কুমড়া ফুলের বড়া.
- **The new album "আঞ্চলিক খাবার" (41 dishes).** It shows a map of Bangladesh with its eight divisions. Each dish the person has eaten appears as a round photo pinned to its district, with its name and district under it when there is room. When photos crowd, they move apart and a thin line joins each one to its district dot. The album has its own place in the chooser, picker and results, with the score "৭/৪১".
  - 16 dishes were already in the catalog, for example কাচ্চি বিরিয়ানি (পুরান ঢাকা), মেজবানি মাংস (চট্টগ্রাম), মিষ্টি দই (বগুড়া) and চুইঝালের মাংস (খুলনা).
  - 25 are new (numbers 337, 340 and 343–365), for example মুক্তাগাছার মণ্ডা, নাটোরের কাঁচাগোল্লা, বাঁশের মুরগি (বান্দরবান) and সাত রঙের চা (শ্রীমঙ্গল).
  - Two small changes from the proposal: চিংড়ি মালাইকারি (already in the catalog) stands for Khulna's golda prawn, pinned at বাগেরহাট, and "খেজুর গুড়" became খেজুর গুড়ের পায়েস, pinned at যশোর, because plain jaggery is not a dish.
- **Counted in both albums, counted once overall.** Every local dish is also in the Bangladeshi album (now 96 dishes). The local album is not a country, so on "আমি যেসব খাবার খেয়েছি" each dish is still counted once, under Bangladesh.
- **The map** was drawn from the geoBoundaries division boundaries of Bangladesh (2015, CC0 public domain: free to use, no credit required). The data file is kept in `catalog\map\`. Districts and their map positions are in `catalog\districts.json`, which you can edit.
- **Stand-in pictures.** Bangladeshi and local-food dishes without a photo now show a simple drawn picture instead of stopping the site. The prompts for all 35 are in `DISH-PHOTO-PROMPTS.md`, numbers 331–365. Foreign countries keep the old strict rule.

**Checked:**
- `npm test`: 136 passed. The new checks cover:
  - everyday dishes no longer counting in the Bangladeshi album, and still appearing in Today's and Favourites
  - every district pin lying inside its own division on the map
  - every chosen local dish being shown, with none of them hidden
  - no two photos overlapping, even with all 41 dishes
  - the same picture for the same dishes
- Pictures were made at all four sizes with 0, 12 and all 41 dishes, in `.data\samples\local`; copies are in OneDrive under `Sample_pictures_update5`.
- In the browser at phone width: chooser, picker and results page all work, and nothing scrolls sideways.

**Not checked:** real photos for the 35 new dishes, real phones, and the production build.

**Needs your review:**
- the 35 new dish names, Bangla spellings and descriptions, and every district link
- the choice of which dishes count as "everyday"
- whether the square size should also show dish names under the photos (at present only the tall sizes have room)

## Update 4: nine countries, an on/off switch, and the country album look

Nothing new is visible on the site yet: every foreign country is switched off until you say its photos are complete. All of this was checked with drawn stand-in dishes in place of the missing photos.

- **Four new countries.** Chinese (28 dishes), Korean (28), American (28) and British (27), in `catalog\dishes\chinese.json` and its sister files, with their flags. The Chinese list mixes dishes from China with five Bangladeshi-Chinese restaurant favourites: chicken corn soup, chili chicken, cashew nut salad, beef chili onion and chicken vegetable.
- **Extra dishes for three drafts, as you agreed.** Thai +5 (now 25), Italian +3 (26), Japanese +3 (27). Indian (25) and Turkish (25) are unchanged.
- **No pork.** 25 of the new dishes are usually made with pork; they were drafted with chicken, beef or seafood and carry a `pork-substituted` flag. Examples: sweet and sour chicken, beef ribs, beef sausages in the full English breakfast and in toad in the hole, carbonara with beef bacon, tuna kimchi stew.
- **Shared origins.** 19 of the new dishes are flagged `origin-shared` (for example egg tarts, chow mein, kedgeree, Caesar salad, jjajangmyeon). No origin claims are made.
- **Photo numbers never change now.** Each dish has a permanent `photoNo`. Numbers 1–208 are exactly as before, and the new dishes are 209–330:
  - Thai 164–183 and 209–213
  - Italian 117–139 and 214–216
  - Japanese 140–163 and 217–219
  - Chinese 220–247
  - Korean 248–275
  - American 276–303
  - British 304–330
  - unchanged: Bangladeshi 1–91, Indian 92–116, Turkish 184–208
- **The on/off switch.** Each country in `catalog\categories.json` has `"status"`. `"hidden"` keeps the country and its dishes off the site; `"published"` shows it. All nine foreign countries are `"hidden"`. When you say a country's photos are complete, I change it to `"published"`. If a published country is missing even one photo, the site refuses to start and names the missing dishes, so a total like "থাই ৩/২৫" can never be too small.
- **Each country's own album page** (for example "থাই খাবার") follows your country images:
  - your heading "<নাম>-এর খাবারের অ্যালবাম" and the "আমি যেসব খাবার খেয়েছি" ribbon
  - the "FOOD PASSPORT" stamp at the top left and a score box at the top right (মোট স্কোর, ratio, percentage)
  - the flag beside "<দেশ> খাবার"
  - a line drawing of a landmark with trees either side
  - dish tiles with perforated stamp edges
  - a double frame and colours for that country
  - myfoodalbum.com at the bottom right

  The landmarks are Wat Arun, Mount Fuji with a torii gate, India Gate, the Colosseum, a domed mosque with minarets, the Great Wall, Big Ben with Parliament, the palace gate with Namsan Tower, and the Capitol.
- **"আমি যেসব খাবার খেয়েছি" with several countries** follows `food_passport-4`: countries side by side (two per row; three on the square picture when there are more than six; five on the link preview), each with its flag, short name, ratio ("থাই ৩/২৫") and a small landmark. When a country has more dishes than its space holds, its last tile shows "+N". The bottom line still gives the exact total not shown ("আরও Xটি পদ").
- **Unchanged.** The Bangladeshi album, Street Food, Wedding Feast and Sweets & Pitha keep their look and the "FOOD ALBUM" stamp. So does "আমি যেসব খাবার খেয়েছি" while it holds only Bangladeshi food. The thali look (`food_passport-3`) for Favourites, Special, Party and Treat is untouched. `food_passport-5` and `-6` (Bangladeshi pages) were not used, as you decided.
- **Not reproduced from your images:**
  - the detailed etched scenery (rivers, boats, mountains behind, cherry blossom, orchids, olive branches, palm leaves)
  - waving cloth flags; the flags are flat
  - paper texture
  - ornate filigree corners; there are simple diamonds instead
  - the second landmark some images show (Statue of Liberty and Mount Rushmore for America; one landmark per country)
  - the "FOOD PASSPORT" stamp on the link-preview size (1200 × 630), which has no room for it; that size never had the stamp
  - the Union Jack is slightly simplified: the thin red diagonals are centred rather than offset
- **New tool: `npm run country-samples`.** It makes sample pictures of the hidden countries' pages with drawn stand-in dishes, saves them to `.data\samples\countries`, and then puts the normal catalog back. It never changes what the site shows.
- **Checked:**
  - 124 automated tests pass (88 before). The new tests cover each country's own ratio and percentage (cut off, never rounded up), the total with ten countries (a dish counted once), shown plus hidden equal to the number selected at all four sizes, "+N" tiles that add up, no overlapping photos, a page with all 330 dishes selected, and readable colours for every country.
  - Server-made pictures at all four sizes for one foreign country (Thai), a page with all ten countries, and pages with too many dishes to fit, including all 330 dishes.
  - Bangla shaping in those pictures (স্কোর, ব্রিটিশ, ক্রাপাও, কোরিয়ান).
  - All nine country looks.
  - The flags, large and small.
  - In the browser at phone width, on a separate preview copy with the countries switched on: the chooser lists all ten country albums; the Thai picker, the Thai results page, the download picture (the browser's own painter, 223 KB) and the combined page all work; and the page does not scroll sideways.
- **Not checked:** real photos of a foreign dish (none exist yet); the production build and page-weight measurements; any device other than the built-in browser.
- **Needs your review:**
  - the 122 new and extra dishes (choice, Bangla spellings, descriptions)
  - the pork substitutions
  - the five Bangladeshi-Chinese dishes
  - the country colours and landmarks
  - whether the dish names under tiles (shown when tiles are large) should stay; your country images have none

## Update 3: draft dish lists for five more countries

- **Drafted:** Thai (20), Japanese (24), Indian (25), Italian (23), Turkish (25): 117 dishes in `catalog\dishes\thai.json` and its sister files, each with a Bangla name, an English name and a photo prompt. Prompts are in `DISH-PHOTO-PROMPTS.md`, numbered 92 to 208.
- **Nothing shows yet.** A drafted dish stays off the site until its photo is imported. (Replaced in Update 4: a country now stays off until its switch is set to "published".)
- **Choices I made, for your review.** Which dishes represent each country; Bangla spellings (transliterations); no pork dishes, and chicken or beef in dishes that often use pork (ramen, gyoza, pad kra pao); the Indian list leaves out dishes already in the Bangladeshi list (naan, samosa, lassi, jilapi and others), so they are not counted for India. 28 dishes that are also common in neighbouring cuisines (baklava, doner, butter chicken, satay and others) carry the `origin-shared` flag. Bangla descriptions are empty; the site does not show them.
- **Two new filter groups** were added for these cuisines: নুডলস-পাস্তা and স্যুপ-সালাদ.
- **Checked:** the catalog builds, 88 tests pass, the site still shows the 91 Bangladeshi dishes. Not checked: the look of a second country with real photos.

## Update 2: names on pictures, the "আমি যেসব খাবার খেয়েছি" plate, passport look

Based on the 15 "ইমরান-এর ফুড পাসপোর্ট" images in `ChatGPT_images\food-passport`.

- **Renamed during this update.** The product is now "আমার খাবারের অ্যালবাম" (English: "My Food Album") and the address on every page and picture is `myfoodalbum.com`. In the Bangla text the word প্লেট was replaced by অ্যালবাম everywhere, including the headline and the main button, which were fixed strings in the original brief. The domain was only written into the site; nothing was registered or configured. The code folder is still called `my-food-plate`.
- **Stamp.** Pages of local food (Bangladeshi and the three collections) are stamped "FOOD ALBUM". A page that includes another country's food is stamped "FOOD PASSPORT"; no such page can be made yet, since only Bangladeshi dishes exist.

- **Name in the heading.** Every plate picture is now headed "ইমরান-এর খাবারের অ্যালবাম" (English: "Imran's Food Album"), using the name typed on the results page. With no name it says "আমার খাবারের অ্যালবাম". The name box moved to the top of the results page. On a public Facebook card the name still appears only if the person ticks "show my name".
- **New top plate: "আমি যেসব খাবার খেয়েছি".** It is first in the chooser and is the sample on the homepage. The picture shows the total score ("মোট স্কোর ১২/৯১ · ১৩.১%") and one framed section per country with its flag and ratio ("বাংলাদেশি ১২/৯১"), with the dish photos in square tiles. It uses the same saved ticks as the category plates.
- **Passport look for scored plates.** This plate and the four category plates (Bangladeshi, Street Food, Wedding Feast, Sweets & Pitha) are drawn as a passport page: double maroon frame, "FOOD PASSPORT" stamp, green ribbon, score bar, dark wooden photo tiles. Favourites, Special, Party and Treat keep the thali look, matching your `food_passport-3` image.
- **Only Bangladesh has dishes so far.** Thai, Japanese and the others in your images are not in the catalog, so only the Bangladeshi section appears. The layout for several countries is built and covered by tests (small countries share a row), but I have not seen it with real photos of a second country. Adding a country needs its dish list and photos; no code change. Flags drawn so far: Bangladesh, Thailand, Japan, India, Italy, Turkey.
- **Percentages** now show one decimal place, cut off and never rounded up (12 of 91 is 13.1%), on pictures and on the results page. Explorer titles still use the whole-number part. The rules page says so.
- **Not copied from your images:** landmark drawings (Smriti Soudho, temples, Mount Fuji), tilted stamps and the perforated stamp edges. The title says "খাবারের প্লেট", as you wrote, not "ফুড পাসপোর্ট".
- **"Made by Imran Ruhul"** is at the bottom right of every page, under the domain. The name opens a short profile. The profile holds only your name and "maker of My Food Album" until you fill in `catalog\profile.json` (about text, photo, links). The same profile is at `/about`.
- **Checked.** 88 automated tests pass. I viewed server-made pictures in all four sizes with 1, 12, 20, 40 and 91 dishes, and walked chooser → picker → results → profile in the browser at phone width. A public link for the new plate was created, fetched and closed locally. I did not re-run the production build or the page-weight measurements after this change.

## Update: dish photos and the Bengali Table look

After the first handover you supplied nine concept boards and then 91 dish photos made with ChatGPT.

- **Photos.** All 91 dishes now use your photos. Each was cropped tightly around its plate or bowl and saved in two sizes: 640 px for downloads and share images, 256 px for the screen. The originals stay in `ChatGPT_images\dishes` in OneDrive. Re-run `npm run import-photos` after adding or replacing any.
- **Design.** Cards and plates follow the Bengali Table boards: cream paper, woven cloth corners, a terracotta count pill, engraved brass (lined with banana leaf for lifetime plates), ceramic with leaf for Special, beaded brass for Party, terracotta with white alpona for Treat. Photos sit straight on the thali with a soft shadow.
- **Share image.** The Facebook preview is now a JPEG of about 95 KB (it was a PNG; with photos a PNG would be about 440 KB). Its address ends in `preview.jpg`.
- **Stale pictures.** Image addresses carry a version stamp, so a replaced photo is never shown from an old browser copy.
- **Checked.** All 65 tests pass. I viewed server renders, browser downloads, the picker and the chooser with the photos.
- **Known imperfections.** On a few dishes in glasses or clay bowls (borhani, firni) a thin sliver of the photo background shows beside the vessel. The photos are AI-generated: I have not checked each one for accuracy to the real dish, and that review is yours. Confirm the usage terms for AI-generated images before launch.
- **Rights records.** Each dish is marked `owner-supplied`, with its source file. Dishes are still `needs_review`.

Sections below are from the first handover; where they mention placeholder drawings or the old page weights, this update replaces them.

### Page weight with photos (same throttled mobile profile)

| Page | Total weight | Images | First content | Largest content | Performance |
|---|---|---|---|---|---|
| Homepage | 591 KB | 189 KB | 1.1 s | 1.1 s | 92 |
| Picker | 718 KB | 327 KB | 1.3 s | 4.1 s | 87 |
| Results | 388 KB | loaded after the page | 0.8 s | 3.8 s | 87 |
| Public result page | 259 KB, no JavaScript | 96 KB | 0.8 s | 2.4 s | 98 |

The picker is about 290 KB heavier than with drawings. Dish names still appear first; photos below the screen load only when scrolled to.

## What was missing at the start

Your folder held only the two prompts and `My_Food_Plate_handoff_brief.md`. The product blueprint, the Bengali Table / Food Market / Food Passport concepts and the 14-category catalog were not there. So the visual design is my own take on "Bengali Table + segmented thali", and the catalog is a draft I wrote. Neither is a revision of your earlier material.

## What was built

- Homepage, plate chooser, food picker, live plate (bottom sheet on phones, pinned panel on desktop), private results, download panel, consent and share panel, public result page, rules page.
- Recovery states: no search results, empty plate, failed export, expired or closed public link, unknown address.
- Bangla by default, with an English toggle that keeps the page and all selections.
- A catalog kept as editable data files (`catalog/`), 91 Bangladeshi dishes, 4 published categories.
- One layout system for the live preview, the downloads and the server-made Facebook preview.
- Local Postgres and local file storage behind the same interfaces as production Postgres and S3-compatible storage.

## What I tested, and the results

| Check | How | Result |
|---|---|---|
| Three plate modes stay independent after reload | Selected 2 favourites and 7 lifetime dishes in the browser, reloaded, read browser storage | Pass: separate stores, both restored. A Treat plate with 2 dishes was saved under its own dated entry |
| Language toggle keeps page and selections | Toggled on the picker with 7 dishes selected, then reloaded | Pass |
| Counts, "আরও Xটি পদ", completion, deduplicated overall score, title rules | 65 automated tests (`npm test`) | All pass |
| Four export sizes × 5, 20, 50, 100 dishes | Rendered all 16 by the server painter and all 16 by the browser download painter; opened 8 at full size, viewed the rest as a contact sheet | Layout, Bangla shaping and the domain mark correct on those viewed. The catalog has 91 dishes, so the "100" case shows 91 |
| Bangla shaping: স্পেশাল, ট্রিট, প্লেট, বিরিয়ানি | Looked at real browser and server renders | Correct in both, after a fix (below) |
| Consent | Checked the server before agreeing: no database, no stored file. Also an automated test | Pass |
| Public page as a crawler | Fetched with Facebook's crawler name, no cookies, no JavaScript | Pass: 5.3 KB of HTML, zero scripts, all Open Graph tags, image retrievable (1200 × 630 PNG) |
| Revocation | Closed the link from the browser that made it | Pass: page and image answer "410 Gone" with `no-store`; image file deleted; a wrong token is refused |
| Expiry | Automated test that forces a link past its expiry | Pass: same behaviour as revocation |
| Accessibility | Lighthouse on home, picker, results, public page | 100 on all four, after fixing three findings |

**The Bangla shaping problem.** The first server renders were visibly broken: split conjuncts, vowel signs in the wrong place, missing spaces. Complete font files did not fix it; the image library's own text engine mishandles Bangla. The server now shapes text with HarfBuzz (the engine browsers use) and passes finished outlines to the image library. Browser downloads are drawn by the browser itself, which was correct from the start.

### Page weight and load time

Lighthouse, production build, mobile profile: simulated slow 4G (about 1.6 Mbps, 150 ms delay) and a processor slowed 4×.

| Page | Total weight | JavaScript | First content | Largest content | Performance |
|---|---|---|---|---|---|
| Homepage | 406 KB, 42 requests | 162 KB | 1.0 s | 1.0 s | 99 |
| Picker | 428 KB, 53 requests | 171 KB | 0.9 s | 3.9 s | 86 |
| Results | 384 KB, 25 requests | 173 KB | 1.6 s | 3.8 s | 87 |
| Public result page | 331 KB, 6 requests | 0 KB | 0.9 s | 2.7 s | 96 |

Dish names appear with the first content; pictures follow. The picker's 3.9 s is the time until the first dish pictures are painted. These are simulated numbers on this PC, not measurements on a real phone in Bangladesh.

## What Meta's documentation says (read 13 November 2026)

- **Opening the share window.** The documented method is the Share Dialog, and it requires a Facebook app ID. The plain `sharer.php` link is not documented as a sharing method; it appears only in a policy line. The site uses `sharer.php` until you set an app ID, then switches to the Share Dialog automatically.
- **Preview image.** At least 1200 × 630 recommended, close to 1.91:1, under 8 MB, minimum 200 × 200; declaring width and height lets the image show on the first share. Ours is exactly 1200 × 630 PNG (about 150 to 280 KB) with both declared.
- **Pre-filled text.** The Share Dialog has no parameter for post text, only a hashtag the user can remove. So the site offers "copy caption" and tells the user why.
- **Crawler.** Tags must be in the first 1 MB of the page (ours is 5 KB). Facebook caches an image by its address.

Sources: Meta's Sharing docs for [webmasters](https://developers.facebook.com/docs/sharing/webmasters/), [images](https://developers.facebook.com/docs/sharing/webmasters/images/), the [Share Dialog](https://developers.facebook.com/docs/sharing/reference/share-dialog), the [crawler](https://developers.facebook.com/docs/sharing/webmasters/crawler/) and the [Developer Policies](https://developers.facebook.com/devpolicy/).

## Expiry and cache rules I chose

- **Public links expire after 90 days.** Long enough to outlive a Facebook post's active life, short enough that personal food lists do not stay public forever. One setting changes it (`NEXT_PUBLIC_RESULT_DAYS`).
- **Public page: `public, no-cache`.** Browsers and caches may keep it but must re-check with the server every time, so a closed link disappears immediately.
- **Preview image: `public, max-age=600, must-revalidate`.** Reused for at most 10 minutes. A longer time would save a little data but leave a closed plate's image visible for longer.
- **Closed, expired or unknown links: `no-store`**, with status 410 (gone) or 404.
- On closing or expiry, the image file is deleted and the stored dish list is wiped; only an empty marker remains so the address answers "gone".
- **Limit:** Facebook keeps its own copy of a preview it has already fetched. The site cannot remove that, and a post on someone's timeline stays until they delete it. The consent and closing screens say so.
- Public pages carry `noindex`, so search engines should not list them.

## Placeholder or draft: needs your review

- **All 91 dishes** are marked `needs_review`: names, Bangla and romanised spellings, aliases, descriptions, subcategories and cultural associations were all drafted by me.
- **All 91 dish pictures** are placeholders drawn by code. Some are clearly recognisable (biryani, fuchka, tea, jilapi, singara); several curries and bhortas look alike without their label. Each record says a licensed production image is needed.
- **Origins.** No origin claims are made. 12 shared South Asian dishes carry an `origin-shared` flag for you to decide wording: kacchi biryani, chicken biryani, nihari, haleem, sheek kebab, naan, fuchka, velpuri, roshogolla, jilapi, laddu, lassi.
- **Categories.** Bangladeshi Food plus three collections I proposed (Street Food, Wedding Feast, Sweets & Pitha). বিশ্ব খাবার exists as an empty draft and is hidden. The other categories from your 14 are not there.
- **Copy.** All Bangla and English interface text is mine, except the four strings you fixed. The six explorer titles and their thresholds (10, 25, 50, 75, 90%) are proposals.
- **Tableware and card design** are my interpretation of the theme list.

## What I could not verify

- **Facebook itself.** A local address cannot be fetched by Facebook, so the real link preview, the share window and the Sharing Debugger are untested.
- **Real devices.** Tested only in the built-in browser at 375 px and 1280 px. No real Android phone, no iPhone/Safari, no Firefox.
- **Native share sheet.** The test browser does not support it, so I saw only the fallback message.
- **JPEG and WebP downloads** are offered and detected, but I only looked at PNG output.
- **Production Postgres and S3 storage.** Only the local equivalents ran. The production code paths are written but have never connected to a real service.
- **Supplied photos.** Support for JPEG/PNG/WebP dish images was added at the end and has not been tried with a real photo.
- **Occasion plates, partly.** I selected dishes on a Treat plate and saw the empty Special plate, but did not walk Special or Party through to results in the browser, and did not see the "earlier drafts" list (it needs a draft from a previous day).
- **Load under traffic**, and the publish rate limit across more than one server.

## Needs production credentials or deployment access

A Node.js host, a PostgreSQL database, S3-compatible storage, DNS for myfoodalbum.com, and optionally a Facebook app ID. The settings are listed in `SETUP-GUIDE.md`. I will ask before doing any of it.

## Decisions for you before launch

1. **Catalog review.** Approve or correct the 91 dishes. Until dishes are marked `reviewed`, the live site shows none of them.
2. **Images.** Commission or license overhead dish images, or decide to launch with improved illustrations.
3. **Facebook app ID.** Create a Meta app to use the documented Share Dialog, or launch on the `sharer.php` link.
4. **Hosting, database and storage providers**, and who manages them.
5. **Expiry period.** Keep 90 days or change it.
6. **Explorer titles and thresholds.** Confirm the six names and the percentage bands.
7. **Collections.** Keep, rename or drop my three; schedule বিশ্ব খাবার and the rest of the 14.
8. **Origin wording** for the 12 flagged dishes.
9. **Privacy text.** The rules page has a short plain-language note; decide whether you need a fuller privacy policy.
10. **Analytics.** None is installed. Decide whether you want any, since it affects the privacy note.
11. **User testing.** Whether the first two choices are understood at once, whether people finish in 1 to 3 minutes, and whether a shared card makes friends want their own.

## Smaller things to know

- During part of the testing port 3000 was busy, so the site ran on 3001. The start window always prints the address to use. Saved plates belong to one address, so a plate made on 3001 does not show on 3000.
- `/dev/exports` is a check sheet that only works while developing; it does not exist on the live site.
- The code folder is outside OneDrive and is not backed up. `SETUP-GUIDE.md` says how to back it up.
- `npm install` reported known-vulnerability notices for some downloaded packages; I did not review or act on them.
