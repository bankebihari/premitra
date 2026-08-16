import type { Metadata } from "next";
import { LegalPage } from "@/components/site/LegalPage";
import { site } from "@/content/site";

export const metadata: Metadata = {
  title: "Refund Policy",
  description: `When a refund is possible on ${site.name} and how to request one.`,
};

export default function RefundPolicyPage() {
  return (
    <LegalPage
      eyebrow="Legal"
      title="Refund Policy"
      description="Digital content unlocks the moment we approve you, so refunds are limited. Here is exactly when we will and will not refund, written plainly."
      updated="Not yet finalised"
      sections={[
        {
          heading: "Try before you pay",
          body: [
            "Three complete tests, including a full-length mock, are free on every registered account. We ask you to use them before subscribing, precisely because refunds on digital content are limited once access is granted.",
          ],
        },
        {
          heading: "When we will refund in full",
          body: [
            "You paid twice for the same plan by mistake. We refund the duplicate.",
            "You paid but we were unable to activate your access at all, and could not fix it.",
            "You were charged an amount different from the plan price shown at the time of purchase.",
            "You paid and then asked to cancel before we approved your request and unlocked any content.",
          ],
        },
        {
          heading: "When we will not refund",
          body: [
            "Your subscription has been activated and you have accessed the paid content. Digital content cannot be returned once consumed.",
            "You changed your mind, your exam was postponed or cancelled, or your plans changed.",
            "You did not use the subscription during its validity period. Access is sold as availability for a period, not as a number of tests.",
            "Your account was suspended for sharing credentials or attempting to copy or redistribute our content.",
            "You disagree with the answer to a question. Tell us instead — if the question is genuinely wrong we correct it for everyone.",
          ],
        },
        {
          heading: "Partial situations",
          body: [
            "If the platform is unavailable for an extended period through our fault, we extend your subscription by at least the time lost rather than refunding it.",
            "If you upgrade to a longer plan, the unused value of your current plan is adjusted into the new one. Message us on WhatsApp before paying so we can calculate it.",
          ],
        },
        {
          heading: "How to request a refund",
          body: [
            `Message us on WhatsApp or email ${site.supportEmail} within 7 days of the payment.`,
            "Include your registered email address, the UPI reference or UTR number, and a one-line reason.",
            "We respond to every request. If approved, the amount is returned to the same UPI account you paid from, typically within 5 to 7 working days.",
          ],
        },
        {
          heading: "Contact",
          body: [
            `Refund questions: ${site.supportEmail} or ${site.phoneDisplay}.`,
            "We would genuinely rather fix your problem than keep money from an unhappy student. Talk to us first.",
          ],
        },
      ]}
    />
  );
}
