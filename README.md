# My Food Album · আমার খাবারের অ্যালবাম

- **Run it:** double-click `start-site.cmd`, then open the address it prints.
- **How to edit the catalog, test, back up and go live:** `SETUP-GUIDE.md`
- **What was tested, what is draft, decisions before launch:** `HANDOVER-REPORT.md`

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
