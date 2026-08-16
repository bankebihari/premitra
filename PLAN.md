# MCQ Prep Platform — Complete Build Plan (A to Z)

## 1. What we are building

A subscription-based MCQ practice platform.

- Visitors land on a marketing page and sign up.
- They pay **outside the app** (UPI, arranged over WhatsApp), then upload proof.
- An **admin approves** the payment, which unlocks the paid content.
- Paid users practice **MCQ test series** with a real exam-style quiz engine.
- The platform is built for **many series**, but only one is filled in now:
  **Computer Teacher Recruitment Preparation Series**.

---

## 2. Tech stack (locked in)

| Layer | Choice |
|---|---|
| Framework | Next.js 16.3.1, App Router, TypeScript, `src/` dir |
| Styling | Tailwind CSS v4 |
| Database | MongoDB Atlas (your cluster) via Mongoose |
| Auth | Auth.js / NextAuth v5 — Email+Password **and** Google, JWT sessions |
| Passwords | bcrypt hashing |
| Validation | Zod |
| Bulk import | SheetJS (`xlsx`) — reads both `.csv` and `.xlsx` |
| File upload | Payment screenshots to a local `uploads/` folder, served via an auth-protected API route |

One single Next.js project holds the landing page, user app, admin panel and the API.

---

## 3. Roles

Two roles on one login system. Same login form, different destination after sign-in.

- **USER** — default for everyone who registers.
- **ADMIN** — created by a seed script; can also be granted from the admin panel.

Enforcement happens in three places so it cannot be bypassed:
1. Middleware — blocks `/admin/*` for non-admins.
2. Every admin API route re-checks the role server-side.
3. UI hides admin links from normal users.

---

## 4. Database models

1. **User** — name, email (unique), passwordHash, image, phone, role, provider, isBlocked, createdAt
2. **Settings** (single document) — brandName, whatsappNumber, upiId, upiName, supportEmail, hero text
3. **Series** — title, slug, description, longDescription, coverImage, isPublished, order
4. **Plan** — name, seriesId (empty = all-access), price, mrp, durationDays, features[], isActive
5. **Test** — seriesId, title, description, durationMinutes, marksPerQuestion, negativeMarks, isFree, isPublished, order
6. **Question** — testId, seriesId, text, options[], correctIndex, explanation, subject, difficulty, order
7. **SubscriptionRequest** — userId, planId, amount, payerName, utr, proofPath, status (PENDING/APPROVED/REJECTED), adminNote, reviewedBy, reviewedAt
8. **Subscription** — userId, planId, seriesId, startsAt, expiresAt, status (ACTIVE/EXPIRED), sourceRequestId
9. **Attempt** — userId, testId, answers[], startedAt, submittedAt, status, score, correctCount, wrongCount, unattemptedCount, percentage

**Access rule:** a user can open a test if — they are admin, OR the test is marked free, OR they hold an ACTIVE subscription (`expiresAt > now`) that covers that series or is all-access.

---

## 5. User workflow (start to finish)

1. Visitor opens `/` — hero, features, the Computer Teacher series, pricing, FAQ.
2. Registers with email + password, **or** clicks *Continue with Google*.
3. Opens `/series/computer-teacher` — sees the test list. The free demo test is open, the rest show a lock.
4. Clicks **Subscribe** → `/pricing` → picks a plan → `/checkout/[planId]`.
5. Checkout page shows the plan, your UPI ID, and a **Pay on WhatsApp** button. That button opens WhatsApp with a pre-filled message containing their name, the plan, the amount and their user ID — so you can match the payment to the person.
6. User pays you by UPI, then fills the form on the same page: payer name, UPI reference / UTR number, and uploads the payment screenshot. Submits.
7. Status becomes **PENDING**. `/subscription` shows "Waiting for approval".
8. You approve it in the admin panel. The system creates the subscription: `startsAt = now`, `expiresAt = now + plan duration`.
9. The user's tests unlock immediately.
10. Opens a test → instructions screen → **attempt screen**: countdown timer, question palette, Save & Next, Mark for Review, Clear Response, auto-submit when time runs out.
11. Submits → result page: score, accuracy, correct/wrong/skipped, and a full solution review with the correct answer and explanation for every question.
12. `/dashboard` shows their subscription status, attempt history and progress.

---

## 6. Admin workflow

