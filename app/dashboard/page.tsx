import { requireAuth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import Link from "next/link";

export default async function DashboardPage() {
    const session = await requireAuth();
    const userId = session.user.id;

    // Get all forms owned by the user
    const forms = await prisma.form.findMany({
        where: {
            ownerId: userId,
        },
        include: {
            _count: {
                select: {
                    responses: true,
                },
            },
        },
        orderBy: {
            updatedAt: "desc",
        },
    });

    return (
        <div className="min-h-screen bg-zinc-50 dark:bg-black">
            <main className="max-w-7xl mx-auto px-4 py-8">
                <div className="flex justify-between items-center mb-8">
                    <h1 className="text-3xl font-bold text-zinc-900 dark:text-zinc-50">
                        My Forms
                    </h1>
                    <Link
                        href="/dashboard/create"
                        className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
                    >
                        Create Form
                    </Link>
                </div>

                {forms.length === 0 ? (
                    <div className="text-center py-12">
                        <p className="text-zinc-600 dark:text-zinc-400 mb-4">
                            You haven't created any forms yet.
                        </p>
                        <Link
                            href="/dashboard/create"
                            className="inline-block px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
                        >
                            Create Your First Form
                        </Link>
                    </div>
                ) : (
                    <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                        {forms.map((form) => (
                            <div
                                key={form.id}
                                className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-lg p-6 hover:shadow-lg transition-shadow"
                            >
                                <h2 className="text-xl font-semibold text-zinc-900 dark:text-zinc-50 mb-2">
                                    {form.title}
                                </h2>
                                {form.description && (
                                    <p className="text-zinc-600 dark:text-zinc-400 text-sm mb-4 line-clamp-2">
                                        {form.description}
                                    </p>
                                )}
                                <div className="flex items-center gap-4 text-sm text-zinc-500 dark:text-zinc-400 mb-4">
                                    <span
                                        className={`px-2 py-1 rounded ${
                                            form.isPublished
                                                ? "bg-green-100 dark:bg-green-900 text-green-800 dark:text-green-200"
                                                : "bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-400"
                                        }`}
                                    >
                                        {form.isPublished ? "Published" : "Draft"}
                                    </span>
                                    <span>{form._count.responses} responses</span>
                                </div>
                                <div className="flex gap-2">
                                    <Link
                                        href={`/forms/${form.id}/edit`}
                                        className="flex-1 px-3 py-2 text-center text-sm bg-zinc-100 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300 rounded hover:bg-zinc-200 dark:hover:bg-zinc-700 transition-colors"
                                    >
                                        Edit
                                    </Link>
                                    <Link
                                        href={`/f/${form.shareId}`}
                                        target="_blank"
                                        className="flex-1 px-3 py-2 text-center text-sm bg-zinc-100 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300 rounded hover:bg-zinc-200 dark:hover:bg-zinc-700 transition-colors"
                                    >
                                        View
                                    </Link>
                                    <Link
                                        href={`/forms/${form.id}/responses`}
                                        className="flex-1 px-3 py-2 text-center text-sm bg-zinc-100 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300 rounded hover:bg-zinc-200 dark:hover:bg-zinc-700 transition-colors"
                                    >
                                        Responses
                                    </Link>
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </main>
        </div>
    );
}
