# UNIVERSE OF SaaEl

This implementation continues the existing `saael-s` tenant in the shared KyrgyzOrganics storefront. It reuses its Firebase login, dedicated Website editor, storefront configuration document and deployment architecture. The separate Saikal prototype has in-memory mock services/bookings, so it is not a live booking integration.

## Saikal's editing workflow

1. Sign in at `/admin/admin.html?companyId=saael-s` using an existing authorized admin account.
2. Choosing SaaEl in **Switch Store** opens **Saikal’s studio**. Choose another store to return to its usual admin.
3. Use **Paintings** for all artwork. **Products** and **Virtual museum** filter the same library. A painting can appear in either place, both or neither. An entry with neither selected stays in the published configuration and is not private. Older artwork defaults to museum only. A price uses the currency set in Availability. **Remove painting** removes the entry from both displays on save and leaves the original file intact.
4. Change homepage copy, navigation and booking labels, colours, fonts, starting Map/List view, and animation preference. Each destination has editable title, subtitle, introduction, full text, image, link button, pigment colour and visibility. Each of the seven destinations has its own collapsible editor.
5. Add, edit or remove services, library readings and gallery artwork. Each service has its own price and duration in minutes; leave either blank when unconfirmed. Zero is a valid price. Gallery and logo fields accept complete HTTP/HTTPS image URLs. Upload images directly beside each logo, section artwork or gallery image field. PNG, JPEG, WebP and GIF smaller than 5 MB are supported, with a preview. Gallery entries, services and readings have Move up/Move down controls. Every service needs a unique reference ID. Keep the sample label checked until the offering is confirmed.
6. Click **Save website**, then refresh the storefront. Changes are stored in `storefront_configs/saael-s.content.saael`.

The Website toolbar also provides **Preview changes**, **Undo unsaved changes**, **Download backup** and **Restore backup**. Restoring a JSON backup edits only the draft; Save website publishes it. Uploading an image stores a new media object but does not publish it until the website is saved. Removing a gallery entry removes its public reference, preserving uploaded originals.

## Live museum visitors

At `/saael-s#museum`, choose a display name (up to 20 characters), cloak color and headpiece. Leaving the name blank uses the suggested guest name. Drag the 3D preview to rotate. **Enter museum** shares the selected appearance with visitors. Open the visitor count and choose **You · Edit** to change your appearance or **Find** to join another visitor. Display names are public and unverified. They can repeat.

The picker saves the last confirmed choices in this tab's session storage when available. Each page uses a separate, in-memory Firebase anonymous login for the museum. Refreshing the page creates a new guest ID. Firebase Authentication may retain anonymous account records after a visit.

The Realtime Database path `saaelMuseum/<anonymous uid>` stores the display name, cloak index, headpiece, horizontal coordinates, heading and server timestamp. Clients generate default appearances for visitors using older versions. Movement updates are capped at five per second, with a heartbeat every 15 seconds when stationary. The server removes the record on disconnect and clients ignore records older than one minute. The query includes up to 100 recent records. Visitors can still browse the hall if live presence is unavailable.

The database rules are managed outside Git. Supply the current console rules in a local `database.rules.json` before testing or deploying. Deploy them with `firebase deploy --only database --project oa-kyrgyz-organic`. The standalone preview has no Firebase app. To check live visitors, run `node tests/saael-preview/museum-visitors.cjs` with Playwright installed or `PLAYWRIGHT_PATH` set to its module directory. Run when the hall is empty since the test checks exact counts. The optional `--stage` flag loads local museum scripts on the production storefront and still uses the live database.

### Museum chat

Open **Chat** or press `/` in the hall. Send a public message of up to 160 characters with Enter or **Send**. Escape closes chat. While chat is open, typing does not move the camera. **Mute** hides messages from that guest for the rest of the visit, unless you choose **Unmute**.

The visitor's latest message and server timestamp occupy the optional `speech` field on their own presence record. Position changes leave this field alone. The sender clears it after 12 seconds and the server removes the whole presence record on disconnect. Other clients independently expire bubbles using server time. Visitors joining during those 12 seconds may see the message. Each browser keeps up to 50 messages in memory until leaving the museum. There is no persistent transcript or private messaging.

Run the chat test from the repository root with Playwright installed or `PLAYWRIGHT_PATH` set. It uses two local browser sessions and the Auth and Database emulators. No messages go to the public hall.

```sh
firebase emulators:exec --project demo-saael --only auth,database "node tests/saael-preview/museum-chat.cjs"
```

## Calendar, availability and pricing

All Book a session and View availability entry points open a month calendar. Opening it from a service detail preselects that service. Visitors can browse months, return to Today, select an available date and time, and view the service's price and duration. Past dates and elapsed start times cannot be selected. No availability or price is invented when settings are empty.

