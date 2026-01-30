import Link from "next/link";
import { getServerSession } from "next-auth";
import { authOptions } from "@/app/api/auth/[...nextauth]/route";

export default async function Home() {
  const session = await getServerSession(authOptions);

  return (
    <div className="min-h-screen bg-zinc-50 dark:bg-black">
      <main className="max-w-4xl mx-auto px-4 py-16">
        <div className="text-center mb-12">
          <h1 className="text-4xl font-bold text-zinc-900 dark:text-zinc-50 mb-4">
            Form Builder Application
          </h1>
          <p className="text-lg text-zinc-600 dark:text-zinc-400">
            Create forms, surveys, and quizzes. Share them with the world.
          </p>
        </div>

        {session ? (
          <div className="text-center">
            <p className="text-zinc-600 dark:text-zinc-400 mb-6">
              Welcome back, {session.user?.email}!
            </p>
            <Link
              href="/dashboard"
              className="inline-block px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors font-medium"
            >
              Go to Dashboard
            </Link>
          </div>
        ) : (
          <div className="text-center">
            <p className="text-zinc-600 dark:text-zinc-400 mb-6">
              Sign in with Google to get started
            </p>
          </div>
        )}
      </main>
    </div>
  );
}
