/**
 * Sending an SMS, with the same deliberate no-op as email.
 *
 * No SMS provider account exists yet, and opening one costs money. Rather than
 * block mobile login behind that, an unconfigured install logs the code to the
 * server. The flow works end to end in development, and the day credentials
 * are added nothing above this file changes.
 *
 * Set these to send for real (MSG91 is the usual choice for Indian numbers):
 *   SMS_API_URL, SMS_API_KEY, SMS_SENDER
 */

export type SmsResult =
  | { sent: true }
  | { sent: false; reason: "not-configured" | "failed" };

export async function sendSms(to: string, message: string): Promise<SmsResult> {
  const url = process.env.SMS_API_URL;
  const key = process.env.SMS_API_KEY;

  if (!url || !key) {
    console.warn(`[sms] no provider configured — not sending.\n  to: ${to}\n  ${message}`);
    return { sent: false, reason: "not-configured" };
  }

  try {
    const res = await fetch(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        authkey: key,
      },
      body: JSON.stringify({
        sender: process.env.SMS_SENDER ?? "PRPMTR",
        mobiles: to,
        message,
      }),
    });

    if (!res.ok) {
      console.error(`[sms] provider answered ${res.status}`);
      return { sent: false, reason: "failed" };
    }

    return { sent: true };
  } catch (error) {
    // Never rethrow: a failed SMS must not take down the sign-in page.
    console.error("[sms] send failed:", error);
    return { sent: false, reason: "failed" };
  }
}

/**
 * Indian mobile numbers, normalised to ten digits.
 *
 * Students type these every way imaginable — with +91, with a leading 0, with
 * spaces. One stored shape means the same person is one account however they
 * typed it the first time.
 */
export function normalisePhone(input: string): string | null {
  const digits = input.replace(/\D/g, "");

  const ten = digits.length > 10 ? digits.slice(-10) : digits;
  if (ten.length !== 10) return null;
  // Indian mobile numbers start 6-9; anything else is a landline or a typo.
  if (!/^[6-9]/.test(ten)) return null;

  return ten;
}
