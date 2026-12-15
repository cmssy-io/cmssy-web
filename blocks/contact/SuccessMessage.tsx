import styles from "./letter.module.css";
import { CmssyMark } from "@/components/cmssy-mark";
import { Send, Check } from "lucide-react";

interface SuccessMessageProps {
  letter?: boolean;
  heading: string;
  message: string;
}

export function SuccessMessage({ heading, message, letter }: SuccessMessageProps) {
  return (
    <div role="status" className={letter ? styles.success : "py-8 text-center"}>
      {letter ? (
        <div aria-hidden="true" className={styles.envelope}>
          <div className={styles.flap} />
          <div className={styles.note}><CmssyMark className="w-6" /></div>
          <div className={styles.pocket} />
          <div className={styles.seal}><Check size={24} /></div>
        </div>
      ) : (
        <Send className="mx-auto mb-4 size-5 text-elektryk" aria-hidden="true" />
      )}
      <h3 className="mb-2 font-heading text-h3 font-semibold">{heading}</h3>
      <p className="text-muted-foreground">{message}</p>
    </div>
  );
}
