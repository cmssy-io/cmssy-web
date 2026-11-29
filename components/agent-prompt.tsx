export function AgentPrompt({ html, className = "" }: { html?: string; className?: string }) {
  if (!html) return null;
  return (
    <div
      className={`agent-prompt max-w-[47.5rem] ${className}`}
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
}
