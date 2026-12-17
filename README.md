# SmartStock

A mobile-first inventory app for small minimarts and shops in Cambodia. Track stock, get low-stock and expiry alerts, record sales, and see revenue and estimated profit. Works in Khmer or English, in Riel or US dollars, offline, with no build step and no dependencies.

## Run it

The JavaScript uses ES modules, so open it through a local web server (opening `index.html` by double-click is blocked by the browser).

```
cd Smartstock
python3 -m http.server 8000
```

Then visit http://localhost:8000. Any static host (GitHub Pages, Netlify, Cloudflare Pages) also works as is. On a phone, use the browser menu to add SmartStock to the home screen; after the first visit it opens offline.

## Features

- Dashboard: today's sales and profit, low-stock and expiry tiles, needs-attention list, 7-day chart, top sellers, backup reminder.
- Stock: search, filter, sort, add/edit/delete, restock; plain-language product form with optional fields under "More options".
- Sell: tap products into the current sale, adjust quantities, record the sale (stock is reduced automatically), undo the last sale.
- Reports: daily and monthly summaries, per-day chart, top sellers with profit, recent sales.
- Settings: shop name, language (Khmer / English), currency (Riel / US Dollar), expiry warning days, JSON backup export and import, sample data.

## Project structure

```
index.html            Page shell: header, nav, dialogs. Screens are drawn into #view.
manifest.webmanifest  PWA manifest (installable on phones)
sw.js                 Service worker: offline cache of the app shell
icons/                App icons (192 and 512)
fonts/                Self-hosted fonts (Latin + Khmer) for offline use
css/
  tokens.css          Colours, fonts, light and dark themes
  fonts.css           @font-face rules for the self-hosted fonts
  base.css            Reset, type scale, small utilities, Khmer tweaks
  layout.css          Header, navigation (bottom bar on phones, side rail on desktop), page grid
  components.css      Cards, buttons, tiles, tags, chart, forms, dialogs, toast
  views.css           Styles used by one screen only (Stock, Sell, Reports)
js/
  main.js             Entry point: loads data, applies settings, wires events, registers service worker
  config.js           Constants (storage key, screen names, defaults)
  strings.js          All user-facing text in English and Khmer; language and date-name helpers
  utils.js            DOM, text, money (Riel/USD) and date helpers
  store.js            App state and saving to the browser (localStorage)
  seed.js             Sample products and sales (localized, in Riel or USD)
  domain.js           Business rules: low stock, expiry status, attention ranking, totals
  router.js           Switches screens using the #hash in the address bar
  events.js           Delegated click, input and change listeners
  actions.js          Cart and sale actions, undo, clear and sample data, language and currency
  forms.js            Product, restock, settings and backup export/import handlers
  views/              One file per screen
    dashboard.js      Home: tiles, needs attention, 7-day chart, top sellers, backup reminder
    inventory.js      Stock: search, filter, sort, product cards
    sell.js           Sell: product list and the current sale
    reports.js        Reports: daily and monthly summaries, recent sales
  ui/
    chart.js          Bar chart
    dialogs.js        Open, close and fill the dialogs
    text.js           Applies translations to the static markup
    toast.js          Short messages
```

## How the pieces connect

- `store.js` holds the one `state` object. `state.data` is saved in `localStorage` and also keeps the chosen `lang` and `currency`. Screens read from it and never keep their own copy.
- Screens (`views/`) only build HTML from state. They do not change data.
- Changes go through `actions.js` and `forms.js`, which update state, call `save()`, then redraw with `refresh()` from `router.js`.
- Every visible string comes from `t()` in `strings.js`; static markup uses `data-i18n`, `data-i18n-ph` and `data-i18n-aria` attributes filled by `ui/text.js`.
- Money is formatted by `money()` and `moneyShort()` in `utils.js` using the current currency; numbers are not converted when the currency setting changes.
- Buttons in the HTML describe what they do with `data-go`, `data-act` and `data-filter-set`; `events.js` maps those to functions.

## Data

Products, sales and settings are saved in the browser with `localStorage` under the key `smartstock.v1`. Each sale stores the price and purchase cost at the time of sale, so profit stays correct if prices change later. The app starts with sample data; Settings can export a JSON backup, restore one, clear all data or load the sample again, and the Sell screen can undo the last sale. A reminder on the dashboard appears when no backup has been saved recently.

## Next steps

- Barcode scanning
- Product photos for quick recognition
- First-run setup wizard
- Login and a shared database so several phones see the same stock
- Supplier info and reorder suggestions
