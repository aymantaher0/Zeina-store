import { Link } from "@tanstack/react-router";
import { useSiteSettings } from "@/lib/site-settings";

export function Logo({ className = "" }: { className?: string }) {
  const { settings } = useSiteSettings();
  return (
    <Link
      to="/"
      aria-label={settings.siteName}
      className={`inline-flex items-center gap-2 ${className}`}
    >
      {settings.logoUrl ? (
        <img
          src={settings.logoUrl}
          alt={settings.siteName}
          width={120}
          height={120}
          className="h-14 w-auto object-contain"
        />
      ) : (
        <span className="font-serif text-xl text-foreground">{settings.siteName}</span>
      )}
    </Link>
  );
}
