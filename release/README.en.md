# CKEditor 5 (events) for OpenCart 3 / ocStore / LiveStore

Free module that replaces Summernote in the admin area with CKEditor 5. It hooks in through **events**, not OCMOD: no template files are patched, so core and theme updates cannot break it.

Module version: 1.0.0. CKEditor 5: 49.2.1 (GPL, self-hosted, `licenseKey: 'GPL'`, no CDN requests).

## Features

- Replaces Summernote on every admin form that uses it: product, category, information, manufacturer, blog article and category (LiveStore), HTML module, mail.
- Module UI in Russian and English; the editor itself has 73 languages (the admin language is applied).
- Three themes: light, dark, admin style (module settings).
- File manager button for images, works with the stock manager and elFinder.
- Images: resize 25-75%, caption, alt, link, styles, automatic `img-responsive` (Bootstrap 3, configurable).
- "Styles" dropdown with Bootstrap 3 presets: `lead`, `text-muted`, `alert-*`, `btn-*`, `table-*`.
- Tables (keeps `class="table"`), table caption, table and cell properties, list properties.
- Icon picker for Font Awesome / Glyphicons (the list is read from the admin CSS); icons are saved as `<i class="fa fa-..."></i>`.
- Link to a store page: product, category, manufacturer, blog article, with live search.
- Paste from Word/Excel, bookmarks, auto links, find and replace, source mode, fullscreen.
- The editor height can be changed with the mouse: drag the strip at the bottom.
- `$.fn.summernote('code')` is shimmed for third-party modules.

## Installation

1. Extensions > Installer: upload `ckeditor5_opencart3_events_1.0.0.ocmod.zip`.
2. Extensions > Extensions > Modules > CKEditor 5: Install, Edit, set Status to Enabled, Save.
3. Reload the admin page (Ctrl+F5).

If an old OCMOD that swaps the editor is installed, remove it in Modifications and refresh the modification cache.

## How it works

On install the module registers the event `admin/view/*/after`. After any admin page is rendered, the handler looks for `data-toggle="summernote"` in the HTML; when found, it strips Summernote scripts and styles and loads CKEditor 5. Core files and templates are never modified.

## Update and uninstall

- Update: upload the new archive over the old one, then reload with Ctrl+F5. Asset URLs carry the file modification time, so the browser cache refreshes itself.
- Uninstall: Extensions > Modules > CKEditor 5 > Uninstall. The event and settings are removed and Summernote comes back.

## Compatibility

Tested on LiveStore 3.0.4.5 with PHP 7.4; the hook logic was cross-checked against LiveStore 3.0.4.6 sources. Not tested on other builds (vanilla OpenCart 3.0.x, ocStore): the `view/*/after` event mechanism and the `data-toggle="summernote"` attribute are the same there, but please verify on your own store. The blog section and article autocomplete exist only in LiveStore.

## Known limitations

- CKEditor 5 has no skins in the CKEditor 4 sense; the look is controlled by CSS variables (three themes are included).
- Empty `<div>` elements are dropped. Tables are saved wrapped in `<figure class="table">`; `<li>` may get a `data-list-item-id` attribute.
- The "Powered by CKEditor" logo is shown; this is a GPL licence condition.
- Paid CKEditor 5 features (PDF/Word export, comments, track changes, templates, AI) are not available.

## License

Module code: GPL-2.0-or-later. CKEditor 5: GPL-2.0-or-later. License texts ship in the archive under `upload/admin/view/javascript/ckeditor5/` (`COPYING.GPL`, `LICENSE.md`, `LICENSE-MODULE.txt`).

Author: Tom. Module page: https://liveopencart.ru/opencart-moduli-shablony/moduli/adminka/tekstovyiy-redaktor-ckeditor-5
