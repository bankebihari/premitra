import nodemailer from "nodemailer";
import { site } from "@/content/site";

/**
 * Sending email, with a deliberate no-op when it is not configured.
 *
 * There is no SMTP account wired up yet. Rather than make every path that
 * sends mail fail — registration, a password reset, a payment approval — an
 * unconfigured install logs the message to the server instead. Development
 * works, the Netlify build works, and the day real credentials are added
 * nothing else has to change.
 *
 * Set these to send for real:
 *   SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS, MAIL_FROM
 */

export type MailResult =
  | { sent: true }
  | { sent: false; reason: "not-configured" | "failed" };

function transport() {
  const host = process.env.SMTP_HOST;
  const user = process.env.SMTP_USER;
  const pass = process.env.SMTP_PASS;

  if (!host || !user || !pass) return null;

  const port = Number(process.env.SMTP_PORT ?? 587);

  return nodemailer.createTransport({
    host,
    port,
    // 465 is implicit TLS; everything else starts plain and upgrades.
    secure: port === 465,
    auth: { user, pass },
  });
}

export async function sendMail({
  to,
  subject,
  html,
  text,
}: {
  to: string;
  subject: string;
  html: string;
  text: string;
}): Promise<MailResult> {
  const mailer = transport();

  if (!mailer) {
    /*
      Logged rather than thrown. A password reset link printed to the server
      log is still a working reset for whoever runs the site, and it makes the
      missing configuration obvious the first time it matters.
    */
    console.warn(
      `[mail] SMTP is not configured — not sending.\n  to: ${to}\n  subject: ${subject}\n  ${text.replace(/\n/g, "\n  ")}`,
    );
    return { sent: false, reason: "not-configured" };
  }

  try {
    await mailer.sendMail({
      from: process.env.MAIL_FROM ?? `${site.name} <${process.env.SMTP_USER}>`,
      to,
      subject,
      text,
      html,
    });
    return { sent: true };
  } catch (error) {
    // Never rethrow: a failed email must not undo the thing it was announcing.
    console.error("[mail] send failed:", error);
    return { sent: false, reason: "failed" };
  }
}

/** The one shared wrapper, so every email looks like it came from the same place. */
function layout(heading: string, bodyHtml: string) {
  return `<!doctype html>
<html>
  <body style="margin:0;padding:24px;background:#f4f5f7;font-family:system-ui,-apple-system,'Segoe UI',sans-serif;color:#1c1f26">
    <div style="max-width:520px;margin:0 auto;background:#fff;border-radius:16px;padding:32px">
      <p style="margin:0 0 24px;font-size:18px;font-weight:800;letter-spacing:-0.01em">${site.name}</p>
      <h1 style="margin:0 0 16px;font-size:22px;line-height:1.3;font-weight:800">${heading}</h1>
      ${bodyHtml}
      <p style="margin:32px 0 0;font-size:12px;color:#8a909b">
        You received this because you have an account on ${site.name}.
      </p>
    </div>
  </body>
</html>`;
}

function button(href: string, label: string) {
  return `<p style="margin:24px 0">
    <a href="${href}" style="display:inline-block;background:#4338ca;color:#fff;text-decoration:none;padding:12px 24px;border-radius:999px;font-weight:600">${label}</a>
  </p>`;
}

export function welcomeEmail(name: string, loginUrl: string) {
  const first = name.split(" ")[0] || "there";
  return {
    subject: `Welcome to ${site.name}`,
    text: `Hi ${first},\n\nYour ${site.name} account is ready. Start with a free test — you do not need to pay anything to try one.\n\n${loginUrl}\n`,
    html: layout(
      `Hi ${first}, your account is ready`,
      `<p style="margin:0;font-size:15px;line-height:1.6;color:#4b5261">
         Start with a free test. You do not need to pay anything to try one,
         and your score comes with the full solution for every question.
       </p>
       ${button(loginUrl, "Take a free test")}`,
    ),
  };
}

export function resetEmail(name: string, resetUrl: string, hours: number) {
  const first = name.split(" ")[0] || "there";
  return {
    subject: `Reset your ${site.name} password`,
    text: `Hi ${first},\n\nUse this link to set a new password. It works once and expires in ${hours} hour${hours === 1 ? "" : "s"}.\n\n${resetUrl}\n\nIf you did not ask for this, ignore it — your password has not changed.\n`,
    html: layout(
      "Set a new password",
      `<p style="margin:0;font-size:15px;line-height:1.6;color:#4b5261">
         Hi ${first}, use the button below to set a new password. The link
         works once and expires in ${hours} hour${hours === 1 ? "" : "s"}.
       </p>
       ${button(resetUrl, "Set a new password")}
       <p style="margin:0;font-size:14px;line-height:1.6;color:#8a909b">
         If you did not ask for this, you can ignore it. Your password has not
         changed.
       </p>`,
    ),
  };
}

export function approvedEmail(name: string, planName: string, expiresAt: Date, url: string) {
  const first = name.split(" ")[0] || "there";
  const until = expiresAt.toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
  return {
    subject: `Your ${site.name} subscription is active`,
    text: `Hi ${first},\n\nWe matched your payment and ${planName} is now active until ${until}. Every published test is unlocked.\n\n${url}\n`,
    html: layout(
      "Your payment is approved",
      `<p style="margin:0;font-size:15px;line-height:1.6;color:#4b5261">
         Hi ${first}, we matched your payment.
         <strong>${planName}</strong> is active until <strong>${until}</strong>,
         and every published test is unlocked for you.
       </p>
       ${button(url, "Go to your tests")}`,
    ),
  };
}

export function rejectedEmail(name: string, planName: string, reason: string, url: string) {
  const first = name.split(" ")[0] || "there";
  return {
    subject: `We could not confirm your ${site.name} payment`,
    text: `Hi ${first},\n\nWe could not match your payment for ${planName}.\n\n${reason || "Please check the UPI reference you sent us."}\n\nYou can send the details again here: ${url}\n`,
    html: layout(
      "We could not confirm your payment",
      `<p style="margin:0;font-size:15px;line-height:1.6;color:#4b5261">
         Hi ${first}, we could not match your payment for
         <strong>${planName}</strong>.
       </p>
       <p style="margin:16px 0 0;font-size:15px;line-height:1.6;color:#4b5261">
         ${reason || "Please check the UPI reference you sent us."}
       </p>
       ${button(url, "Send the details again")}`,
    ),
  };
}
