@AGENTS.md

# LIA: where the project stands

Read this first, and update it in the same commit as the work it describes. Keep it short: replace old status, don't append a diary. AGENTS.md above has the product overview; where the two differ, this file is right.

## Apps

| App | Who uses it | Where | Status |
|---|---|---|---|
| Customer mobile app | Customers, iPhone and Android | `mobile/` (Expo, React Native) | Being built, see below |
| Website | Stores, drivers, admins, public pages | `src/` (Next.js, on Vercel) | Live |
| Shared code | Website and mobile app | `shared/` (plain TypeScript) | In use |
| Backend | Every app | `functions/` (Firebase) | Live |
| Customer site | Customers in a browser: stores, products and ordering | `src/app/(customer)`, `src/app/checkout`, at customer.liamarketplace.com | Being redesigned, step 10 |
| Marketing site | Everyone | `src/app/page.tsx` and the legal pages, at www.liamarketplace.com | Presents LIA; no shopping |

LIA is still in development and has no real users yet.

## Decisions

- **One customer app, and a simple website (changed 2026-12-29).** The Expo app replaces Capacitor and is the full experience. Customers can also order on the website: anyone can look at stores and products, ordering needs an account. Keep the website simple: new extras go to the app first, and only what ordering needs is built twice.
- **Also on the web:** store, driver and admin tools; and the public, legal, account deletion, password reset and email verification pages, because emails and the app stores link to them.
- **The server decides money, tax, stock and account type.** Apps send choices, never prices.
- **React Native Firebase stays on v26.** v27 needs Firebase iOS 13, which conflicts with Google Sign-In. Check that before upgrading.

## Customer app plan

- [ ] **1. Prove the risky parts:** live stores, email sign-in, push, one Stripe test payment, on a real iPhone and Android phone
- [x] **2. Shared code:** types and pure calculations in `shared/`, used by web and mobile
- [ ] **3. Design base and accounts:** tabs, Google and Apple sign-in, registration, verification, password reset
- [ ] **4. Browsing:** home, search, store, category, product with menu options
- [ ] **5. Cart and checkout:** address, delivery or pickup, tax, tip, payment, 3D Secure
- [ ] **6. After the order:** history, live status, pickup code, delivery proof, refunds, reviews, support
- [ ] **7. Profile and notifications:** favorites, preferences, account deletion, push links, App Check, crash reports
- [x] **8. Remove the old customer app:** Capacitor, `ios/` and `android/` (2026-12-29). Website ordering stays
- [ ] **9. Release:** TestFlight, Google Play testing, device checklists in `docs/`, stores
- [ ] **10. Redesign the customer website:** see "Customer website redesign". After an order, a QR code to get the app on a computer and a "Get the app" button on a phone, only once the app is in both stores

**Step 1 so far (2026-12-28):** the app, live store list, email sign-in, push and a test payment screen are written in `mobile/`. Not yet proven on real phones. The server changes for visible push and saved cards are written; `prepareCheckoutPayment` was published 2026-12-28, the rest is not: `sendTestNotification`, and every function that sends a push.

**Step 3 so far (2026-12-28):** tabs, sign-in, registration, email verification, password reset, profile completion and terms acceptance are written in `mobile/src/app`, along with Google and Apple sign-in. Signing in works on the iPhone simulator and the Android emulator; each method (email, Google, Apple) and registration still needs its own test. `mobile/src/context/AuthContext.tsx` is the only place that decides whether someone may use the app; screens read its `status`. Google sign-in on Android also needs the app's SHA-1 added in Firebase and a new `google-services.json`.

**Step 4 so far (2026-12-28):** home, search, store, category, store info and product pages (with restaurant options) are written and open on the Android emulator. Guests can browse; delivery fees show once a customer with an address signs in, which is not yet tested. `mobile/src/context/MarketplaceContext.tsx` holds the live stores and delivery prices for every screen.

**Step 5 so far (2026-12-28):** cart, address, checkout and order-confirmed pages are written, with delivery or pickup, scheduled times, tip, tax estimate and Stripe's payment sheet. The pages were checked on the Android emulator with a made-up customer, since removed. Not yet tested: a real signed-in cart, saving an address, the tax estimate, a payment, 3D Secure, and these pages on iPhone. Apple Pay and Google Pay are not set up. Fees shown come from `shared/delivery/orderQuote.ts`; a test compares them with the server's calculator, so change both together.

**Step 6 so far (2026-12-28):** the Orders tab, order page, order help, refund request and Contact LIA Support pages are written. The order page has live status, pickup code, delivery proof, star rating and Order again. They were checked on the Android emulator with a signed-in customer's existing orders, reading only. Not yet tested: sending a rating, help message or refund request, Order again, delivery proof with real photos, and a status changing live.

- `shared/order/orderMapper.ts` turns saved orders into `Order` for the website and the app. It must not import Firebase; it accepts any value with `toDate()`.
- Order pages use the website's address, `/orders/<id>`, so step 7's notification links can open them.
- **Known problem, website too:** refund photos are refused. `storage.rules` looks up the reservation in the `(default)` database, but LIA's is named `default`. "Damaged item" and "Poor quality" need a photo, so those two can't be sent until this is fixed.

**Step 7 so far (2026-12-28):** saved stores, notifications list, notification settings, personal details, password, address removal and account deletion are written, under Profile (`mobile/src/app/account/`). Tapping a notification opens its page, and one that arrives while the app is open shows a banner. App Check and Crashlytics are set up in the app. Not yet tested: a real push, a password change, a deletion request, App Check and a crash report.

