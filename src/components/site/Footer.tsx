import { Link } from "@tanstack/react-router";
import { Instagram, Facebook, Mail, Phone, Youtube, Music2 } from "lucide-react";
import { Logo } from "./Logo";
import { useSiteSettings, mailLink, telLink } from "@/lib/site-settings";

export function Footer() {
  const { settings } = useSiteSettings();
  const socials: { href: string; label: string; Icon: typeof Instagram }[] = [
    { href: settings.instagram, label: "Instagram", Icon: Instagram },
    { href: settings.facebook, label: "Facebook", Icon: Facebook },
    { href: settings.tiktok, label: "TikTok", Icon: Music2 },
    { href: settings.youtube, label: "YouTube", Icon: Youtube },
  ].filter((s) => s.href);
  return (
    <footer className="mt-24 border-t border-border bg-secondary/60">
      <div className="container-zeina grid gap-12 py-16 md:grid-cols-4">
        <div className="space-y-4">
          <Logo />
          <p className="max-w-xs text-sm leading-relaxed text-muted-foreground">
            {settings.tagline}
          </p>
        </div>

        <div>
          <h4 className="eyebrow mb-4">Shop</h4>
          <ul className="space-y-2 text-sm text-foreground/80">
            <li>
              <Link to="/shop" search={{ cat: "skin" }}>
                Skin Care
              </Link>
            </li>
            <li>
              <Link to="/shop" search={{ cat: "hair" }}>
                Hair Care
              </Link>
            </li>
            <li>
              <Link to="/shop" search={{ cat: "body" }}>
                Body Care
              </Link>
            </li>
            <li>
              <Link to="/shop">All Products</Link>
            </li>
          </ul>
        </div>

        <div>
          <h4 className="eyebrow mb-4">Company</h4>
          <ul className="space-y-2 text-sm text-foreground/80">
            <li>
              <Link to="/articles">Tips & Articles</Link>
            </li>
            <li>
              <Link to="/contact">Contact</Link>
            </li>
          </ul>
        </div>

        <div>
          <h4 className="eyebrow mb-4">Get in Touch</h4>
          <ul className="space-y-2 text-sm text-foreground/80">
            {settings.phone && (
              <li className="flex items-center gap-2">
                <Phone size={14} />
                <a href={telLink(settings.phone)} className="hover:underline">
                  {settings.phone}
                </a>
              </li>
            )}
            {settings.email && (
              <li className="flex items-center gap-2">
                <Mail size={14} />
                <a href={mailLink(settings.email)} className="hover:underline">
                  {settings.email}
                </a>
              </li>
            )}
          </ul>
          {socials.length > 0 && (
            <div className="mt-4 flex gap-3 text-foreground/70">
              {socials.map((s) => (
                <a
                  key={s.label}
                  href={s.href}
                  target="_blank"
                  rel="noreferrer"
                  aria-label={s.label}
                  className="hover:text-foreground"
                >
                  <s.Icon size={18} />
                </a>
              ))}
            </div>
          )}
        </div>
      </div>

      <div className="border-t border-border/60">
        <div className="container-zeina py-6 text-xs text-muted-foreground flex flex-col sm:flex-row gap-2 justify-between">
          <span>
            © {new Date().getFullYear()} {settings.siteName}. All rights reserved.
          </span>
          {/* changed: replaced tagline with designer credit per request */}
          <span>
            Design by{" "}
            <a
              href="https://www.rwabett.com"
              target="_blank"
              rel="noreferrer"
              className="hover:text-foreground hover:underline"
            >
              Rwabett
            </a>
          </span>
        </div>
      </div>
    </footer>
  );
}
