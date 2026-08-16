export type Plan = {
  id: string;
  name: string;
  price: number;
  mrp: number;
  durationLabel: string;
  durationDays: number;
  tagline: string;
  features: string[];
  notIncluded?: string[];
  popular?: boolean;
  allAccess?: boolean;
};

/**
 * A single plan, on purpose. One price is easier to explain over WhatsApp and
 * removes the "which one should I buy?" hesitation before payment.
 *
 * DURATION IS AN ASSUMPTION: 180 days. Change `durationDays` (and the matching
 * `durationLabel`) here, then re-run `npm run seed`, if you want a different
 * validity period.
 */
export const plans: Plan[] = [
  {
    id: "full-access",
    name: "Full Access",
    price: 49,
    mrp: 49, // set higher only if ₹49 is genuinely a discount off a real price
    durationLabel: "6 months",
    durationDays: 180,
    tagline: "Everything unlocked, one payment",
    allAccess: true,
    features: [
      "All 45 tests in the Computer Teacher series",
      "2,400+ practice questions",
      "Written solution for every question",
      "Full-length mocks with real exam timing",
      "Unlimited re-attempts",
      "Subject-wise weakness report",
      "New tests added during your plan",
      "WhatsApp support",
    ],
  },
];

export const subscribeSteps = [
  {
    step: 1,
    title: "Create your free account",
    detail:
      "Sign up with your email and password, or continue with Google. It takes under a minute and costs nothing.",
  },
  {
    step: 2,
    title: "Pick a plan and message us on WhatsApp",
    detail:
      "Tap Pay on WhatsApp. The message opens already filled in with your name, the plan you chose and the amount, so nothing gets mixed up.",
  },
  {
    step: 3,
    title: "Pay by UPI and upload the proof",
    detail:
      "Pay to the UPI ID we send you, then upload the payment screenshot and your UTR number on the checkout page.",
  },
  {
    step: 4,
    title: "We approve and your access opens",
    detail:
      "Our team verifies the payment and approves your request. Your tests unlock immediately — usually within a few hours.",
  },
];