- `mobile/src/utils/links.ts` decides which page a notification or promotion may open. Add new link types there.
- **App Check** needs both apps registered in the Firebase console (App Attest, Play Integrity). The server only records it for now; set `APP_CHECK_ENFORCEMENT_MODE=enforce` only after released apps send valid tokens. Development builds skip it unless `EXPO_PUBLIC_APP_CHECK_DEBUG_TOKEN` is set.
- **Crash reports** come from release builds only (`mobile/firebase.json`).
- `expo-notifications` is installed only for the Android icon. Its native code is left out in `mobile/package.json`, because it competes with Firebase for notification taps.
- Left out on purpose: profile photos (blocked by the same storage rules problem), language (English only) and delivery zones.

**Left over from the old app:** `nativePushPlatform.ts` on the server still knows "capacitor"; remove it, with its test, the next time notification functions are published. The guides in `docs/` about privacy, Google Play and device testing still describe the old app; rewrite them in step 9.

**Redesign, before step 8 (2026-12-28):** white pages in LIA orange, the same shades as the website, with the road from the website's sign-in on Home and the account pages (`mobile/src/components/Road.tsx`). The logo's green is only a small accent, such as the cart count. Behavior stays the same. Order, each group approved by the owner before the next: shared parts, Home and the account pages' frame (approved), store, category, product and search (approved), cart, address, checkout and order confirmed (approved), orders, order help and refund (approved), sign-in, profile, notifications and support (approved).

