import Link from "next/link";
import { Mail, MapPin, MessageCircle, Phone } from "lucide-react";
import { Container } from "@/components/ui/Container";
import { LogoMark } from "./Logo";
import { footerNav, site, whatsappLink } from "@/content/site";

export function Footer() {
  const year = new Date().getFullYear();

  return (
    <footer data-site-footer className="mt-auto bg-ink-950 text-ink-300">
      <Container className="py-16">
        <div className="grid gap-12 lg:grid-cols-[1.4fr_2fr]">
          <div>
            <div className="flex items-center gap-2.5">
              <LogoMark />
              <span className="font-display text-lg font-extrabold tracking-tight text-white">
                {site.name}
              </span>
            </div>
            <p className="mt-4 max-w-sm text-sm leading-relaxed text-ink-400">
              {site.description}
            </p>

            <ul className="mt-6 space-y-2.5 text-sm">
              <li className="flex items-center gap-2.5">
                <Phone className="size-4 shrink-0 text-brand-400" />
                <span>{site.phoneDisplay}</span>
              </li>
              <li className="flex items-center gap-2.5">
                <Mail className="size-4 shrink-0 text-brand-400" />
                <a href={`mailto:${site.supportEmail}`} className="hover:text-white">
                  {site.supportEmail}
                </a>
              </li>
              <li className="flex items-center gap-2.5">
                <MapPin className="size-4 shrink-0 text-brand-400" />
                <span>{site.addressLine}</span>
              </li>
            </ul>

            <a
              href={whatsappLink(`Hi ${site.name}, I have a question about the test series.`)}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-6 inline-flex items-center gap-2 rounded-full bg-emerald-500/15 px-4 py-2.5 text-sm font-semibold text-emerald-300 ring-1 ring-inset ring-emerald-500/30 transition-colors hover:bg-emerald-500/25"
            >
              <MessageCircle className="size-4" />
              Chat on WhatsApp
            </a>
          </div>

          <div className="grid gap-10 sm:grid-cols-3">
            {footerNav.map((column) => (
              <div key={column.heading}>
                <h3 className="text-xs font-bold uppercase tracking-[0.14em] text-white">
                  {column.heading}
                </h3>
                <ul className="mt-4 space-y-3 text-sm">
                  {column.links.map((link) => (
                    <li key={link.href}>
                      <Link href={link.href} className="text-ink-400 transition-colors hover:text-white">
                        {link.label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>

        <div className="mt-14 flex flex-col gap-4 border-t border-white/10 pt-8 text-xs text-ink-500 sm:flex-row sm:items-center sm:justify-between">
          <p>
            © {year} {site.legalName}. All rights reserved.
          </p>
          <p>
            Not affiliated with any government recruitment board. Always verify details
            against the official notification.
          </p>
        </div>
      </Container>
    </footer>
  );
}
