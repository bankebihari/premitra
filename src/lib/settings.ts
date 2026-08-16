import { dbConnect } from "@/lib/mongodb";
import { Settings } from "@/models/Settings";
import { site } from "@/content/site";

export type SiteSettings = {
  brandName: string;
  whatsappNumber: string;
  upiId: string;
  upiName: string;
  supportEmail: string;
  phoneDisplay: string;
  addressLine: string;
};

const fallback: SiteSettings = {
  brandName: site.name,
  whatsappNumber: site.whatsappNumber,
  upiId: "",
  upiName: "",
  supportEmail: site.supportEmail,
  phoneDisplay: site.phoneDisplay,
  addressLine: site.addressLine,
};

/** Settings edited in the admin panel, falling back to bundled content. */
export async function getSettings(): Promise<SiteSettings> {
  try {
    await dbConnect();
    const doc = await Settings.findOne({ key: "site" }).lean();
    if (!doc) return fallback;

    return {
      brandName: doc.brandName || fallback.brandName,
      whatsappNumber: doc.whatsappNumber || fallback.whatsappNumber,
      upiId: doc.upiId || "",
      upiName: doc.upiName || "",
      supportEmail: doc.supportEmail || fallback.supportEmail,
      phoneDisplay: doc.phoneDisplay || fallback.phoneDisplay,
      addressLine: doc.addressLine || fallback.addressLine,
    };
  } catch (error) {
    console.error("[settings] falling back to bundled content:", error);
    return fallback;
  }
}

export function buildWhatsappLink(number: string, message: string) {
  return `https://wa.me/${number.replace(/\D/g, "")}?text=${encodeURIComponent(message)}`;
}
