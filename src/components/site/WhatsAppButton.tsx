import { useSiteSettings, waLink } from "@/lib/site-settings";

export function WhatsAppButton() {
  const { settings } = useSiteSettings();
  if (!settings.whatsapp) return null;
  return (
    <a
      href={waLink(settings.whatsapp)}
      target="_blank"
      rel="noreferrer"
      aria-label="WhatsApp"
      className="fixed bottom-6 right-6 z-50 inline-flex h-12 w-12 items-center justify-center rounded-full bg-foreground text-background shadow-lg shadow-foreground/20 transition-transform hover:scale-105"
    >
      <svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor" aria-hidden>
        <path d="M19.1 4.9A10 10 0 0 0 4.3 18.3L3 21l2.8-.7A10 10 0 1 0 19.1 4.9zm-7.1 16a8 8 0 0 1-4.1-1.1l-.3-.2-1.6.4.4-1.6-.2-.3a8 8 0 1 1 5.8 2.8zm4.4-6c-.2-.1-1.4-.7-1.6-.8-.2-.1-.4-.1-.6.1-.2.2-.6.8-.7 1-.1.2-.3.2-.5.1-1.4-.7-2.3-1.3-3.2-2.9-.2-.4.2-.4.6-1.2.1-.2 0-.3 0-.5l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5c-.2 0-.5.1-.7.3-.2.2-.9.9-.9 2.2s.9 2.5 1 2.7c.1.2 1.7 2.7 4.2 3.7 1.5.6 2 .7 2.7.6.4-.1 1.4-.6 1.6-1.1.2-.5.2-1 .1-1.1-.1-.1-.3-.2-.5-.3z" />
      </svg>
    </a>
  );
}
