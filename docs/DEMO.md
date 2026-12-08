# Pakka: live demo script (6–7 minutes, no slides)

**Story:** one seller, Zara of *Zara's Closet* in Lahore, and one pain: fake COD orders cost her courier money every week.
**Rule:** everything is shown live in the app. If something fails, use the backup line written under that step and keep going.

| Speaker | Part | Time |
| --- | --- | --- |
| **Hassaan Khalid** | Hook + paste-chat wow | 0:00 – 2:00 |
| **Usman Shoukat** | WhatsApp link → customer confirms → dashboard and Rs saved | 2:00 – 4:00 |
| **Yumna Aziz** | Staff permissions + courier CSV | 4:00 – 5:15 |
| **Hamna** | Architecture (spoken) + business model + close | 5:15 – 6:45 |

---

## Before you go on stage (checklist)

1. The live site is open: **https://air-webthon-competition.vercel.app**. The demo data has been reset that morning (main build session runs `npm run db:seed`).
2. **Laptop, browser window A (normal):** logged in as **owner** `owner@pakka.demo` / `pakka1234`, on `/app` (Dashboard).
3. **Laptop, browser window B (incognito / second profile):** logged in as **staff** `staff@pakka.demo` / `pakka1234`, on `/app/orders`. Two windows means no logging out on stage.
4. **Phone:** unlocked, brightness up, WhatsApp open. If you have a phone mirror or document camera, connect it. Otherwise hold the phone up and narrate.
5. **Phone number for the customer:** the sample chat's number is fictional. Before the demo, decide which real team phone plays "Hira". On stage, change the phone field in the draft to that number (see step 2.4), so **Send on WhatsApp** reaches a phone you hold.
6. Excel or Google Sheets ready to open a downloaded CSV.
7. Zoom the browser to 110–125% so the back row can read it.

---

## 0:00 – 0:45 · Hook (Hassaan)

> "This is Zara. She sells lawn suits on Instagram from her home in Lahore, about 60 orders a week, all Cash-on-Delivery.
> Every order arrives like this, as a WhatsApp chat in Roman Urdu. She copies it into a notebook by hand.
> And one parcel in four comes back. The customer refuses it, or the order was fake. Each one costs her about **Rs 350** in courier fees, and the suit sits in a warehouse for a week.
> We built **Pakka** so that never happens again. Watch."

*(No clicks yet. Laptop shows the Pakka dashboard in window A.)*

---

## 0:45 – 2:00 · Paste a chat → order (Hassaan) — **the wow, done by minute 2**

1. In the left sidebar, click the green **Paste a chat** button.
2. Click the sample chip **"Hira · Lahore · 1 suit"**. The Roman Urdu chat fills the box.
   > "A real-looking chat: salaam, the suit, the price, a name, a number, an address, a note about calling after 5."
3. Click **Read chat**.
   > "In about a second Pakka has read it: name **Hira Saleem**, phone, city **Lahore**, full address, item *maroon chiffon 3 piece suit*, **Rs 4,250**. The note about calling after 5 goes into notes."
   - Point at the badge: **"Read by AI"** or **"Read by smart rules"**.
   > "With an API key, Claude reads it. Without one, our own Roman Urdu rules engine does, so it works even offline from AI."
   - Point at the **risk preview**: "Low risk, because the address has a house number, street and block. New customer, so +10."
4. In the draft, change **Phone (WhatsApp)** to the team phone that plays Hira (from checklist item 5).
5. Click **Save order**.
   > "Saved as *Awaiting confirmation*. That took ten seconds, not three minutes, and nothing was typed by hand."

*Backup:* if **Read chat** is slow, say "it's reading" and wait. The rules engine never needs the network beyond our own server.

---

## 2:00 – 2:45 · Send the WhatsApp link (Usman)

After saving, you are on the new order's page (`/app/orders/[id]`). If not, go to **Orders** and open the newest order at the top.

1. Point at the **Pakka link** card: "Ask Hira to confirm."
2. Click **Send on WhatsApp**.
   > "WhatsApp opens with a ready message in Roman Urdu and Hira's personal confirmation link. Pakka also logs *link sent* on the timeline."
3. Press **Send** in WhatsApp (Web or Desktop) to the team phone.

*Backup:* if WhatsApp Web is not logged in, click **Preview customer page** and say "this is exactly what Hira sees". Or copy the link from the link field and open it on the phone.

---

## 2:45 – 3:30 · Customer confirms on the phone (Usman)

On the **phone**, open the link from WhatsApp. It opens `/c/<token>`.

> "Hira doesn't need an app or an account. She sees Zara's shop name, her suit, the total and her address."

1. Optional: tap **Address theek karein** to show she could fix her address, then close it.
2. Tap **Haan, order pakka hai**.
   > "Order pakka ho gaya."

Back on the **laptop** (window A), click into the order page. It refreshes when the window gets focus.

> "Status is now **Confirmed**. The timeline says *customer confirmed*, and the risk score dropped by 30 because a real person confirmed it. No phone call needed."

---

## 3:30 – 4:00 · Dashboard: the money (Usman)

1. Click **Dashboard** in the sidebar.
   > "The **Confirmed** share went up and the pipeline moved. Recent activity shows Hira confirming a minute ago."
2. Point at **RTO rate · 30d**: "This is how many parcels came back. The shaded band is the typical COD rate of 20–30%."
3. Point at **Rs saved by Pakka**.
   > "Every high-risk order cancelled *before* shipping counts as Rs 350 saved."
