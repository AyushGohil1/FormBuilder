import { requireAuth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { notFound } from "next/navigation";
import Link from "next/link";

async function getResponse(responseId: string, formId: string, userId: string) {
    const response = await prisma.response.findUnique({
        where: {
            id: responseId,
        },
        include: {
            form: true,
            user: {
                select: {
                    email: true,
                },
            },
            answers: {
                include: {
                    question: {
                        include: {
                            options: true,
                        },
                    },
                    selectedOption: true,
                    selectedOptions: {
                        include: {
                            option: true,
                        },
                    },
                },
                orderBy: {
                    question: {
                        order: "asc",
                    },
                },
            },
        },
    });

    if (!response || response.form.ownerId !== userId || response.formId !== formId) {
        return null;
    }

    return response;
}

export default async function ResponseDetailPage({
    params,
}: {
    params: Promise<{ id: string; responseId: string }>;
}) {
    const session = await requireAuth();
    const userId = session.user.id;
    const { id, responseId } = await params;

    const response = await getResponse(responseId, id, userId);

    if (!response) {
        notFound();
    }

    return (
        <div className="min-h-screen bg-zinc-50 dark:bg-black">
            <main className="max-w-4xl mx-auto px-4 py-8">
                <div className="mb-6">
                    <Link
                        href={`/forms/${id}/responses`}
                        className="text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-50 mb-2 inline-block"
                    >
                        ← Back to Responses
                    </Link>
                    <h1 className="text-3xl font-bold text-zinc-900 dark:text-zinc-50">
                        Response Details
                    </h1>
                    <div className="mt-2 text-sm text-zinc-600 dark:text-zinc-400">
                        Submitted: {new Date(response.createdAt).toLocaleString()}
                        {response.user && ` • By: ${response.user.email}`}
                        {response.form.isQuizEnabled && response.score !== null && (
                            <span className="ml-2 font-semibold text-blue-600 dark:text-blue-400">
                                Score: {response.score} points
                            </span>
                        )}
                    </div>
                </div>

                <div className="bg-white dark:bg-zinc-900 rounded-lg shadow p-6 space-y-6">
                    {response.answers.map((answer) => {
                        const question = answer.question;
                        let answerDisplay: React.ReactNode = null;
                        let isCorrect: boolean | null = null;

                        if (question.type === "SHORT_TEXT" || question.type === "LONG_TEXT") {
                            answerDisplay = <p className="text-zinc-900 dark:text-zinc-50">{answer.text}</p>;
                        } else if (question.type === "MULTIPLE_CHOICE" || question.type === "DROPDOWN") {
                            answerDisplay = (
                                <p className="text-zinc-900 dark:text-zinc-50">
                                    {answer.selectedOption?.label || "No selection"}
                                </p>
                            );
                            if (response.form.isQuizEnabled) {
                                isCorrect = answer.selectedOption?.isCorrect || false;
                            }
                        } else if (question.type === "CHECKBOX") {
                            const selectedLabels = answer.selectedOptions.map((ao) => ao.option.label);
                            answerDisplay = (
                                <div>
                                    {selectedLabels.length > 0 ? (
                                        <ul className="list-disc list-inside text-zinc-900 dark:text-zinc-50">
                                            {selectedLabels.map((label, idx) => (
                                                <li key={idx}>{label}</li>
                                            ))}
                                        </ul>
                                    ) : (
                                        <p className="text-zinc-500">No selections</p>
                                    )}
                                </div>
                            );
                            if (response.form.isQuizEnabled) {
                                const correctOptionIds = question.options
                                    .filter((opt) => opt.isCorrect)
                                    .map((opt) => opt.id);
                                const selectedOptionIds = answer.selectedOptions.map((ao) => ao.optionId);
                                isCorrect =
                                    correctOptionIds.length === selectedOptionIds.length &&
                                    correctOptionIds.every((id) => selectedOptionIds.includes(id));
                            }
                        }

                        return (
                            <div
                                key={answer.id}
                                className="border-b border-zinc-200 dark:border-zinc-800 pb-4 last:border-0 last:pb-0"
                            >
                                <div className="flex items-start justify-between mb-2">
                                    <h3 className="text-lg font-medium text-zinc-900 dark:text-zinc-50">
                                        {question.prompt}
                                    </h3>
                                    {response.form.isQuizEnabled && (
                                        <div className="flex items-center gap-2">
                                            <span className="text-sm text-zinc-500">
                                                {question.points} pts
                                            </span>
                                            {isCorrect !== null && (
                                                <span
                                                    className={`px-2 py-1 rounded text-xs font-medium ${
                                                        isCorrect
                                                            ? "bg-green-100 dark:bg-green-900 text-green-800 dark:text-green-200"
                                                            : "bg-red-100 dark:bg-red-900 text-red-800 dark:text-red-200"
                                                    }`}
                                                >
                                                    {isCorrect ? "Correct" : "Incorrect"}
                                                </span>
                                            )}
                                        </div>
                                    )}
                                </div>
                                <div className="ml-4">{answerDisplay}</div>
                            </div>
                        );
                    })}
                </div>
            </main>
        </div>
    );
}
