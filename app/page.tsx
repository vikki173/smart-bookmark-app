"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { useRouter } from "next/navigation";

export default function HomePage() {
  const router = useRouter();
  const [checking, setChecking] = useState(true);

  useEffect(() => {
    const check = async () => {
      const supabase = createClient();

      const { data } = await supabase.auth.getSession();

      if (data.session) {
        router.push("/bookmarks");
        return;
      }

      setChecking(false);
    };

    check();
  }, [router]);

  const handleGoogleLogin = async () => {
    const supabase = createClient();

    await supabase.auth.signInWithOAuth({
      provider: "google",
      options: {
        redirectTo: `${window.location.origin}/auth/callback`,
      },
    });
  };

  if (checking) {
    return (
      <main className="min-h-screen flex items-center justify-center">
        <p className="text-gray-600">Loading...</p>
      </main>
    );
  }

  return (
    <main className="min-h-screen flex items-center justify-center bg-gray-50 px-4">
      <div className="w-full max-w-md bg-white rounded-2xl shadow p-6">
        <h1 className="text-2xl font-bold text-gray-900">Smart Bookmark App</h1>

        <p className="mt-2 text-gray-600">
          Login with Google to manage your private bookmarks.
        </p>

        <button
          onClick={handleGoogleLogin}
          className="mt-6 w-full rounded-xl bg-black text-white py-3 font-semibold hover:opacity-90"
        >
          Continue with Google
        </button>
      </div>
    </main>
  );
}
