import { DISCLAIMER } from "@/lib/labels";

export function Disclaimer() {
  return (
    <div className="mb-6 rounded-md border border-accent bg-accent/50 px-4 py-3 text-sm text-accent-foreground">
      {DISCLAIMER}
    </div>
  );
}