4. Show it live. In **Needs action**, click a **high-risk** order (red risk badge, for example a short address like "Qasim Bela wala area", or a customer who refused before). Show the **Risk** card reasons. In **Next step**, click **Cancel order** and confirm with **Yes, cancel order**. Go back to **Dashboard**:
   > "Rs saved just went up by **Rs 350**. That number is why Zara pays us."

*Backup:* if no high-risk order is in Needs action, go to **Orders**, filter risk **High**, and open one in *New* or *Awaiting*.

---

## 4:00 – 4:40 · Staff can't delete (Yumna)

Switch to **window B** (staff, Bilal).

> "Zara has a helper, Bilal. He captures and ships orders, but he shouldn't be able to delete them or see revenue."

1. Point at the sidebar: **no Team tab**.
2. Open any order. Scroll to **Delete order**. The button is **disabled**, with the text *"Only the shop owner can delete orders. Use Cancel order instead."*
3. On the **Dashboard**, the cash collected number is not shown to staff.
   > "And this isn't only hidden in the UI. Every server action checks the role again on the server. If Bilal sent the delete request by hand, the server would refuse it."
4. Optional, in window A (owner): click **Team** to show the permissions matrix and the **Add staff** form.

---

## 4:40 – 5:15 · Courier CSV (Yumna)

Back in **window A** (owner):

1. Click **Orders**.
2. Click **Courier CSV (n)**. *n* is the number of confirmed orders.
3. Open the downloaded file in Excel.
   > "Only **pakka**, confirmed orders go to the courier. These are the columns TCS, Leopards and PostEx ask for in bulk upload: consignee, phone, city, address, pieces and COD amount. Hira's order is here. The cancelled fake one is not."
   > "One more thing: if someone types a formula as their name, like `=HYPERLINK`, we neutralise it so it can't run in Excel."

---

## 5:15 – 6:00 · Architecture, spoken (Hamna)

*(Keep the app on screen. No diagram is needed.)*

> "Under the hood: **Next.js 16** with React 19 and TypeScript, deployed on **Vercel**. Data lives in **Neon Postgres**, accessed through **Drizzle ORM**.
> We wrote our own auth: passwords hashed with bcrypt, and a signed JWT in an httpOnly cookie. On every request we read the user from the database again, so a removed staff member is locked out immediately.
> Every write follows one pattern: check the user, validate with Zod, check the permission, write **only inside that user's shop**, then log an event. That log is the timeline you saw.
> The customer page has no login. It uses a 144-bit random token that opens exactly one order and only while it is waiting for confirmation.
> The chat reader uses Claude when an API key is set, and our rules engine otherwise. The **risk score is plain, explainable rules**: earlier refusals +40, weak address +20, invalid phone +30, confirmed by link −30. Every number has a reason the seller can read."

---

## 6:00 – 6:45 · Business model + close (Hamna)

> "**Free** for up to 50 orders a month, so a seller can try it with no risk.
> **Pro, Rs 999 a month**: unlimited orders, three staff, customer trust history and the Rs saved report. One avoided fake order a week saves Rs 350. Three a month (Rs 1,050) pay for Pro, and everything after that is profit.
> A **Business** plan at Rs 2,499 for bigger teams.
> Pakistan has hundreds of thousands of home sellers on Instagram and WhatsApp, and every one of them has this pain.
> Paste the chat. Get it confirmed. Ship only what's **pakka**. Thank you."

---

## Likely judge questions (two-sentence answers)

1. **Where is the data stored, and is it safe?**
   Everything is in a Neon Postgres database, accessed only from our server through Drizzle ORM. Passwords are bcrypt hashes, secrets stay in environment variables, and every query is filtered by the logged-in user's shop ID, which comes from the database, never from the browser.

2. **How do permissions actually work?**
   One function, `can(user, action)`, holds the role matrix: owner can do everything, staff can create and update orders but not delete them, manage the team or see revenue. It is checked inside every server action on the server, so hiding a button is only for convenience. A forged request still gets refused.

3. **What did AI do, and what did you build?**
   In the product, AI has one narrow job: reading a messy chat into fields when an API key is set. Our rules engine does the same job without AI and fills any gaps. Everything that touches money is deterministic code we designed and can explain: the risk score, permissions, the status flow, the confirmation link and the CSV.

4. **Why not a WhatsApp chatbot, or an inventory app?**
   A chatbot needs the WhatsApp Business API, approval and per-message fees, and sellers don't want a bot talking to their customers. Inventory apps solve stock, but the seller's real loss is fake COD orders. Pakka sits between the chat and the courier, which is exactly where the money is lost.

5. **What was the hardest part?**
   Reading real Pakistani chats: Roman Urdu, phones written five different ways, prices like "2400 wala", and addresses like "gali 3 mohalla". We built a rules parser with a test suite so it works without AI. Making the customer confirmation safe without a login, through an unguessable token that only works while the order is waiting, was the second hardest.

6. **Will it scale?**
   The app is stateless on Vercel serverless, and Neon Postgres scales separately, with indexes on shop, status and unique keys such as the confirmation token. Every query is scoped to one shop, so a seller with 200 orders a week is a small workload, and sharding or read replicas are straightforward later.

7. **How will you price it and make money?**
   Free up to 50 orders a month, Pro at Rs 999 a month, and Business at Rs 2,499 for larger teams. The pitch is simple ROI: one avoided fake order a week (about Rs 350) covers the plan, and the dashboard proves it with the Rs saved number.

8. **What's next?**
   Direct courier booking through the TCS, Leopards and PostEx APIs instead of a CSV, plus a shared refuser blacklist so a fake buyer flagged by one shop is flagged for all. After that, an Instagram DM inbox import and automatic WhatsApp reminders for orders still unconfirmed after 24 hours.