In **Availability & pricing**, set the currency (KGS, USD, EUR or another three-letter code) and calendar time zone. The editable starting time zone is Asia/Bishkek. Add a date and a same-day From/Until window, then select all services or a specific service. Remove a window to withdraw it. Set each offering's separate price and duration under **Services**, then Save website. Calendar times are spaced by that service's duration and only shown when the entire session fits inside a published window. Duplicate start times are combined.

The public /saael-s#book form sends a pending request. Studio → Appointments lets an owner or manager confirm a time, reschedule, cancel or complete the appointment. A WhatsApp link opens a draft message. Saikal sends it manually. Studio-only website editors cannot read client records. No payment is collected.

Deploy the saaelBookings callable alongside Hosting. Keep functions/saael-calendar.mjs synchronized with storefront/brands/saael/calendar-data.js. The appointment emulator test uses a demo Firestore project. Keep the private appointment, occupied-time and rate-limit collections inaccessible to direct client reads and writes. Firebase rules are maintained separately in the console under this repository's policy.

Brand spelling remains UNIVERSE OF SaaEl. Region geometry is interface code; colours, content and visibility are settings. The admin preview disables booking submissions. Existing general Stores settings continue to manage SEO, hosting, contacts and launch status. Configure the website's palette and fonts in the SaaEl-specific editor.

Settings saves run through the registered SaveSaaelSettingsIntent: Validate, Normalize, AddContext, Authorize, Process and Emit. Admin identity uses fresh, server-issued Firebase claims. SaaEl-scoped admin/owner/manager/marketing roles and platform superadmins can publish and upload; customers, other-store staff and unsigned profile roles cannot. Firebase rules enforce the same checks. On 2026-10-10, Saikal’s existing owner profile was verified, matching server claims were assigned, and the SaaEl-specific Firestore/Storage rules were published. Her password and account status were unchanged. Sign out and back in to refresh an existing session. See PERMISSIONS.md for the rule changes and verification scope.

## Run locally

From the Website v1.2 workspace:

```powershell
node KyrgyzOrganics/tests/saael-preview/serve.cjs
```

Open `http://127.0.0.1:19828/tests/saael-preview/index.html` for an isolated frontend preview without Firebase data. The preview uses the exact presentation modules used by the storefront. The preview server and browser-check snippets live in `tests/saael-preview`, which Firebase hosting excludes. Screenshots stay in the ignored `output/playwright` directory.

For the actual tenant and login integration, use the project's Firebase Hosting emulator or existing hosting deployment and open `/index.html?companyId=saael-s&preview=1`. The launch status gate is preserved; production continues to require live launch status.

## Verification

```powershell
node KyrgyzOrganics/tests/saael-settings.test.mjs
node KyrgyzOrganics/tests/saael-calendar.test.mjs
node KyrgyzOrganics/tests/saael-artwork.test.mjs
```

Browser checks used the local Playwright CLI. Reusable CLI snippets are in `tests/saael-preview/saael-browser-check.js`, `saael-admin-check.js`, `saael-calendar-check.js` and `saael-website-check.js`. Settings checks use a test repository, not production Firestore. Desktop and phone calendar screenshots show test services/prices and test availability; those fixtures are not published in the site defaults.

Manual check:

1. Select each of the seven map destinations, close its panel, and select a different destination from the panel navigation.
2. Switch to List and open the same destinations.
3. Open Services, enter a matching and non-matching search, and open a service detail.
4. Open Library and read an entry; open Art Gallery and enlarge an artwork.
5. Open each booking button, browse next/previous months and Today, select a service and confirm its price/duration. Add availability in admin, then check that only the applicable services have times on those dates. Select a day/time and verify the summary. Use the emulator for submission tests.
6. Tab to a map region, press Enter or Space, navigate the dialog, press Escape and confirm focus returns to the initiating control.
7. Check a phone viewport and reduced-motion preference. Test empty service/reading/gallery collections and unavailable artwork.
8. In admin, edit content, add and remove entries, disable a destination, save and refresh the public site. The editing UI was exercised with an injected test repository. Actual account claims and deployed rules were checked through administrative APIs and Firebase’s rule evaluator; no session was created as Saikal and no production website content was changed. The editor and storefront were deployed to live Firebase Hosting on 2026-10-10. The release preserved the prior live site files and overlaid 31 SaaEl files; both SaaEl launch statuses were activated. Live calendar, hosted intent modules and admin bootstrap/login checks passed without signing in as Saikal or changing her editorial content.

## Business details still needed

Confirmed offerings, descriptions, durations, prices and currency; practitioner information; scheduling provider, time zone, availability, buffers and booking rules; payment provider and cancellation/refund terms. No live reservations, messages or payments are submitted.

The original logo and sketch were recovered from the related concept chat. Concept #4's generated image was not available, so the composition follows the written brief and original sketch; an exact comparison to that image remains pending.
