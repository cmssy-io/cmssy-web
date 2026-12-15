// Some imported comparisons start with a verification date and a second byline.
// Only split a plain metadata paragraph naming the same person as the hero.
export function splitByline(body: string, author?: string) {
  const match = /^\s*<p>([^<>·&\n]{1,90}\d{4}) · ([^<>·\n]+)<\/p>/.exec(body);
  if (!author || !match || !["By ", "Autor: "].some(prefix => match[2] === prefix + author)) {
    return { body, verification: undefined };
  }
  return { body: body.slice(match[0].length), verification: match[1] };
}
