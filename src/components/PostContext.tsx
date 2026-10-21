import { CornerDownRight, FileText } from "lucide-react";

/** Shows whether the text is an original post or a reply, with the text it answers. */
export function PostContext({ text, parentText, clamp = false }: { text: string; parentText?: string | null | undefined; clamp?: boolean }) {
  const isReply = !!parentText?.trim();
  return (
    <div className="space-y-2">
      {isReply ? (
        <>
          <div className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">In response to</div>
          <blockquote className={`border-l-2 border-border bg-muted px-3 py-2 text-sm text-muted-foreground whitespace-pre-wrap break-words ${clamp ? "line-clamp-3" : ""}`}>{parentText}</blockquote>
          <div className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-primary"><CornerDownRight className="size-3.5" />Reply (text under review)</div>
        </>
      ) : (
        <div className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-primary"><FileText className="size-3.5" />Original post (text under review)</div>
      )}
      <p className={`whitespace-pre-wrap break-words leading-relaxed text-foreground ${clamp ? "line-clamp-4" : ""}`}>{text}</p>
    </div>
  );
}
