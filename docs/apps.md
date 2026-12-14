# Play with Simba as an app: iPhone and Android

The app is the same game as on the site, packed with Capacitor (folder `mobile/`). All the game's files are inside
the app, so it works without the internet. What the app adds to the site's game:

- a tap of the phone (haptics) on moves, captures, check and the win;
- a daily reminder for the puzzle of the day, off by default, switched on in the comfort menu (the ⚙ button);
- every link that leaves the app opens only after a grown-up answers a short sum, and opens in the phone's browser;
- no donation link and no "install" button inside the app: donations stay on the site, which keeps the store
  review simple (stores have their own rules for donations inside apps).

Nothing here needs a store account until the steps under "Publishing".

## Building on the iMac

Needs: Xcode (from the Mac App Store), Node 24 or newer (`brew install node`), and for Android, Android Studio.

```
npm ci
npm run build                 # the game, as for the site
cd mobile
npm ci
npm run ios                   # copies the game into the app and opens Xcode
```

In Xcode: choose your iPhone at the top (connected by cable, "Developer Mode" on in the iPhone's settings), press ▶.
Without a paid account Xcode can still put the app on your own iPhone for 7 days with your Apple ID
(Signing & Capabilities → Team → your name).

Android: `npm run android` opens Android Studio; ▶ runs it on the emulator. Every push to GitHub also builds an
Android test file (workflow "Apps", artifact `simba-debug-apk`) that any Android phone can install.

After changing the game: `npm run build` in the main folder, then `npm run sync` in `mobile/`.
New icon or launch screen: replace `art/simba-reach-full.png`, run `npm run art` in `mobile/`.

## The phone check on GitHub

Every change to the game or the app runs the real app in an iPhone simulator and an Android emulator on GitHub
(workflow "Apps"; on the `android-ci` branches also the workflow "Android", which in addition builds an unsigned
release AAB and checks package, versionCode, targetSdk and the absence of smoke.js in both files).

A short script, `mobile/smoke/smoke.js`, built only into this test copy, opens the first screen, plays a game against
Simba and one against Stockfish, opens the puzzle of the day, a lesson and a level of City on the Board, checks that
progress is kept and that no script error happened, and takes six screenshots. Each screenshot is marked only when
the screen is really in that state (the right mode, the launch screen gone, animations finished, the daily puzzle
loaded, the lesson card open with its controller active, the city level won), and the page then holds that screen.
On Android, `scripts/ci-phone-check.sh` polls the page's lines, takes the screenshot as soon as the mark appears,
answers the page through the app's own files, and then requires six full-size screenshots that are not one colour,
not the launch screen and all different from each other. Small copies of the screenshots are printed in the run's
log; the full ones are attached to the run.

## Publishing: what only the club can do

The order matters: the D-U-N-S number takes the longest.

1. **D-U-N-S number for the amuta** (free). Apple and Google both need it for an organisation account.
   Request it through Apple's D-U-N-S lookup page with the amuta's registered name and address in English,
   exactly as in the registry. It can take up to about 30 days.
2. **Apple Developer Program as an organisation**, with the amuta as the legal entity. Nonprofits can ask Apple to
   waive the yearly fee; the request is made during enrollment and only covers free apps. The person enrolling
   must be allowed to sign for the amuta.
3. **Google Play Console as an organisation**: one payment of 25 USD, the D-U-N-S number, and proof that the amuta
   owns tsamerethashivyon.com (Google gives a line to put on the site or in its DNS).
4. **Privacy page**: already in the game, https://tsamerethashivyon.com/play-with-simba/privacy.html
   (it goes live with the next deploy of the site).
5. **Store pages**: texts in four languages and the questionnaire answers are in `docs/store/listing.md`,
   icons in `docs/store/`.
6. **Screenshots**: on the iPhone, in the app, take 3 to 6 pictures per language (the board in a game, the puzzle of
   the day, a lesson, the coach's homework, the victory card). Apple accepts the pictures of the largest iPhone
   for all sizes.
7. **First upload, iPhone**: in Xcode, Product → Archive → Distribute App → App Store Connect. Then invite testers in
   TestFlight: parents of the club join as outside testers by a link (the first build passes a short beta review).
   When ready, "Submit for Review".
8. **First upload, Android**: in Android Studio, Build → Generate Signed App Bundle. Two different keys are involved:
   - the **upload key** is the one made here and kept by the club (the key file and its passwords; never in git,
     never in GitHub). It only proves to Google that an upload comes from the club. Google does not keep a copy of it.
     If it is lost or leaks, the account owner asks for an upload key reset in Play Console (App integrity), and
     uploads stop until the new one is registered;
   - the **app signing key** is created and kept by Google with **Play App Signing** (required for new apps that are
     uploaded as AAB). Google re-signs every copy installed from Play with it; it never leaves Google and the club
     cannot lose it.
   Upload to "Internal testing" first. New personal accounts must run a closed test before going public;
   organisation accounts do not. The GitHub builds (workflow "Android") are not for upload: the APK is signed only
   with a throw-away debug key and the AAB is unsigned.

## Homework links that open in the app

The app already listens for the coach's links (`https://tsamerethashivyon.com/ru-play-with-simba#hw=…`). The phones
open them in the app only after the site proves it belongs to the app, with two small files. They need two numbers that
exist only after the accounts are open:

- **Android**: `https://tsamerethashivyon.com/.well-known/assetlinks.json` with the SHA-256 fingerprint of the **app
  signing key** (Play Console → Test and release → App integrity → App signing), not of the upload key: phones get the
  copy Google signed. To test the links with a copy signed by the upload key (installed by hand), add the upload key's
  fingerprint as a second line. Debug builds (the GitHub APK) never verify.
- **iPhone**: `https://tsamerethashivyon.com/.well-known/apple-app-site-association` with the Team ID (developer.apple.com →
  Membership), and the "Associated Domains" capability with `applinks:tsamerethashivyon.com` in Xcode (Signing &
  Capabilities). The free personal team cannot use this capability, so it is added only with the amuta's paid
  (fee-waived) account.

Ready-made files with the places for these numbers are in `docs/store/site-files/`. Until then the links simply open
the game on the site, as they do today.

## What Apple and Google check, and how the app meets it

- **Not just a website in a box** (Apple 4.2): the game runs from its own files offline, with haptics and the
  daily reminder. Keep these working.
- **Children** (Google Families, Apple Kids rules): no ads, no analytics, no accounts; outside links (WhatsApp included)
  and the system share menu behind the grown-ups' question; no Lichess user-name lookup in the app (pasted moves or
  PGN are analysed on the device; the lookup exists only on the website).
- **Privacy labels**: "Data not collected" on both stores (see `docs/store/listing.md`).
- **Updates**: raise the version in Xcode (General → Version) and in `mobile/android/app/build.gradle`
  (`versionCode` +1, `versionName`) for every upload.

## The pieces in this folder

| File | What it does |
|---|---|
| `mobile/capacitor.config.json` | app id `com.tsamerethashivyon.simba`, name, colours |
| `scripts/app-www.mjs` | copies the built game into `mobile/www` and adjusts the pages for the app |
| `scripts/app-art.py` | draws the icons and launch screens from the club's Simba artwork |
| `scripts/privacy.mjs` | writes the privacy page into the build |
| `test/app_e2e.py` | plays the app's copy in a browser with a stand-in for the phone |
| `.github/workflows/apps.yml` | builds both apps on every change, unsigned |
