# Publishing Stashmoor to the stores

**Before you submit:** rename the GitHub repository from `tab-shelf` to `stashmoor` (Settings › General › Repository name). The listing, privacy policy and AMO notes link to `github.com/shredthaGNAR/stashmoor` and `shredthagnar.github.io/stashmoor/`, and the website moves to that address on its next deploy after the rename.

Everything you paste or upload is in this folder:

- `listing.md`: name, summary, description, categories, links, image list
- `chrome-privacy.md`: answers for the Chrome Web Store **Privacy** tab
- `amo-notes.md`: AMO reviewer notes, data collection and the source code question
- `privacy-policy.txt`: privacy policy text for AMO (the same as https://shredthagnar.github.io/stashmoor/privacy/)
- `assets/`: icon, 5 screenshots (1280×800) and 2 promo tiles

The upload files come from `npm run store:package`:

- Firefox: `dist/stashmoor-0.2.0.zip`
- Chrome: `dist/stashmoor-chromium-0.2.0.zip`

Both are also in the project files as `stashmoor-firefox-0.2.0.zip` and `stashmoor-chromium-0.2.0.zip`. Build from `main` after the store PR is merged so the uploaded code matches the public repo, and tag that commit (`git tag v0.2.0 && git push origin v0.2.0`) so reviewers can find it.

## Before you start

1. Merge the store-prep PR and make sure the website deployed, so the privacy page at https://shredthagnar.github.io/stashmoor/privacy/ is the new version.
2. Pick a licence for the listing (the repo now has an MIT `LICENSE`; choose the same in AMO).

## Firefox: addons.mozilla.org (free)

1. Sign in at https://addons.mozilla.org/developers/ with a Mozilla account (create one if needed) and accept the developer agreement. Mozilla may ask you to turn on two-step authentication.
2. Click **Submit a New Add-on**. Choose **On this site** (a listed add-on, so people can find it).
3. Upload `dist/stashmoor-0.2.0.zip`. The validator should show no errors. Under platforms, tick **Firefox** only (not Android: the address bar icon and tab menus are desktop only).
4. **Do you need to submit source code?** Answer **No** (see `amo-notes.md`).
5. Fill in the listing from `listing.md`: name, add-on URL (try `stashmoor`), summary, description, categories **Tabs** and **Bookmarks**, support website, your support email, licence **MIT**.
6. Privacy policy: tick that the add-on has one and paste `privacy-policy.txt`.
7. **Notes to reviewer:** paste the block from `amo-notes.md`.
8. Submit. Then open the add-on's **Edit Product Page** › **Images** and upload `assets/screenshot-1.png` to `screenshot-5.png` (with the captions from `listing.md` if you like).

Review usually takes from a few hours to a few days. AMO emails you the result. Once approved, the add-on is at `https://addons.mozilla.org/firefox/addon/<your slug>/`.

## Chrome Web Store (one-time developer fee)

1. Go to https://chrome.google.com/webstore/devconsole and sign in with the Google account you want to publish under. The developer email can't be changed later, so pick carefully.
2. Accept the developer agreement and pay the one-time registration fee (it has been US$5; the console shows the current amount). Google requires 2-Step Verification on the account.
3. In **Account**, set the publisher name and verify the contact email. When asked, declare yourself a **non-trader** if this is a personal, non-commercial project (traders must publish a legal name, phone and address).
4. Click **New item** and upload `dist/stashmoor-chromium-0.2.0.zip`.
5. **Store listing** tab: description from `listing.md`, category **Workflow & Planning**, language English, store icon `assets/icon-128.png`, screenshots `assets/screenshot-1.png` to `-5.png`, small promo tile `assets/promo-small.png`, marquee `assets/promo-marquee.png` (optional), homepage and support URLs from `listing.md`.
6. **Privacy** tab: paste every answer from `chrome-privacy.md` (single purpose, each permission, remote code, data usage, the three certifications, privacy policy URL).
7. **Distribution** tab: Free, Public, all regions.
8. Click **Submit for review**. Reviews often take a few days; broad optional host permissions can add time. You can choose to publish automatically once approved.

Once live, the item is at `https://chromewebstore.google.com/detail/<id>`. Edge and Brave users can install it from there too. (A separate, free Microsoft Edge Add-ons listing is possible later with the same zip.)

## After the listings are live

1. Paste the two URLs into `site/src/stores.ts` and merge. The site's install buttons switch from file downloads to the stores.
2. Chrome Web Store installs all share one extension ID, so Chrome Sync now works across devices. Anyone who loaded the unpacked build should export a JSON backup, remove it, install from the store and import the backup.
3. Firefox users who installed the `.xpi` by hand keep the same add-on ID, so AMO updates replace it in place and their data stays.

## Releasing an update

1. Bump `version` in `src/manifest.json` and `package.json`.
2. `npm test && npm run store:package`.
3. AMO: **Upload New Version** with the Firefox zip. Chrome: **Package** › **Upload new package** with the Chromium zip, then **Submit for review**.
4. If you change the UI, `npm run store:assets` re-renders the images.
