export type FaqItem = { q: string; a: string };
export type FaqGroup = { group: string; items: FaqItem[] };

export const faqGroups: FaqGroup[] = [
  {
    group: "Payment & access",
    items: [
      {
        q: "How do I pay for a subscription?",
        a: "Pick a plan and tap Pay on WhatsApp. A message opens with your name, plan and amount already filled in. We reply with our UPI ID, you pay, and then you upload the payment screenshot and UTR number on the checkout page.",
      },
      {
        q: "Why is payment done on WhatsApp instead of a payment gateway?",
        a: "It keeps our costs low, which keeps your price low, and it means we verify every payment personally. You also get a direct line to us if anything goes wrong.",
      },
      {
        q: "How long does approval take?",
        a: "Usually a few hours during the day. Once we approve your request, your tests unlock immediately — you do not need to pay again or log in again.",
      },
      {
        q: "How do I know whether my request is approved?",
        a: "Your subscription page shows the live status: Pending, Approved or Rejected. If a request is rejected you will see the reason there.",
      },
      {
        q: "Will my subscription renew automatically?",
        a: "No. We do not store your card and nothing is charged automatically. Your access simply ends on the expiry date shown in your dashboard, and you renew only if you want to.",
      },
      {
        q: "What happens when my access expires?",
        a: "It simply stops, on the date shown in your dashboard. Nothing is charged automatically. If you renew, your remaining days are added on top rather than thrown away.",
      },
    ],
  },
  {
    group: "The test series",
    items: [
      {
        q: "Can I try anything before paying?",
        a: "Yes. Three tests are free for every registered user, including one full-length mock, so you can judge the quality before spending anything.",
      },
      {
        q: "How many times can I attempt a test?",
        a: "As many times as you like. Re-attempts are scored separately so you can compare them and see your improvement.",
      },
      {
        q: "Are the questions available in Hindi?",
        a: "Yes, the series is bilingual. You can switch between English and Hindi inside a test without losing your answers.",
      },
      {
        q: "Do you follow the official syllabus?",
        a: "Yes. Every question is tagged to a unit from the official syllabus, which is what makes the subject-wise weakness report accurate. Check the syllabus page for the full unit list.",
      },
      {
        q: "Is negative marking applied?",
        a: "Yes, at the same rate as the real paper. Your practice score is therefore an honest prediction rather than a flattering one.",
      },
      {
        q: "Will new tests be added?",
        a: "Yes, and any test added while your subscription is active is included at no extra cost.",
      },
    ],
  },
  {
    group: "Account & technical",
    items: [
      {
        q: "Can I log in with Google?",
        a: "Yes. You can use email and password or Continue with Google. Both lead to the same account as long as the email address is the same.",
      },
      {
        q: "Does it work on a mobile phone?",
        a: "Yes. The full test experience, including the question palette and timer, works on a phone browser. No app installation needed.",
      },
      {
        q: "What happens if my internet disconnects during a test?",
        a: "Your answers are saved as you go. Reopen the test and you will resume from where you left off, with the timer accounting for the elapsed time.",
      },
      {
        q: "Can I use one account on two devices?",
        a: "Yes, but not for two tests at the same time. One account is meant for one student.",
      },
      {
        q: "I forgot my password. What do I do?",
        a: "Message us on WhatsApp with your registered email and we will help you reset it.",
      },
    ],
  },
];

export const landingFaq: FaqItem[] = [
  faqGroups[0].items[0],
  faqGroups[1].items[0],
  faqGroups[0].items[2],
  faqGroups[1].items[2],
  faqGroups[2].items[0],
  faqGroups[0].items[4],
];
