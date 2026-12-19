import { Cookie, LockKeyhole, PenLine } from "lucide-react";
import css from "./legal.module.css";

const symbols = {privacy: LockKeyhole, terms: PenLine, cookies: Cookie};

export function DocumentArt({kind}:{kind?:string}) {
  const Symbol = symbols[kind as keyof typeof symbols] ?? PenLine;
  return <div aria-hidden="true" className={css.art}>
    <div className={css.stack}>
      <div className={css.back}/>
      <div className={css.middle}/>
      <div className={css.paper}>
        <div className={css.fold}/>
        <div className={css.mark}><i/></div>
        <div className={css.lines}><i/><i/><i/><i/></div>
      </div>
      <div className={css.seal}><Symbol strokeWidth={2.2}/></div>
    </div>
  </div>;
}