- Colors, font name, page margin and heading style are in `mobile/src/theme.ts`. Don't write colors in pages.
- Use `Text` from `@/components/Text`, never React Native's: it sets the Figtree font. The font is built into the app by `mobile/app.config.ts`, so a new weight needs a rebuild.
- Every page draws its own top, mostly with `TopBar`; the stack's header is off. It is white on every page (the owner's choice, 2026-12-28); orange is left for Home's banner card, sign-in and order confirmed. "Stores near you" and saved stores use `StorePhotoCard`: the banner, then pictures of the store's products to swipe. Lists of links use `Menu`. Pages with text boxes use `FooterScreen` or `AuthScreen`; both keep the box being typed in above the keyboard and the floating button (`useShowInput`). For white status bar icons use `LightStatusBar`, never the stack's `statusBarStyle`.
- Added before step 8, because only the website had them: "Order from another area" (`request-area.tsx`; the server calls it an Order Zone), "Where you can order" on Profile, and the profile photo (`services/profilePhoto.ts`). Storage rules can't read LIA's database, which is named `default`, not `(default)`, so the rules for profile and refund photos no longer look there; the callables check instead (published 2026-12-28). The driver rules no longer have that lookup either (2026-12-31). For a store contract, `prepareAdminStoreContractUpload` puts the contract's id in the administrator's token (`contractUploadId`), and the rule lets them upload only that one.
- The empty cart (`EmptyCart`) has the one playful animation: `HungryBag`, where real products jump into a LIA bag. It stops when the page is covered or the phone asks for less motion. Only the text and one button are under it (the owner's choice).
- Signed out, every page shows `SignInPrompt`: the road card, the two buttons, then what an account is for.
- Buttons at the bottom of a page float over it, slightly see-through, with no bar behind them (the owner's rule). Use `FooterScreen`, `CartBar` or `FloatingBar`, and leave space at the end of the page.
- Icons come from `Icon`. Copy new shapes from Lucide into `mobile/src/components/iconShapes.ts`; don't use text characters such as ★ or ›.
- Home's top card (`Banner`) changes by itself: each of the nearest stores with one real product, a different one every time it comes around, in an order that is new each time the app starts. It is always LIA orange. In the admin, Home promotions has only three entries, each with its own page (the owner's choice): the top card's stores, the promotion cards (`/promotions/cards`) and store sales. The admin takes stores off the card there (`settings/homeTopCard` keeps only the hidden ones, so a new store shows by itself), and picks the speed, how many stores take turns and, for each store, when it starts and ends; the app follows those dates by itself (`outsideDates`), without a timer on the server; with every store off, the card is gone and Home starts white. Saving in the admin writes `publicSignals/home`, which open apps follow (`useHomeContent`), so changes show within seconds. Never add claims LIA can't prove, such as "popular".
- The admin's promotions are colorful moving cards below "Stores near you" (`PromotionCards`, `PromotionArt`), the only place that isn't LIA orange. Their colors and 18 pictures are in `shared/config/promotionLooks.ts` and the movement in `promotionMotion.ts`, which the admin's preview uses too; the server has a copy of the picture names. The admin form picks a picture and color from words in the title (`pictureForTitle`). When one ends, the app hides it at that moment and `syncShipday`, the every-minute timer, turns it off. They are only messages, except one with `freeDeliveryFromCents`: while it shows, that amount replaces the usual free delivery amount everywhere (`functions/src/services/freeDeliveryPromotion.ts`, used by `getMarketplacePricing` and checkout). The form reads the amount from the message (`shared/config/promotionOffer.ts`, copied on the server) and refuses two different amounts. A new promotion can start from a ready one (`src/utils/promotionIdeas.ts`); the form then asks only what its words need (`promisesIn`). Ready texts never promise a discount, because checkout has none. They move by themselves (`useAutoSlide`, shared with the top card). The admin picks the speed and how many go in a row (`settings/homePromotions`); the next rows go between the stores' products and before “Farther away” (`promotionRows`). A promotion about some stores keeps them in `storeIds`, and its button opens `/stores` with only those; its `targetPath` stays `/home`. Free delivery on a first order is a separate rule (below); there is no student discount.
- A grocery product page ends with up to three rows of other products from the same store (`shared/product/suggestionRows.ts`, for the website's pop-up too): its category, what is on sale, then a mix. Never from another store, because an order comes from one. Restaurant dishes have none (the owner's choice).
- Home and grocery pages show the category icons chosen in admin (`CategoryTiles` with `icons`), not pictures of products.
- Home keeps stores that deliver here on top ("Stores near you" and their products). Stores that are too far away are only at the end, under "Farther away", as `StorePhotoCard`.
- Home's address, cart and search float over the page without a bar (`HomeHeader`). Their tint is orange over the orange card and white, with dark text and status bar icons, once the card has scrolled away.
- The tab bar is our own on both phones (`TabBarFrame`): it floats, shrinks while scrolling down and opens on the way up. It uses Apple's glass on iOS 26 and newer (`expo-glass-effect`) and `expo-blur` elsewhere. The phones' own bars are hidden in `(tabs)/_layout.tsx`: the iPhone's doesn't reliably shrink or open again. The chosen tab is marked by a drop of glass that flows to the next one. Once the cart has something, an orange round cart button stands apart on the bar's right and shrinks with it (the owner's choice). A new tab must be added in both files. Every tab's page that scrolls needs `useTabBarScroll` and `useTabBarSpace`.
- A grocery store's page (`GroceryStore`) has the store's banner up to the top of the phone and a search floating below, with the cart and its count beside it (`StoreSearchBar`). Every product card shows the price first and has the white "+", which opens a stepper and folds into a dark "2 ×" (`AddButton`).
- A grocery store has the same delivery or pickup choice as a restaurant, but smaller (`StoreOrderType` with `small`, the owner's choice).
- What a grocery store has on sale is the first category icon, which opens `/store/[storeId]/sale`, never a row of its own: the same product would show twice with its count, and the cart looks wrong (the owner's choice). When the icons scroll away, a line of categories (`SectionTabs`) takes their place under the store's name; tapping one shows only that category on the same page (`StoreFilter`), and "All" shows everything again (the owner's choice). The icons still open pages.
- A restaurant's page (`RestaurantStore`) has a taller banner, search on top, delivery or pickup with what each one means under it (`OrderTypeInfo`: address, fee and time, or the map and when it is ready), and tabs (`SectionTabs`) for the parts of its menu, then Reviews. It shows no categories (the owner's choice, 2027-01-01). The parts come from `shared/store/restaurantMenu.ts`, for the website too: featured, most ordered (real sales only), build your own (dishes with `hasChoices`) and all items. Later, restaurants make their own parts when they add dishes. Dishes use `DishCard`, with the photo filling the square. Its first tab shows only what is on sale.
- Every store banner has "Pricing & fees" (`PricingFees`), like the website's. Its numbers come from the same prices as checkout (`useFulfillment`), never written in the page.
- Store info also shows LIA's and the store's hours (a switch, `Segments`), and the store's own website. It starts with a map card (`StoreMap`, on the shared `StreetMap`, 2026-12-28): MapLibre with OpenFreeMap's streets, which need no key and allow business use. The credit on the map is required. It is a native package, so apps built before it need a rebuild. The website's store map asks Google for a picture, but its key's API restrictions don't include the Maps Static API, so the stand-in picture shows.
- The delivery address page has the same map on top (`AddressMap`), which follows the address being typed. The phone's own address search finds the place, through a small native module, `mobile/modules/address-lookup`: no key and no location permission (`expo-location` asks for permission on Android). It is only for showing; the server still finds the address again when it is saved. Changing the module needs a rebuild.
- Order details start with the map too (`OrderMap`), above the status, and checkout has it above the address: both pins joined by LIA's road for a delivery, the store with Directions for a pickup, nothing when cancelled. The road is a drawing, not the driver's way. The places come from the order itself; `utils/mapView.ts` works out the view.
- The cart shows the store with its items, how far free delivery is, and the price line by line (`CartSummary`). A `SummaryRow` with `info` opens an explanation (`InfoSheet`, also used by Pricing & fees). Explain fees in plain words, without LIA's percentages. The Checkout button shows the total before tax.
- A customer's first order has free delivery and LIA pays the fee (`functions/src/payment/checkout/firstOrderDelivery.ts`). Cancelled orders don't count as a first order. The admin's Customer prices page turns it off (`settings/marketplacePayment.firstOrderFreeDelivery`; missing means on). The order keeps the usual fee as `waivedDeliveryFeeAmount`, so store and driver are paid as usual. When their pay is more than the customer paid, the driver's transfer comes from LIA's Stripe balance (`fromLiaBalance`), and waits when that is too low. A refund returns only what the customer paid; the driver keeps the delivery pay. Only one unpaid first-order checkout stays open per customer (`firstOrderCheckouts/{uid}`). Promotions with `firstOrderOnly` (by default those with "first order" in the title) are hidden from customers who have ordered; `watchOrder` in `MarketplaceContext` refreshes prices and Home when the order is confirmed.
- The address is shown and changed at checkout only, not in the cart (the owner's choice). Checkout goes: delivery or pickup, where and who with the map, time, items (`OrderItems`), tip, prices (`CartSummary` with `checkout`). "Schedule for later" opens `app/order-time.tsx`, which sends the chosen time back in checkout's `time` parameter. The bottom button first leads to what is missing (address, time) and only then pays.
- Delivery addresses are written from what the customer typed (`functions/src/common/deliveryAddress.ts`), because Google's text drops the house number when it only finds the street, and drivers got that. The app sends `askFirst`, so `saveCustomerDefaultAddress` answers `buildingNotFound` and the customer checks the address or saves it anyway. The website doesn't ask. Published 2026-12-28 with `getCustomerProfile`, `updateCustomerProfile`, `getCustomerStartup` and `prepareCheckoutPayment`, which also brought the mobile saved-card change.
- Orders say things in words, on white cards (the owner's choice, after rejecting orange road cards): `OrderStatus` has the status, what it means and four named steps. Lists with one answer and room for pictures use `ChoiceRows`; short ones use `Chip`. "Order again" floats like every other bottom button.
- From the website's list (2027-01-01): the last 6 searches stay on the phone only (`services/recentSearches.ts`) and go at sign-out, so the app doesn't need `saveCustomerRecentSearch`. Search loads 20 at a time. Lists with pages use `usePages`. The product page says when its sale ends (`utils/saleEnd.ts`).
- `NoInternet` covers the app while the phone has no connection (`services/network.ts`, with `expo-network`, a native package: older builds need a rebuild and until then never show it). What failed loads again by itself when the internet is back (`useBackOnline`).
- `FreshnessNote`, for categories with the freshness switch on in the admin, says customers can ask for a refund. It doesn't say "guaranteed or your money back", as the website does, because the refund policy says LIA decides on each request. Use the same words on both once the owner has decided.
- Home asks the server once per store, for the 6 nearest stores (`mobile/src/hooks/useCatalogs.ts`). With many more stores it needs one server function that answers for all of them.

## Fewer Firebase Functions

There were 310; the goal is about 90. **Step 1 is done and published (2026-12-29): 266.**
- One function reacts to each kind of document (`functions/src/triggers/documentChanges.ts`); one failing task doesn't stop the others. Add new reactions there, not as new functions. Settlements, refunds, Shipday approval and picture deletion keep their own.
- Timers: `dailyCleanup`, `hourlyReminders`, `syncShipday`. Money timers stay apart.
- Approved account deletions run once a week, Monday at 5 AM Chicago time (the owner's choice), and so do their retries.
- **Step 2 is published (2026-12-29): 95.** 205 callables are published as 36 groups, such as `adminOrders`. The code of each callable, with its own permission check, is unchanged; `functions/src/callable/groups/` has one file per group and `shared/config/functionGroups.ts` tells the website and app which group to call. Checkout, sign-in, order status and public ones stay single.
- To add a callable: write it as usual, then add its name to its group's file and to `functionGroups.ts`. A new group or single function also goes in the list in `functions/src/index.ts`. Call it by its own name with `httpsCallable` from `@/lib/serverFunctions` (website) or `callFunction` (app). Deploy the group's name.
- A function loads only its own file, when Firebase asks for it by name (`functions/src/index.ts`), so it wakes faster. Never import `index.ts`, and don't import something large, such as Stripe, in a file many functions share.
- Keep functions that need a secret key apart from those that don't: a group gets the keys of all its members.
- When a callable moves to another group: deploy the group, release the website, then delete the old function. Don't call hundreds of functions at once to test them; Google answers "Rate exceeded".
- Only the website uses `getCustomerOrderMetrics`, `customerOrderMetricsSync`, `getCustomerFavoriteStores`, `getCustomerTermsStatus` and `saveCustomerRecentSearch` (since 2027-01-01 not even the website uses that last one). They stay until step 10 decides whether the new website needs them: without them, 90.

## Database reads and indexes

The database is Firestore **Enterprise**. It makes no indexes by itself and doesn't complain about a missing one: it reads the whole collection and bills it. Timers that did so read about 150,000 a day with no customers.
- Every new query needs its index in `firestore.indexes`: first the fields compared with `==` or `in`, then the sorted or ranged one. An index also helps queries that use only its first fields. Tiny collections, such as `homePromotions`, don't need one.
- This matters most for the timers (`functions/src/scheduler`, `claid/pollClaidImageJobs.ts`, `email/resendEmailDelivery.ts`). Publish indexes with `--only firestore:indexes`.
- Orders from checkouts that were never paid stay `pending`. Ask for `checkoutStatus == "confirmed"` in the query, not after it.

## Customer, store, driver and admin addresses

They are at `customer.liamarketplace.com`, `store.liamarketplace.com`, `driver.liamarketplace.com` and `admin.liamarketplace.com`; `www.liamarketplace.com` only presents LIA. On this computer `http://admin.localhost:3000` and so on. They are all one project and one Vercel release.

- **A new customer page outside `src/app/(customer)` must be added to `CUSTOMER_PAGE`** in `src/proxy.ts`; the website sends those to the customer site, so links in emails and saved notifications keep working. On the website, link to customer pages with `<a>`: `Link` can't open another site.
- Anyone can look at Home, search, stores and products and fill a cart (`OPEN_PAGES` in `src/app/(customer)/layout.tsx`); only checkout, saving a store and account pages ask to sign in, and then return to that page (`src/services/auth/nextPage.ts`). The phone app works the same way (the owner's choice).
- A guest's cart stays on their device for 48 hours (`services/cart/guestCart.ts` on the website, `mobile/src/services/guestCart.ts`) and joins the account's cart at sign-in (`joinCarts` in `shared/cart/guestCart.ts`): the same store is combined, another store's cart is replaced and the customer is told. The device's copy is removed only after the account has saved it. A guest's cart shows the subtotal and no fees.
- Without an address, show no distance, time or delivery fee: they are 0 in the data, not free. Use `DeliveryNeedsAddress`.

- The pages stay in `src/app/admin`, `src/app/store` and `src/app/driver`. `src/proxy.ts` shows them without that first part in the address and sends old links there. The names are in `src/config/sites.ts`.
- **A new page for store owners must be added to `STORE_WORKSPACE_PAGES`** in `src/config/sites.ts`. Any other `/store/<id>` is a store seen by customers.
- Links between pages of one site have no `/admin`, `/store` or `/driver`: write `/products`, not `/store/products`. Server functions, emails, Stripe and saved notifications still use `/admin/...`, `/store/...` and `/driver/...`; pass such a link through `withoutSitePrefix`.
- From the admin, store and driver sites only `/legal` pages lead to the website; add any new public page they link to in `src/proxy.ts`.
- Each site has its own sign-in (`src/app/admin-login`, `store-login` and `driver-login`). Signing in on one doesn't sign in on another. The admin accepts only an email and password, no Google or Apple (the owner's choice). Stores and drivers create their account at `/register` on their own site; the customer site's `/register` is only for customers (`src/components/auth/CreateAccount.tsx`). Email verification and password reset stay on the website, which then sends the person back (`src/services/auth/signInSite.ts`).
- Each address must also be allowed in Vercel, Cloudflare (DNS) and Firebase sign-in, and in the Google keys if they are ever limited to websites.

## Admin lists

Admin pages read only what the administrator asks for, 15 rows at a time.
- Orders, Payouts & refunds and Customers load no list when they open; it takes a search or a filter. To-do lists (applications, requests) open with what is waiting.
- On the server use `listRows` in `functions/src/admin/adminLists.ts`. Put the filter in the query, with an index. `accept` is for what the database can't filter; it stops after 300 records and the page shows "Keep looking".
- On the page use `usePagedList`, `AdminList` and `AdminSearchForm` (`components/admin/list`). Searches run with the button or Enter, never while typing.
- `searchedOrders` finds orders by number, customer, store or driver. Payouts and refunds are found through their orders.
- Payment records (`paymentLedger`, `paymentTransfers`, `paymentRefunds`, `paymentSettlements`) save dates as ISO text. Comparing them with a `Timestamp` finds nothing.
- "To review" applications still read every store or driver, because the status also depends on each document's review. They come all at once (at most 200), so the next pages read nothing.

## Customer website redesign

Mostly white, large pictures, plain words, and orange only for what is chosen, the main button and sale badges (the owner's choice, 2027-01-01, after rejecting an orange top). Each part is shown to the owner before the next one.
- [x] **1. Frame, Home, store and cart** (2027-01-01)
- [x] **2. Checkout** on one page, with the total beside it (2027-01-01)
- [x] **The order page** with its four stops on the road, help and support history, and **the list of orders** (2027-01-01)
- [x] **Product pop-up, and the grocery page like a restaurant's** (2027-01-01)
- [x] **Search** (2027-01-01)
- [x] **Notifications** at the side of the page, like the cart (2027-01-01)
- [ ] **3. The other pages:** support, account. They still have the old design

- `CustomerShell` is the top, the left menu, the phone's floating menu and the footer. A redesigned page is added to `IN_SHELL` in `src/app/(customer)/layout.tsx` and draws none of these itself.
- The address comes from `useCustomerAddress`; `change()` opens the form, or the sign-in page for a guest. Every page starts again when it changes.
- Home's menu and categories are the same page with `?show=`, `?category=` or `?promotion=`. It asks for the products of only the 6 nearest stores, like the app.
- Delivery or pickup is chosen at the top of Home (`useWayToOrder`, remembered while the tab is open). Pickup shows only stores where it is possible, also the far ones. A store starts with that choice.
- `TopCard`, below the categories, is the one orange card on Home, with a square picture (the owner's choice), and follows the admin's top card like the app does; both pick the products with `shared/store/topCard.ts`.
- A store that is too far looks like any other, under "Farther away", and its categories stay in the row (the owner's choice); sales, products and the top card are only of stores that can serve the customer. Opening it, or the "+" on its products on Home, shows `FarStoreDialog`, with both places on a map. The app does the same with `FarStoreSheet`, once per visit and address.
- Pop-ups use `Dialog` (`components/customer/ui`). Maps use `StreetMap`: MapLibre with OpenFreeMap, free and without a key, and the credit must stay. It loads only when a map shows. The map doesn't follow an address while it is typed, only once it is saved.
- "All" is always the first category, on Home and in a store, and means everything. A category that is itself named "All" (`isNamedAll`) isn't listed a second time; in its store it is the part called "Menu" or "Products".
- A row (`Row`) cuts off what sticks out of it, so give its cards a `border`, never a `ring`.
- A product opens in a pop-up over the page (`ProductDialog`, the owner's choice): wide with details and rows of other products for a grocery, narrow with the choices for a dish. It is `?product=` in the address (`useOpenedProduct`), so Back closes it. Link to products with `ProductLink`; a page that wraps its content in `OpenProduct` opens them itself. `/product/<id>`, used by messages and the app's links, leads to the store with the pop-up open.
- Every store has the same top: banner, name with the search beside it, `StoreSideInfo` and `OrderWayCard`. Below it a grocery shows its categories with pictures (`StoreCategories`), which become a line of names once they scroll away; a restaurant shows its menu beside the dishes.
- A store filters in place (`?category=`, `?show=sale`) and has its cart beside the products. `CartCard` is that cart, and also the one at the side of every customer page (`CartSide`, the owner's choice): open it with `CartLink` or `openCart`, never as a page. It is `?cart=open` in the address, so Back closes it; `/cart` leads to the cart's store with it open. A fee is explained next to its name while the mouse is on it, or after a tap (`FeeInfo`), never in a pop-up with a button (the owner's choice). The cart's rules are in `useCartCheckout`.
- A restaurant's page is its whole menu in parts, with names that lead to them (`useMenuPlace`), and a search beside its name. `OrderWayCard` says what delivery or pickup means; on a wide screen `StoreSideInfo` stands beside it, above the menu (the owner's choice). Reviews shows only the average and the number of ratings, because customers don't write text.
- Checkout is three numbered boxes (your details, delivery or pickup, payment) with `CheckoutSide` beside them. One button leads to what is missing, then opens the payment, then pays; on a phone it floats. Why it is off is said right beside it.
- An open payment belongs to exactly the order it was made for: any change closes it, and the next one asks the server again. After it opens, show only the server's prices. Nothing can be changed while a payment is on its way, and after 45 seconds without an answer `/checkout/payment-result` takes over.
- An order page starts with its four stops on the road (`OrderRoad`). Help, a refund and the support history open in pop-ups on the same page (`OrderHelp`). The server takes no help requests for cancelled orders. Never show an arrival time that nobody gave.
- What an order's status means in the customer's words, its stops and its refund steps are shared with the app in `shared/order/customerOrder.ts`. The admin has its own words (`src/utils/orderWords.ts`).
- The tip isn't taxed, so the tax estimate is asked without it. The times and tips to choose from are shared with the app (`shared/delivery/orderTimes.ts`, `shared/utils/tip.ts`).
- What opens at the right side is a `SidePanel` (`components/customer/ui`): the cart and the notifications (the owner's choice). Link to it with `SideLink`; `?notifications=open` is in the address and `/notifications` leads there. The bell counts by itself (`useUnreadNotifications`). Each notification shows the logo of the store its page is about (`useNotificationStores`), and LIA's logo for LIA's own news. Below the list are the stores with a sale, never products (the owner's choice), each with its logo filling a square; without sales, the stores near the customer (`NotificationDeals`). The app's `/notifications` has the same look. `belowTop` leaves the top of the page usable on a computer. A page that a notification may open must be in `customerRoutes.ts`, or it leads to Home.
- Search is a panel under the field at the top of every page (`SearchBox`, `SearchPanel`), not a page of its own (the owner's choice, like DoorDash): the last 6 searches and the last 2 stores opened from a search, or what fits while typing. Enter leads to the results, `/search?q=`; `/search` without words opens the panel over Home. On the results the arrow in the field leads to Home (the owner's choice); elsewhere it closes the panel.
- `SearchResults` shows stores, then the products found in each store, first where someone can order now. "See all" opens the store with the same search (`?search=`). `useMeasuredStores` works out the distances of just those stores. `StoreRow` and `OpenedProduct` (`StorePart`) are shared with Home. The old `/store/<id>/search` and `/store/<id>/category/<id>` lead to the store.
- Recent searches and stores stay in the browser only, per account, and go at sign-out (`services/search/recentSearches.ts`), with the app's rules in `shared/utils/recentSearches.ts`.
- "Hours and address" opens `StoreInfoDialog`; the old `/store/<id>/info` leads there. Pricing and fees uses plain words, without percentages.
- What the app and the website both work out from a store's products is in `shared/store/storeCatalog.ts`.

## LIA hours

Customers can order from a store during its own opening hours, but LIA starts and stops a little apart from them: at first 0 minutes after opening and 30 minutes before closing (the owner's choice, 2027-01-01). It counts for delivery and pickup. The admin changes both at Settings, Order times.
- On every customer page "Open" means "takes LIA orders": use `getOrderStatus` (`shared/store/orderHours.ts`), never `getStoreStatus`. It works in the store's time zone. The server has the same rules in `functions/src/common/orderHours.ts`; a test compares them.
- Saving the setting copies it to every store's public profile (`orderHours`). Product search has no copy and uses 0 and 30.
- Checkout refuses an order for now outside LIA hours, and offers scheduled times only inside them.
- A store's own website is optional (`websiteUrl`), in its application and settings. `readWebsite` accepts only http and https.

## Store sales

A store puts its own products on sale at `/promotions` on the store site and pays for the discount. It needs no approval (the owner's choice); every administrator gets a notification and can turn a sale off at `/promotions/stores` in the admin.
- A sale is one `storeSales/{id}` document (`functions/src/callable/storeSales.ts`, `services/storeSales.ts`). Its products carry a copy as `promotion`, so prices follow the dates by themselves. A product is in one sale at a time. Never write `promotion` anywhere else; `mutateStoreProduct` ignores it.
- Two kinds: a discount, or "Buy 1, get 1 free" (`bogo`): every second one of a cart line is free, a restaurant's extras are paid on each. Stores can't offer free delivery, because checkout never gave it.
- Add up a cart line with `shared/product/lineTotal.ts` and an ordered one with `orderLineTotal`, never with price times quantity. Checkout counts in `payment/pricing/productSale.ts`; a test compares both.
- `syncShipday` looks each minute for sales whose `dueAt` has come. It sends one message a few minutes after the start, only to customers the store can deliver to, at most one a week per store, and takes an ended sale off its products.
- Home shows one card per store (`SaleCard`), which opens `/store/[storeId]/sale`. The preview's `onSale` stops at 20 products; `getCustomerStoreProducts` with `onSale: true` gives all of them in pages.
- Product promotions with an id like "promotion-…" are from before; a new sale takes their place.

## Speed of the store, driver and admin sites

LIA's server functions sleep after about 15 minutes without use and take 3 to 6 seconds to wake up (measured 2026-12-31); awake they answer in 0.1 to 0.4. So these sites never wait for them one after another.
- `HeadStart` (`components/auth`) asks for the page's data while `RoleGuard` still checks the account. Once the store is open, `wakeStorePages` loads the main pages in the background. Add a new main page to both (`services/store/storeHeadStart.ts`).
- `wakeFunction` wakes a function without running or reading anything, by sending only the check a browser sends before a call. `NEXT_ON_PAGE` in the same file lists what someone may need next on a page, such as accepting an order. Add a function there when it has a group of its own.
- `services/store/storeData.ts` keeps what each page showed last, in memory and per account. A page shows it at once and always loads it again. Everything is forgotten after any call whose name starts with a word such as save, update or delete (`CHANGES` in `src/lib/serverFunctions.ts`): name a new call that changes something that way.
- The driver site works the same way (`services/driver/driverHeadStart.ts`, `lastDriverPage`). Its pages show an older copy, but forms wait for the new one.
- The admin works the same way (`services/admin/adminHeadStart.ts`, 2027-01-01), but loads nothing ahead: it only wakes the functions of the pages that administrator may open, because some of its lists read every store or driver. A new admin page goes in `USED_BY` there. Write a lookup with `adminRead` (`services/admin/adminRead.ts`): `.last` is the older copy for lists and reports, `.fresh` always asks. Every admin call that doesn't start with get or search makes the site forget older copies.
- The sign-in page wakes what signing in needs while someone types (`wakes` on `WorkspaceLogin`).
- Forms (settings, a product, a sale) don't show an older copy, because a refresh would replace what is being typed, or old values could be saved over new ones.
- One function for all store pages was rejected (2026-12-31): it would give every page the Stripe, Shipday and Google keys. Later, keep the main functions awake when real stores join (a monthly cost).

## Driver site redesign

The website where drivers apply, see their pay and keep their documents. New orders come in the Shipday app, so it has no "Go online" and no map. Each part is shown to the owner before the next one starts.
- [x] **1. Home and the menu** (2026-12-31): the shared side menu on computers, a floating bar on phones (`DriverTabBar`). `utils/driverTodos.ts` decides what a driver must fix; Home's orange card shows the first one.
- [x] **2. Earnings** (2026-12-31): seven days at a time (`getDriverWorkspaceEarnings`), with a column for each day; tapping one shows only that day. A delivery (`DeliveryPayRow`, also on Home) opens to its delivery pay and tip. The tip comes from the order; the rest of the transfer is delivery pay. Money taken back after a refund is not shown yet
- Every list has Previous and Next (the owner's choice): `PagedList` for one that is already loaded, `NotificationsView` (shared with the store site) for Alerts.
- [x] **3. Documents and Account** (2026-12-31): `/documents` shows how each one stands, LIA's reason when it was refused, and one form to send it again (front and back of the license together). Account is a menu of small pages under `/settings/`. A page that edits something waits for the newest data (`DriverSummaryContent form`). Never write LIA's share on a page: it is set in the admin
- [x] **4. Applying to drive** (2026-12-31): `/onboarding` is one list of six steps, each with its own page. The first must be saved before the others open, because it makes the driver's record. `DriverApplicationProvider` loads the application once for all of them. `utils/driverApplication.ts` works out what is done, from the same rules as the server's `requireComplete`; change both together. Photos take a moment to be saved, so the list asks again by itself. `/pending-approval` shows how each document and the bank stand, and lets a driver send a refused photo again. Stripe always returns to `/onboarding/stripe`, also for approved drivers, who are sent on to `/settings/bank`

Later, a big project of its own: a LIA Driver phone app together with driver management in the admin (the owner's mockups are not in git).

## Admin redesign

Each part is shown to the owner before the next one starts. Page addresses stay the same, and an old one leads to its new page.
- [x] **1. Menu and top bar** (2027-01-01): nine rows, three of them groups that open (`src/config/adminNavigation.ts`, `components/admin/shell`). A group with one page left for an administrator shows that page. Notifications are the bell. Use the menu's names for the pages everywhere. The search at the top (⌘K) goes to pages and settings while typing, and looks in LIA only when asked (`searchAdminWorkspace`, for administrators with System status)
- [x] **2. Home** (2027-01-01): what waits for this administrator, in the order to do it (`utils/adminHome.ts`), the orders under way as stops on the road, the last 7 days and totals. `getAdminWorkspaceOverview` answers in two parts, because every page asks for the first: `queue` (the menu's counts) and `home`. Add a new kind of waiting work to both `queue` and `adminTodos`
- [x] **3. Orders and Requests** (2027-01-01): on Orders, the five stops on the road are the filter, with the same counts as Home (`useOrdersUnderWay`). `utils/orderWords.ts` says where an order is in plain words; use it in the admin instead of `ORDER_STATUS_CONFIG` labels. An order page starts with `OrderHero`.
  - Requests is one page, `/requests`, for support, refund claims and account deletions (`config/requestTypes.ts`), whoever waits longest first (`getAdminRequests`). Each request has its own page, `/requests/<support|refund|deletion>/<id>`, and each kind its own permission (`mayOpen`). The old addresses lead there; keep them, because saved notifications use them. A request is shown as late after 3 days (`utils/waitingTime.ts`).
  - `OrangeTop` is the orange top with the road, shared with Home.
  - Not used by the website anymore: `getAdminRefundClaims` and `getAdminAccountDeletionRequests`. Remove them the next time their groups are published.
- [x] **4. Stores, Drivers and Customers** (2027-01-01): the server says what each store or driver waits for (`functions/src/admin/applicationSteps.ts`, by the same rules as the approval callables; change them together), and `utils/applications.ts` says it in plain words. The lists put LIA's turn first, the longest wait leading. Approved stores are cards with their banner; approved drivers show a document that runs out within 30 days.
  - A store, driver or customer page is an `AccountPage`: parts that open one at a time, and a card beside them that stays in view. `ReviewDocuments` shows what to check large, with what to look for; the rest is one line each.
  - A store counts as approved only when LIA approved it, not when just its documents are.
  - Customers opens with who asks to order from another area (`getAdminAreaRequests`), also on Home and in the menu; everyone else still needs a search or a filter.
- [x] **5. Money** (2027-01-01): Payouts & refunds opens with what failed or is stuck (`FixFirst`), with the reason and "Try again" for who may use System status (`RetryDialog`, shared with it); the rest is found by a search or a status, and a status lists the payments day by day. LIA revenue shows where the money customers paid went (`revenueParts`, which adds up to all of it); Daily check doesn't load the revenue. Reports has one chart for orders or money. `Segments` is the switch between two to four ways to see the same thing.
- [x] **6. Marketplace** (2027-01-01): Home promotions shows a drawing of the app's Home (`HomeDrawing`) with a number on each of its three parts, beside the three links. Forms with a preview keep it in a card beside them, together with Save (`BannerForm`, `CategoryForm`, the top card); on a phone Save comes last. Catalog's parts each say at the top how they stand; categories without a tax type come first, because stores can't sell in them. A delivery zone is an `AccountPage`. `AdminFormCard`, `BackLink` and `CatalogHelp` are the shared pieces. "Ready categories" offers about 100 categories LIA doesn't have yet (`config/categoryIdeas.ts`, pictures in `public/images/categories` from Microsoft's Fluent emoji, MIT; the license is beside them). Each group shares one tax type, so things usually taxed in another way need a group of their own. Alcohol, tobacco and medicine are left out on purpose: selling them needs licenses.
- [x] **7. Settings** (2027-01-01): the menu shows what each setting is now (`utils/settingsSummary.ts`). A page that changes money or times is a form with a card beside it (`MeaningCard`) that says, while typing, what the numbers mean for one order. System status says at the top what is wrong and leads to it. Add a new settings page to `config/adminSettingsPages.ts`.

## Support chat

Customers, stores and drivers choose between chat and email when they ask LIA something (the owner's choice). Website visitors without an account only have email. The pages: `SupportRequestView` in the admin; `SupportChat` in the store's Settings, the driver's Help and the customer site's `/contact-support`; `contact-support`, `support-chat/[id]` and `support-history` in the app.
- Every conversation has a support number, from 1001 (`functions/src/common/supportRequests.ts`, counter `supportCounters/number`). The admin can search for it.
- When an administrator presses "Done", the conversation closes and moves to Support history, on every side. Nobody can write in it anymore; only an administrator opens it again. People ask something new instead.
- A chat never sends an email, only notifications (the owner's choice). In an email conversation each answer goes out by email. Requests without a choice (older ones, old app builds) are chats for stores and drivers and email for customers and visitors.
- Messages come only from callables (`functions/src/callable/accountSupport.ts`). People outside LIA never get private notes or an administrator's name.
- Notifications open one conversation with `?chat=<id>`.
- New messages arrive without a timer: the browser follows `supportSignals/<id>`, a tiny document with only times, and asks for the messages when `messageAt` or `changedAt` (closed or opened again) is newer. `ownerSeenAt` shows "Seen" to LIA. Never put text in it.
- `updatedAt` of a request means since when it waits. Notes, assigning and more messages from a store that already waits don't change it, because the list is sorted by it.
- Administrators are told only about the first message after their answer. The other side gets a notification for every answer.
- A message is shown at once; `unsavedLines` in `shared/utils/chat.ts` drops it when the server has it, so "Try again" never sends it twice.
- Help with one order (`orderSupportRequests`) is still separate: it is on the order's page, not in Requests.

## Order ticket

"Print ticket" on a store's order prints the paper for the bag (`OrderTicket`, `PrintTicketDialog` in `src/components/store/orders`; the design is the owner's mockup): 80 mm, 58 mm or Letter, remembered on the device.
- Never put prices, the address, a phone number or the full last name on it. Black and white only, because receipt printers have no gray.
- While the print window is open, only `[data-print-ticket]` prints. A receipt is one page as long as the ticket, measured on the screen.
- Its QR code is for the customer (the owner's choice, 2026-12-31). It opens `/o/<order id>` on the customer site, which says nothing about the order and leads to `/orders/<id>`, where they sign in. Printed tickets keep that address, so it must always work. It is set in `src/config/customerApp.ts` and moves to liaeats.app once the owner has it.
- At release (step 9): fill in the two download links in that file, and let `/o/<id>` open the installed app (the association files on the website, the links in `mobile/app.config.ts` and an `o/[orderId]` page in the app).
- The driver's name is `delivery.driverName`. `shipday.driverName` is almost always empty.

## Delivery updates

An order goes to Shipday when the store starts preparing it, and is marked ready there (green) when the store taps "Ready for driver" (the owner's choice; `functions/src/orders/shipdayFulfillmentService.ts`). When Shipday can't be reached, `syncShipday` tries again every minute for 2 hours, and first looks whether Shipday already has the order.

Shipday knows when a driver picks up and delivers; LIA asks it through its API (no webhook). While a delivery is "ready" or "on the way", an open order page in the app, the store or the admin calls `refreshDelivery` every 30 seconds, and `syncShipday` checks all active deliveries every minute. Both go through `deliverySyncService.checkOrder`, which asks Shipday at most once per 25 seconds per order (`deliveryChecks` collection). Shipday's request limit is not confirmed; to slow down, change `DELIVERY_CHECK_MS` in `shared/order/deliveryChecks.ts` and `MINIMUM_CHECK_INTERVAL_MS` together.

At delivery, `functions/src/delivery/deliveryProof.ts` copies the signature and photos into LIA's private storage, each on its own. When some are missing or fail, `syncShipday` tries again after 1, 5 and 30 minutes and 6 hours, and so does opening the order in the app or the admin during the next 30 days. `deliveryProofLinks` in the same file makes the 10-minute links for both.

## Things that are easy to get wrong

- The Firestore database is named `default`, not Firebase's usual `(default)`. In mobile, import `db` from `@/lib/firebase`.
- There is one Firebase project, `lia-store`, and it is live. Local apps read and write real data. Stripe is in test mode locally.
- On the website, use `DateInput` (`components/ui`) for every date or time, never `<input type="date">`: an iPhone shows an empty one as a blank box and lets it grow out of its card. `TextField` on the driver site uses it by itself.
- If new styles are missing after `npm run build`, delete `.next` and build again: an old cache can leave them out.
- Pushing to `main` releases the website. It does not deploy Firebase Functions; those are deployed by name.
- `shared/` must not import React, Next.js, Firebase or anything outside itself; a test checks this. Some `src/` files are one-line pointers to it, so edit the `shared/` file. Mobile imports it as `@shared/...`.
- More than one Claude session may be working in this folder. Check `git status` first, and leave files you did not change alone.
- The server shows a visible push only for the platforms in `functions/src/notification/nativePushPlatform.ts`.
- Add mobile packages with `npx expo install`, never plain `npm install`. Plain npm can pull versions Expo 58 cannot build.
- After changing Expo or Firebase versions, open the iPhone app. Firebase's setup tool doesn't know Expo 58's startup file and only prints a warning, so `mobile/app.config.ts` starts Firebase itself.
- `mobile/ios` and `mobile/android` are generated and not in git. Change `mobile/app.config.ts`, never those folders.
- The store's products page first reads saved summaries (`productCategorySummaries`), not the products. Any server code that lets a store change products must call `showProductChanges` before answering, or the page shows the old price or promotion.

## Checks before committing

- **Website and backend:** `npm run lint`, `npx tsc --noEmit`, `npm test` (includes `mobile/tests`), `npm --prefix functions run build`
- **Mobile:** in `mobile/`, `npm run typecheck` and `npx expo-doctor`

How to run the mobile app: [mobile/README.md](mobile/README.md).