1. Signs in with the seeded admin account, lands on `/admin`.
2. **`/admin`** — dashboard: total users, pending requests, active subscriptions, revenue, attempts.
3. **`/admin/requests`** — the payment queue. See payer name, UTR, and the uploaded screenshot. **Approve** or **Reject** with a note. Approving creates the subscription.
4. **`/admin/users`** — search users, change role, block, and manually grant or extend a subscription (for cash/offline payments).
5. **`/admin/series`** — create and edit series.
6. **`/admin/series/[id]/tests`** — create and edit the tests inside a series.
7. **`/admin/tests/[id]/questions`** — add questions one by one, **and** bulk import: download the CSV template, upload a filled CSV/Excel file, preview the parsed rows, confirm.
8. **`/admin/plans`** — create and price the subscription plans.
9. **`/admin/settings`** — your WhatsApp number, UPI ID, brand name.

---

## 7. Route map

**Public:** `/` · `/series` · `/series/[slug]` · `/pricing` · `/login` · `/register`

**User (login required):** `/dashboard` · `/subscription` · `/checkout/[planId]` · `/test/[id]` · `/test/[id]/attempt` · `/result/[attemptId]`

**Admin:** `/admin` · `/admin/requests` · `/admin/users` · `/admin/series` · `/admin/series/[id]/tests` · `/admin/tests/[id]/questions` · `/admin/plans` · `/admin/settings`

**API:** `/api/auth/[...nextauth]` · `/api/register` · `/api/checkout/request` · `/api/uploads/[file]` · `/api/attempt/start` · `/api/attempt/save` · `/api/attempt/submit` · `/api/admin/*` (requests, users, series, tests, questions, import, plans, settings)

---

## 8. Build phases

Reordered at your request: the public marketing site is built first, backend second.

| Phase | Work | Status |
|---|---|---|
| 1 | **Public site** — design system, landing page, and the marketing pages: series, series detail, syllabus, exam pattern, what-you-get, pricing, FAQ, about, contact, terms, refund policy. Login/register screens as UI. | ✅ Done |
| 2 | Deps, `.env.local`, Mongoose connection, all 9 models, NextAuth (password + Google + roles), middleware, admin seed script, admin panel shell, create-user-credentials feature — and wiring the login/register forms built in Phase 1 | ✅ Code done — **blocked on MongoDB Atlas IP allowlist** before it can run |
| 3 | Checkout, WhatsApp link, proof upload, subscription status page, admin approval queue | ✅ Code done — **not yet run against a live database** |
| 4a | Admin: settings, plans CRUD, **coupon codes** | ✅ Done & tested |
| 4b | Admin: questions CRUD + CSV/Excel import; series & tests seeded from content | ✅ Done & tested |
| 4c | Admin: full series + tests CRUD at `/admin/series` | ✅ Done & tested |
| 5 | Quiz engine — instructions, timer, palette, save, submit, result + solutions | 🟡 APIs + scoring done; player UI next |
| 6 | User dashboard, attempt history, subject-wise weakness report | ⬜ Not started |
| 7 | Load the real BPSC TRE question bank, verify every flow end to end | ⬜ Not started |

## Target exam (confirmed)

**BPSC TRE 4.0 — Computer Science Teacher (Classes 11–12)**, Bihar Public Service Commission.

- 150 questions / 150 marks / **no negative marking**
- Part 1 Language 30 (qualifying only) · Part 2 General Studies 40 · Part 3 Computer Science 80
- Only **120 marks** count towards merit
- CS weightage from TRE 3.0: Digital Electronics 20%, Operating System 20%, COA 12.5%, DSA 8.75%, IoT & AI 8.75%, Networks 7.5%, Software Engineering 7.5%, DBMS 6.25%, Web 5%, E-Commerce 3.75%

Figures come from published past-paper analysis, not an official BPSC document. Every page that shows them says so.

---

## 9. Environment variables (`.env.local`, gitignored)

```
MONGODB_URI=<your Atlas string>
AUTH_SECRET=<generated>
NEXTAUTH_URL=http://localhost:3000
GOOGLE_CLIENT_ID=<from Google Cloud Console>
GOOGLE_CLIENT_SECRET=<from Google Cloud Console>
ADMIN_EMAIL=<your admin login>
ADMIN_PASSWORD=<your admin password>
```

---

## 10. What I need from you

| Item | When | Blocks what |
|---|---|---|
| MongoDB URI | ✅ provided | nothing |
| Google OAuth Client ID + Secret | before Google login can be tested | only the Google button — email/password works without it |
| Your WhatsApp number + UPI ID | before checkout is real | I will use placeholders you can change in `/admin/settings` |
| Real MCQ questions | anytime | I will seed sample questions so the engine is testable |

Nothing here blocks the build. I will use working placeholders and you swap them in the admin panel.

---

## 11. Known limitations (deliberate, for the first version)

- Payment proof files are stored on the server's disk. That works on your PC and on a normal VPS. If you later deploy to Vercel, these need to move to S3 or Cloudinary — a small, isolated change.
- No automated payment gateway. Approval is manual by design, as requested.
- No email sending (no password reset mail, no approval notification email) in v1.
