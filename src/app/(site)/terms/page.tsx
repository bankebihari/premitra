import type { Metadata } from "next";
import { LegalPage } from "@/components/site/LegalPage";
import { site } from "@/content/site";

export const metadata: Metadata = {
  title: "Terms & Conditions",
  description: `The terms that apply when you use ${site.name}.`,
};

export default function TermsPage() {
  return (
    <LegalPage
      eyebrow="Legal"
      title="Terms & Conditions"
      description={`The rules that apply when you create an account or buy a subscription on ${site.name}.`}
      updated="Not yet finalised"
      sections={[
        {
          heading: "Who we are",
          body: [
            `${site.legalName} operates this website and the test series available on it. You can reach us at ${site.supportEmail}.`,
            "We are a private educational service. We are not affiliated with, endorsed by, or connected to any government body, recruitment board or examination authority.",
          ],
        },
        {
          heading: "Your account",
          body: [
            "You must give accurate information when registering, and you are responsible for keeping your password secure.",
            "One account is intended for one student. Sharing your login, or attempting to resell access, may result in the account being suspended without a refund.",
            "You must be old enough to enter into a contract under Indian law, or have the consent of a parent or guardian.",
          ],
        },
        {
          heading: "Subscriptions and payment",
          body: [
            "Subscriptions are sold as one-time purchases for a fixed duration. Nothing renews automatically and we do not store card details.",
            "Payment is made outside the platform by UPI, arranged over WhatsApp. Your access is activated after we verify the payment and approve your request.",
            "Access begins on the date we approve your request and ends on the expiry date shown in your dashboard.",
            "We may change our prices at any time. A change never affects a subscription you have already paid for.",
          ],
        },
        {
          heading: "Use of the content",
          body: [
            "All questions, solutions, and other material on the platform belong to us and are provided for your personal study only.",
            "You may not copy, record, screenshot in bulk, redistribute, publish or sell any part of the content.",
            "Automated scraping, bulk downloading, or any attempt to extract the question bank will result in immediate termination without a refund.",
          ],
        },
        {
          heading: "What we do and do not promise",
          body: [
            "We work hard to keep our content accurate and aligned with the official syllabus, but we cannot guarantee that every question is free of error. If you find a mistake, tell us and we will correct it.",
            "We do not guarantee any result, rank or selection in any examination.",
            "Exam patterns, dates and syllabi shown here are for guidance. Always verify them against the official notification for your state or board.",
            "We aim to keep the service available at all times but cannot guarantee uninterrupted access, particularly during maintenance or events outside our control.",
          ],
        },
        {
          heading: "Suspension and termination",
          body: [
            "We may suspend or terminate an account that breaches these terms, shares credentials, or attempts to copy or redistribute our content.",
            "You may stop using the service at any time. See our Refund Policy for what happens to any remaining balance.",
          ],
        },
        {
          heading: "Privacy",
          body: [
            "We collect only what we need to run the service: your name, email address, phone number if you give it, your payment proof, and your test activity.",
            "We do not sell your personal data. Payment screenshots are used only to verify your subscription.",
          ],
        },
        {
          heading: "Changes and governing law",
          body: [
            "We may update these terms. Material changes will be announced on the site, and continuing to use the platform means you accept the updated terms.",
            "These terms are governed by the laws of India, and disputes are subject to the jurisdiction of the courts where our registered office is located.",
          ],
        },
      ]}
    />
  );
}
