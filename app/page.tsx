import { auth } from "@clerk/nextjs/server";
import { redirect } from "next/navigation";
import { Suspense } from "react";

async function RedirectToEditor() {
  await auth.protect();
  return redirect("/editor");
}

export default function Home() {
  return (
    <Suspense>
      <RedirectToEditor />
    </Suspense>
  );
}
