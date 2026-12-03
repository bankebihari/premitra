# PrepMitra — full flow, with the new features

This is the design we are building to. It covers the whole journey end to
end, so each feature has a place in a flow rather than being a page bolted on
the side.

**Out of scope, by decision:** a payment gateway. Payment stays manual — UPI,
then an admin approves. Everything below is built so that adding a gateway
later changes only `SubscriptionRequest`, nothing else.

---

## 1. The student journey

```
  discover ──► sign up ──► practise free ──► pay ──► study loop ──► improve
                  │                           │          │
             email / phone              admin approves    └── test ─► result ─► rank
                                                                │        │       │
                                                          bookmarks   analytics  leaderboard
```

### 1.1 Getting in

| Step | Today | After |
|---|---|---|
| Sign up | email + password, or Google | unchanged, **plus** mobile + OTP |
| Forgot password | **dead end** | emailed reset link, valid 1 hour, single use |
| Welcome | nothing | welcome email with what to do first |
| Referral | none | every account gets a code; a signup through it credits both |

Mobile OTP matters because most aspirants reach for a phone number before an
email address. It is a third provider next to Credentials and Google, not a
replacement: one account can carry all three, matched on whichever identifier
is already known.

### 1.2 The study loop — the part that has to be good

This is the loop a paying student repeats, and every new feature lives in it:

```
    ┌─────────────────────────────────────────────────┐
    │                                                 │
    ▼                                                 │
  pick what to do next ──► attempt ──► result ──► what to fix
    ▲                                                 │
    │  dashboard tells them, from their own data      │
    └─────────────────────────────────────────────────┘
```

**Pick what to do next.** The dashboard stops being a list of tests and starts
being an answer to "what should I do today":

- today's daily quiz (5 questions, keeps the streak alive)
- the next unattempted test in the series
- the weakest subject, with a practice button
- bookmarked questions waiting for revision

**Attempt.** Three modes share one player:

| Mode | Timer | Scored | Counts for rank | Why |
|---|---|---|---|---|
| Test | yes | yes | yes | the real thing |
| Practice | no | yes | no | drill a subject without the clock |
| Daily quiz | no | yes | no | habit, streak |

The player gains: per-question timing (recorded, not faked), a bookmark
toggle, a note box, and Hindi options next to the English ones.

**Result.** Today it shows your score and a subject table. It gains, above
that:

- **All India Rank**, as *rank / total who attempted this test*
- **Percentile**, from the same population
- **Topper's score** and **average score**, beside yours
- **Your time vs the topper's time**, per question and overall
- per question: time taken, whether you changed your answer, video solution
  if one exists, and a discussion thread

**What to fix.** A weakness report built from *every* attempt, not one:
accuracy per subject over time, which subjects are improving, which are
sliding, and how that compares to the weightage on the syllabus page. This is
the thing the pricing page already promises.

### 1.3 Leaving and coming back

- in-app notifications when a new test is published in a series they own
- email when their payment is approved, so they stop refreshing the page
- a streak that survives a missed day once (grace), because a streak that
  snaps on the first slip gets abandoned
- installable as a PWA, so it sits on the home screen like an app

---

## 2. The admin journey

Admins already manage series, tests, questions, plans, coupons, requests,
users and the syllabus. They gain:

| Screen | What they get |
|---|---|
| Dashboard | attempts per day, pass rate, revenue, active subscriptions |
| Tests | a results tab: who attempted, the score spread, the hardest questions |
| Questions | a video-solution URL, and Hindi options alongside English |
| Questions | "most-missed" flag, so a badly-worded question is easy to find |
| Notifications | compose a message to everyone, or to one series' subscribers |
| Discussion | see and answer student doubts, delete abuse |
| Daily quiz | pick the questions, or let it pull from a subject |

Nothing here needs a new concept: it is all reads over data the student
journey already writes.

---

## 3. What has to change underneath

### 3.1 New models

