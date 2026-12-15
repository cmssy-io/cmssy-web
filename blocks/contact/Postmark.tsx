import { CmssyMark } from "@/components/cmssy-mark";
import styles from "./letter.module.css";

export function Postmark() {
  return (
    <div aria-hidden="true" className={styles.postmark}>
      <div className={styles.stamp}>
        <CmssyMark className={styles.mark} />
      </div>
      <svg viewBox="0 0 124 54" fill="none" stroke="currentColor" strokeWidth="1.5">
        {[8, 17, 26, 35, 44].map(y => (
          <path key={y} d={`M2 ${y}q15 -11 30 0t30 0t30 0t30 0`} />
        ))}
      </svg>
    </div>
  );
}
