"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabaseClient";
import { useRouter } from "next/navigation";

type Bookmark = {
    id: string;
    title: string;
    url: string;
    created_at: string;
};

export default function BookmarksPage() {
    const router = useRouter();

    const [loading, setLoading] = useState(true);
    const [userId, setUserId] = useState<string | null>(null);
    const [userEmail, setUserEmail] = useState<string | null>(null);

    const [bookmarks, setBookmarks] = useState<Bookmark[]>([]);

    const [title, setTitle] = useState("");
    const [url, setUrl] = useState("");

    const [saving, setSaving] = useState(false);
    const [deletingId, setDeletingId] = useState<string | null>(null);

    const fetchBookmarks = async () => {
        const { data, error } = await supabase
            .from("bookmarks")
            .select("id, title, url, created_at")
            .order("created_at", { ascending: false });

        if (error) {
            alert(error.message);
            return;
        }

        setBookmarks(data ?? []);
    };

    useEffect(() => {
        let channel: any;

        const init = async () => {
            const { data } = await supabase.auth.getSession();

            if (!data.session) {
                router.push("/");
                return;
            }

            setUserId(data.session.user.id);
            setUserEmail(data.session.user.email ?? null);

            await fetchBookmarks();
            setLoading(false);

            // realtime listener
            channel = supabase
                .channel("bookmarks-realtime")
                .on(
                    "postgres_changes",
                    { event: "*", schema: "public", table: "bookmarks" },
                    async () => {
                        await fetchBookmarks();
                    }
                )
                .subscribe();
        };

        init();

        return () => {
            if (channel) {
                supabase.removeChannel(channel);
            }
        };
    }, [router]);


    const handleAddBookmark = async () => {
        if (!userId) return;

        if (!title.trim() || !url.trim()) {
            alert("Please enter both title and URL");
            return;
        }

        const trimmedUrl = url.trim();

        if (!trimmedUrl.startsWith("http://") && !trimmedUrl.startsWith("https://")) {
            alert("URL must start with https:// or http://");
            return;
        }


        setSaving(true);

        const { error } = await supabase.from("bookmarks").insert([
            {
                user_id: userId,
                title: title.trim(),
                url: trimmedUrl,
            },
        ]);

        setSaving(false);

        if (error) {
            alert(error.message);
            return;
        }

        setTitle("");
        setUrl("");

        await fetchBookmarks();
    };

    const handleDeleteBookmark = async (id: string) => {
        setDeletingId(id);

        const { error } = await supabase.from("bookmarks").delete().eq("id", id);

        setDeletingId(null);

        if (error) {
            alert(error.message);
            return;
        }

        await fetchBookmarks();
    };

    const handleLogout = async () => {
        await supabase.auth.signOut();
        router.push("/");
    };

    if (loading) {
        return (
            <main className="min-h-screen flex items-center justify-center">
                <p className="text-gray-600">Loading...</p>
            </main>
        );
    }

    return (
        <main className="min-h-screen bg-gray-50 px-4 py-10">
            <div className="max-w-2xl mx-auto bg-white rounded-2xl shadow p-6">
                <div className="flex items-start justify-between gap-4">
                    <div>
                        <h1 className="text-2xl font-bold text-gray-900">
                            Your Bookmarks
                        </h1>
                        <p className="mt-1 text-gray-600">
                            Logged in as:{" "}
                            <span className="font-medium text-gray-900">{userEmail}</span>
                        </p>
                    </div>

                    <button
                        onClick={handleLogout}
                        className="rounded-xl bg-black text-white px-4 py-2 font-semibold hover:opacity-90"
                    >
                        Logout
                    </button>
                </div>

                {/* Add Bookmark Form */}
                <div className="mt-8 space-y-3">
                    <input
                        value={title}
                        onChange={(e) => setTitle(e.target.value)}
                        placeholder="Bookmark title"
                        className="w-full rounded-xl border px-4 py-3 outline-none focus:ring-2 focus:ring-black"
                    />

                    <input
                        value={url}
                        onChange={(e) => setUrl(e.target.value)}
                        placeholder="Bookmark URL (https://...)"
                        className="w-full rounded-xl border px-4 py-3 outline-none focus:ring-2 focus:ring-black"
                    />

                    <button
                        onClick={handleAddBookmark}
                        disabled={saving}
                        className="w-full rounded-xl bg-black text-white py-3 font-semibold hover:opacity-90 disabled:opacity-50"
                    >
                        {saving ? "Adding..." : "Add Bookmark"}
                    </button>
                </div>

                {/* Bookmark List */}
                <div className="mt-10">
                    <h2 className="text-lg font-bold text-gray-900">Saved</h2>

                    {bookmarks.length === 0 ? (
                        <p className="mt-3 text-gray-600">No bookmarks yet.</p>
                    ) : (
                        <ul className="mt-4 space-y-3">
                            {bookmarks.map((b) => (
                                <li
                                    key={b.id}
                                    className="rounded-2xl border p-4 flex items-start justify-between gap-4"
                                >
                                    <div className="min-w-0">
                                        <p className="font-semibold text-gray-900 truncate">
                                            {b.title}
                                        </p>

                                        <a
                                            href={b.url}
                                            target="_blank"
                                            rel="noreferrer"
                                            className="text-sm text-blue-600 hover:underline break-all"
                                        >
                                            {b.url}
                                        </a>
                                    </div>

                                    <button
                                        onClick={() => handleDeleteBookmark(b.id)}
                                        disabled={deletingId === b.id}
                                        className="shrink-0 rounded-xl border border-gray-300 bg-white px-3 py-2 text-sm font-semibold text-gray-900 hover:bg-gray-100 disabled:opacity-60">
                                        {deletingId === b.id ? "Deleting..." : "Delete"}
                                    </button>
                                </li>
                            ))}
                        </ul>
                    )}
                </div>
            </div>
        </main>
    );
}
