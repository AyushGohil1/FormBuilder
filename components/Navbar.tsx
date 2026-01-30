"use client";

import Link from "next/link";
import { useSession } from "next-auth/react";
import AuthButton from "@/app/AuthButton";

export default function Navbar() {
    const { data: session } = useSession();

    return (
        <nav className="border-b border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                <div className="flex justify-between items-center h-16">
                    <div className="flex items-center gap-6">
                        <Link href="/" className="text-xl font-bold text-zinc-900 dark:text-zinc-50">
                            Form Builder
                        </Link>
                        {session && (
                            <Link
                                href="/dashboard"
                                className="text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-50"
                            >
                                Dashboard
                            </Link>
                        )}
                    </div>
                    <AuthButton />
                </div>
            </div>
        </nav>
    );
}
