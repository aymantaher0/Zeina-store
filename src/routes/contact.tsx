import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { Mail, Phone, MapPin, Instagram, Facebook, Youtube, Music2 } from "lucide-react";
import { toast } from "sonner";
import { useSiteSettings, waLink, mailLink, telLink } from "@/lib/site-settings";
import { useContent } from "@/lib/content";

export const Route = createFileRoute("/contact")({
  head: () => ({
    meta: [
      { title: "Contact — Zeina" },
      { name: "description", content: "Get in touch with Zeina Natural Products." },
    ],
  }),
  component: Contact,
});

function Contact() {
  const { settings } = useSiteSettings();
  const { addMessage } = useContent();
  const socials = [
    { href: settings.instagram, label: "Instagram", Icon: Instagram },
    { href: settings.facebook, label: "Facebook", Icon: Facebook },
    { href: settings.tiktok, label: "TikTok", Icon: Music2 },
    { href: settings.youtube, label: "YouTube", Icon: Youtube },
  ].filter((s) => s.href);
  const [sent, setSent] = useState(false);
  return (
    <>
      <section className="bg-secondary/50">
        <div className="container-zeina py-16 text-center">
          <span className="eyebrow">Contact</span>
          <h1 className="mt-3 font-serif text-5xl md:text-6xl">We'd love to hear from you</h1>
          <p className="mx-auto mt-4 max-w-xl text-muted-foreground">
            Questions about our products, your routine or your order — we're here to help.
          </p>
        </div>
      </section>

      <div className="container-zeina grid gap-12 py-16 md:grid-cols-[1fr_1.3fr]">
        <aside className="space-y-6">
          <div className="rounded-md border border-border bg-background p-6">
            <h3 className="font-serif text-xl">Store info</h3>
            <ul className="mt-4 space-y-3 text-sm text-muted-foreground">
              {settings.phone && (
                <li className="flex items-center gap-3">
                  <Phone size={16} />
                  <a href={telLink(settings.phone)} className="hover:underline">
                    {settings.phone}
                  </a>
                </li>
              )}
              {settings.email && (
                <li className="flex items-center gap-3">
                  <Mail size={16} />
                  <a href={mailLink(settings.email)} className="hover:underline">
                    {settings.email}
                  </a>
                </li>
              )}
              {settings.address && (
                <li className="flex items-center gap-3">
                  <MapPin size={16} /> {settings.address}
                </li>
              )}
            </ul>
            {socials.length > 0 && (
              <div className="mt-5 flex gap-3 text-foreground/70">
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
          <a
            href={waLink(settings.whatsapp)}
            target="_blank"
            rel="noreferrer"
            className="block rounded-md border border-border bg-foreground p-6 text-background"
          >
            <h3 className="font-serif text-xl">Chat on WhatsApp</h3>
            <p className="mt-2 text-sm text-background/80">For quick replies, send us a message.</p>
            <span className="mt-4 inline-block text-xs uppercase tracking-[0.22em]">
              Open chat →
            </span>
          </a>
        </aside>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            const fd = new FormData(e.currentTarget as HTMLFormElement);
            addMessage({
              name: String(fd.get("name") || ""),
              phone: String(fd.get("phone") || ""),
              email: String(fd.get("email") || "") || undefined,
              message: String(fd.get("message") || ""),
            });
            setSent(true);
            toast.success("Thank you — we'll be in touch shortly.");
            (e.target as HTMLFormElement).reset();
          }}
          className="rounded-md border border-border bg-background p-8"
        >
          <div className="grid gap-5">
            <Field label="Full Name" name="name" required />
            <Field label="Phone Number" name="phone" type="tel" required pattern="[+0-9\s]{7,}" />
            <Field label="Email (optional)" name="email" type="email" />
            <div className="grid gap-1.5">
              <label className="text-xs uppercase tracking-[0.18em] text-muted-foreground">
                Message
              </label>
              <textarea
                name="message"
                required
                rows={5}
                className="rounded-md border border-border bg-background p-3 text-sm focus:border-foreground/50 focus:outline-none"
              />
            </div>
            <button className="mt-2 rounded-full bg-foreground px-7 py-3 text-xs uppercase tracking-[0.2em] text-background hover:bg-foreground/90">
              {sent ? "Sent ✓" : "Send Message"}
            </button>
          </div>
        </form>
      </div>
    </>
  );
}

function Field({
  label,
  name,
  type = "text",
  required,
  pattern,
}: {
  label: string;
  name: string;
  type?: string;
  required?: boolean;
  pattern?: string;
}) {
  return (
    <div className="grid gap-1.5">
      <label className="text-xs uppercase tracking-[0.18em] text-muted-foreground">{label}</label>
      <input
        name={name}
        type={type}
        required={required}
        pattern={pattern}
        className="rounded-md border border-border bg-background p-3 text-sm focus:border-foreground/50 focus:outline-none"
      />
    </div>
  );
}