| Model | Holds | Why not a field on something existing |
|---|---|---|
| `Bookmark` | user, question, test | queried by user across all tests |
| `QuestionNote` | user, question, body | edited independently of the attempt |
| `Discussion` | question, user, body, parent | a tree, not a scalar |
| `Notification` | user (or audience), title, body, read | fan-out, needs its own lifecycle |
| `DailyQuiz` | date, questions | one per day, shared by everyone |
| `Streak` | user, current, longest, lastDate | written daily, read constantly |
| `Referral` | code, owner, redeemed by | needs a unique index of its own |
| `VerificationToken` | identifier, token, expiry, purpose | password reset and OTP both use it |

### 3.2 Changes to existing models

- **`Attempt.answers[].timeSpentSec`** — already in the schema, always written
  as `0`. The player will send real seconds, because rank comparison, the
  topper-time line and the per-question report all read it and all three are
  worthless without it.
- **`Attempt.rank` / `.percentile` / `.totalCandidates`** — snapshotted at the
  moment they are first computed, then refreshed as more people attempt. A
  student's rank must not silently change every time they open an old result
  with no explanation; the page shows when it was last recomputed.
- **`Attempt.mode`** — `TEST` | `PRACTICE` | `DAILY`. Only `TEST` counts for
  rank, and only `TEST` is what the series progress bar measures.
- **`Question.videoUrl`**, **`Question.optionsHi`** — the second already
  exists and is always empty; the importer will fill it.
- **`Series.examId`** — today `Series.exam` is free text, so a second exam
  cannot group its series. It becomes a reference to the `Exam` rows we just
  built, with the old string kept as a fallback label.
- **`User.referralCode`**, **`.phone` verified flag**, **`.notifyBy`**.

### 3.3 Rank — how it is actually computed

Rank is the one piece with a real design decision in it.

Computing it on every result page view means a full scan of every attempt for
that test, every time. With one test and forty students that is free; with
forty tests and four thousand students it is not.

So: rank is computed **on submit**, for the submitting attempt only, with a
single `countDocuments` of attempts that scored higher. That is one indexed
count, not a scan, and it is correct at the moment of submission. A scheduled
pass — or the next submission on the same test — refreshes the stored totals.
Ties share a rank, standard competition ranking (1, 2, 2, 4).

Percentile is `(candidates_below / total) * 100`, rounded to one decimal,
which is what every other platform shows and what students compare.

Only submitted `TEST` attempts count. Practice and daily quiz never pollute
the ranking, and a student's own re-attempt replaces their earlier one rather
than giving them two places on the board.

### 3.4 Email and SMS

Neither exists today — there is no mail library in the project at all.

- **Email**: one `sendMail` function over SMTP, configured by environment
  variables. With no credentials set it logs to the console instead of
  throwing, so development and the Netlify build never depend on it.
- **SMS/OTP**: the same shape — one `sendSms` behind an interface. A provider
  (MSG91, Twilio) is an account you have to open and pay for; until the
  credentials exist, the code path works and prints the OTP to the server log.

**This is the one thing that needs something from you**: SMTP credentials for
email, and an SMS provider account if mobile OTP is to work for real users.
Everything else ships without any account being opened.

---

## 4. Order of work

Each phase leaves the site working. Nothing is half-wired at the end of a
phase.

| # | Phase | Unlocks |
|---|---|---|
| 1 | Per-question timing, `Attempt.mode`, `Series.examId` | everything below |
| 2 | Rank, percentile, leaderboard | the headline students compare |
| 3 | Comparison with topper and average | makes the result page useful |
| 4 | Cumulative analytics, weakness report | the promise already on the pricing page |
| 5 | Bookmarks, notes | revision |
| 6 | Practice mode, previous-year archive | daily usage outside the test |
| 7 | Daily quiz, streaks | the habit |
| 8 | Email: reset, welcome, approval | fixes a dead end for locked-out users |
| 9 | Mobile OTP, notifications, referral | reach |
| 10 | Video solutions, PDF export, discussion, Hindi options | depth |

Phase 1 is first because three separate features read `timeSpentSec` and all
of them are meaningless while it is hard-coded to zero.
