import { requireAuth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { notFound } from "next/navigation";
import Link from "next/link";

async function getForm(formId: string, userId: string) {
    const form = await prisma.form.findUnique({
        where: {
            id: formId,
        },
    });

    if (!form || form.ownerId !== userId) {
        return null;
    }

    return form;
}

export default async function ResponsesPage({
    params,
}: {
    params: Promise<{ id: string }>;
}) {
    const session = await requireAuth();
    const userId = session.user.id;
    const { id } = await params;

    const form = await getForm(id, userId);

    if (!form) {
        notFound();
    }

    const responses = await prisma.response.findMany({
        where: {
            formId: id,
        },
        include: {
            user: {
                select: {
                    email: true,
                },
            },
        },
        orderBy: {
            createdAt: "desc",
        },
    });

    return (
        <div className="min-h-screen bg-zinc-50 dark:bg-black">
            <main className="max-w-7xl mx-auto px-4 py-8">
                <div className="mb-6 flex items-center justify-between">
                    <div>
                        <Link
                            href="/dashboard"
                            className="text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-50 mb-2 inline-block"
                        >
                            ← Back to Dashboard
                        </Link>
                        <h1 className="text-3xl font-bold text-zinc-900 dark:text-zinc-50">
                            Responses: {form.title}
                        </h1>
                    </div>
                    <a
                        href={`/api/forms/${id}/export.csv`}
                        className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors"
                    >
                        Export CSV
                    </a>
                </div>

                {responses.length === 0 ? (
                    <div className="text-center py-12 bg-white dark:bg-zinc-900 rounded-lg">
                        <p className="text-zinc-600 dark:text-zinc-400">
                            No responses yet.
                        </p>
                    </div>
                ) : (
                    <div className="bg-white dark:bg-zinc-900 rounded-lg shadow overflow-hidden">
                        <table className="min-w-full divide-y divide-zinc-200 dark:divide-zinc-800">
                            <thead className="bg-zinc-50 dark:bg-zinc-800">
                                <tr>
                                    <th className="px-6 py-3 text-left text-xs font-medium text-zinc-500 dark:text-zinc-400 uppercase tracking-wider">
                                        Submitted
                                    </th>
                                    <th className="px-6 py-3 text-left text-xs font-medium text-zinc-500 dark:text-zinc-400 uppercase tracking-wider">
                                        Respondent
                                    </th>
                                    {form.isQuizEnabled && (
                                        <th className="px-6 py-3 text-left text-xs font-medium text-zinc-500 dark:text-zinc-400 uppercase tracking-wider">
                                            Score
                                        </th>
                                    )}
                                    <th className="px-6 py-3 text-left text-xs font-medium text-zinc-500 dark:text-zinc-400 uppercase tracking-wider">
                                        Actions
                                    </th>
                                </tr>
                            </thead>
                            <tbody className="bg-white dark:bg-zinc-900 divide-y divide-zinc-200 dark:divide-zinc-800">
                                {responses.map((response) => (
                                    <tr key={response.id}>
                                        <td className="px-6 py-4 whitespace-nowrap text-sm text-zinc-900 dark:text-zinc-50">
                                            {new Date(response.createdAt).toLocaleString()}
                                        </td>
                                        <td className="px-6 py-4 whitespace-nowrap text-sm text-zinc-600 dark:text-zinc-400">
                                            {response.user?.email || "Anonymous"}
                                        </td>
                                        {form.isQuizEnabled && (
                                            <td className="px-6 py-4 whitespace-nowrap text-sm text-zinc-900 dark:text-zinc-50">
                                                {response.score !== null ? `${response.score} pts` : "-"}
                                            </td>
                                        )}
                                        <td className="px-6 py-4 whitespace-nowrap text-sm">
                                            <Link
                                                href={`/forms/${id}/responses/${response.id}`}
                                                className="text-blue-600 dark:text-blue-400 hover:underline"
                                            >
                                                View Details
                                            </Link>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}
            </main>
        </div>
    );
}
