import { CopyAddress, type CopyLabels } from "./CopyAddress";
import {
  Clock,
  Globe,
  type LucideIcon,
  Mail,
  MapPin,
  MessageCircle,
  Phone,
} from "lucide-react";

const ICON_MAP: Record<string, LucideIcon> = {
  mail: Mail,
  clock: Clock,
  "map-pin": MapPin,
  phone: Phone,
  chat: MessageCircle,
  globe: Globe,
};

const FALLBACK_ICONS: LucideIcon[] = [Mail, Clock, MapPin];

interface InfoCardProps {
  headingTag: "h2" | "h3";
  icon?: string;
  title?: string;
  description?: string;
  index: number;
  linkEmail?: boolean;
  copyLabels?: CopyLabels;
}

export function InfoCard({ headingTag: Heading, icon, title, description, index, linkEmail, copyLabels }: InfoCardProps) {
  const Icon =
    (icon && ICON_MAP[icon]) || FALLBACK_ICONS[index % FALLBACK_ICONS.length];

  const email = linkEmail && description && /^[^\s@]+@[^\s@]+$/.test(description) ? description : null;
  return (
    <div className="flex items-start gap-4">
      <Icon
        className="mt-0.5 size-5 shrink-0 text-elektryk"
        aria-hidden="true"
      />
      <div className="min-w-0">
        <Heading className="mb-1 font-heading text-body font-semibold">{title}</Heading>
        <p className="text-sm text-muted-foreground">{email
          ? <a className="underline underline-offset-4" href={`mailto:${description}`}>{description}</a>
          : description}</p>
      </div>
      {email && copyLabels && <CopyAddress email={email} labels={copyLabels} />}
    </div>
  );
}
