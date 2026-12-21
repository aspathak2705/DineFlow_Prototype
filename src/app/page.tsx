"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";

export default function HomePage() {
  const router = useRouter();

  useEffect(() => {
    router.replace("/demo");
  }, [router]);

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-oat p-6 text-center text-cocoa">
      <p className="font-display text-4xl">Opening TableFlow...</p>
      <Link
        href="/demo"
        className="mt-4 rounded-[3px] border-2 border-cocoa bg-orange px-5 py-2.5 text-sm font-bold uppercase tracking-wider text-oat-light shadow-brutal-sm"
      >
        Go to Demo Hub
      </Link>
    </div>
  );
}
