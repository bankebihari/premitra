/**
 * Central place for brand + contact details.
 * Change these values and they update across every page.
 * Once the admin panel exists, these become the defaults for /admin/settings.
 */
export const site = {
  name: "PrepMitra",
  legalName: "PrepMitra Learning",
  tagline: "BPSC TRE 4.0 Computer Science Teacher test series",
  description:
    "MCQ test series for BPSC TRE 4.0 Computer Science Teacher. Built on the real question distribution from TRE 1.0, 2.0 and 3.0 — timed mocks in the full 150-question pattern, with a written solution behind every answer.",
  /*
    What the site says about itself on the page, as opposed to the search
    description above. It names no exam: the footer and the sign-in panel sit
    on every page, and a line about one exam dates the whole site the day a
    second series is added.
  */
  blurb:
    "MCQ test series built on the real exam pattern — timed mocks, instant scoring, and a written solution behind every answer.",

  // country code + number, digits only (no +, no spaces)
  whatsappNumber: "916200957173",
  supportEmail: "support@prepmitra.in", // placeholder — replace
  phoneDisplay: "+91 62009 57173",
  addressLine: "Patna, Bihar, India",

  social: {
    telegram: "https://t.me/",
    youtube: "https://youtube.com/",
    instagram: "https://instagram.com/",
  },
} as const;

export function whatsappLink(message: string) {
  return `https://wa.me/${site.whatsappNumber}?text=${encodeURIComponent(message)}`;
}

export const mainNav = [
  { label: "Test Series", href: "/series" },
  /*
    Syllabus and Exam Pattern are reachable from the footer rather than the
    top bar: six items crowded the header, and neither is what a visitor is
    looking for on the way in.
  */
  { label: "What You Get", href: "/what-you-get" },
  { label: "Pricing", href: "/pricing" },
  { label: "FAQ", href: "/faq" },
] as const;

export const footerNav = [
  {
    heading: "Prepare",
    links: [
      { label: "Test Series", href: "/series" },
      { label: "BPSC TRE 4.0 CS Series", href: "/series/bpsc-tre-computer-science" },
      { label: "Syllabus", href: "/syllabus" },
      { label: "Exam Pattern", href: "/exam-pattern" },
    ],
  },
  {
    heading: "Platform",
    links: [
      { label: "What You Get", href: "/what-you-get" },
      { label: "Pricing", href: "/pricing" },
      { label: "How to Subscribe", href: "/pricing#how-it-works" },
      { label: "FAQ", href: "/faq" },
    ],
  },
  {
    heading: "Company",
    links: [
      { label: "About Us", href: "/about" },
      { label: "Contact", href: "/contact" },
      { label: "Terms & Conditions", href: "/terms" },
      { label: "Refund Policy", href: "/refund-policy" },
    ],
  },
] as const;

/**
 * Headline numbers shown on the landing page.
 * These are placeholders — swap them for your real figures before launch.
 */
export const trustStats = [
  { value: "150", label: "Questions per full mock" },
  { value: "3", label: "Past papers analysed" },
  { value: "13", label: "Subjects covered" },
  { value: "0", label: "Negative marking" },
] as const;
