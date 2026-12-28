import { Ghost } from "lucide-react";
import type { ReactNode } from "react";

import { ExampleArchitecture } from "@/components/auth/example-architecture";

const FEATURES = [
  "Describe a system in plain English and get a first architecture.",
  "Refine it with your team on a shared real-time canvas.",
  "Turn the finished design into a Markdown technical spec.",
];

export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <div className="grid flex-1 lg:grid-cols-2">
      <aside className="hidden flex-col justify-between gap-10 border-r border-surface-border bg-brand-dim px-12 py-10 lg:flex xl:px-16">
        <div className="flex items-center gap-2 text-copy-primary">
          <Ghost aria-hidden className="size-5 text-brand" />
          <span className="text-sm font-semibold">Ghost AI</span>
        </div>
        <div className="w-full max-w-xl 2xl:max-w-3xl [@media(max-height:680px)]:hidden">
          <ExampleArchitecture />
        </div>
        <div className="flex max-w-md flex-col gap-5">
          <p className="text-3xl leading-tight font-semibold tracking-tight text-balance text-copy-primary">
            Sketch the architecture before you build it.
          </p>
          <ul className="flex flex-col gap-2 text-sm text-copy-secondary">
            {FEATURES.map((feature) => (
              <li key={feature}>{feature}</li>
            ))}
          </ul>
        </div>
      </aside>
      <main className="flex items-center justify-center px-5 py-6">{children}</main>
    </div>
  );
}
