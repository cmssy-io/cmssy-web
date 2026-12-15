import { CmssyLink } from "./cmssy-locale";
import styles from "./action-link.module.css";

export function ActionLink({
  href,
  label,
  onClick,
  compact = false,
  className,
}: {
  href: string;
  label: string;
  onClick?: () => void;
  compact?: boolean;
  className?: string;
}) {
  return (
    <CmssyLink
      href={href}
      onClick={onClick}
      className={[styles.action, className].filter(Boolean).join(" ")}
      data-compact={compact}
    >
      {label}
      <svg
        aria-hidden="true"
        width="1.25em"
        height="1.25em"
        viewBox="0 0 24 24"
        fill="none"
      >
        <path
          d="M4.5 19.5 19 5M8 5h9.75C18.44 5 19 5.56 19 6.25V16"
          stroke="currentColor"
          strokeWidth="2.25"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    </CmssyLink>
  );
}
