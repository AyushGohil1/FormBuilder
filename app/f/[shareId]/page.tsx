import { prisma } from "@/lib/prisma";
import { notFound } from "next/navigation";
import FormSubmissionClient from "@/components/FormSubmissionClient";
import { getServerSession } from "next-auth";
import { authOptions } from "@/app/api/auth/[...nextauth]/route";

async function getForm(shareId: string) {
    const form = await prisma.form.findUnique({
        where: {
            shareId,
        },
        include: {
            questions: {
                include: {
                    options: {
                        orderBy: {
                            order: "asc",
                        },
                    },
                },
                orderBy: {
                    order: "asc",
                },
            },
        },
    });

    return form;
}

export default async function PublicFormPage({
    params,
}: {
    params: Promise<{ shareId: string }>;
}) {
    const { shareId } = await params;
    const form = await getForm(shareId);
    const session = await getServerSession(authOptions);

    if (!form) {
        notFound();
    }

    if (!form.isPublished || form.isClosed) {
        return (
            <div className="min-h-screen bg-zinc-50 dark:bg-black flex items-center justify-center">
                <div className="text-center">
                    <h1 className="text-2xl font-bold text-zinc-900 dark:text-zinc-50 mb-2">
                        Form Not Available
                    </h1>
                    <p className="text-zinc-600 dark:text-zinc-400">
                        {form.isClosed
                            ? "This form is closed and no longer accepting responses."
                            : "This form is not published yet."}
                    </p>
                </div>
            </div>
        );
    }

    // Check for single submission if user is logged in
    if (form.allowSingleSubmission && session?.user?.id) {
        const existingResponse = await prisma.response.findFirst({
            where: {
                formId: form.id,
                userId: session.user.id,
            },
        });

        if (existingResponse) {
            return (
                <div className="min-h-screen bg-zinc-50 dark:bg-black flex items-center justify-center">
                    <div className="text-center">
                        <h1 className="text-2xl font-bold text-zinc-900 dark:text-zinc-50 mb-2">
                            Already Submitted
                        </h1>
                        <p className="text-zinc-600 dark:text-zinc-400">
                            You have already submitted a response to this form.
                        </p>
                    </div>
                </div>
            );
        }
    }

    return (
        <div className="min-h-screen bg-zinc-50 dark:bg-black">
            <main className="max-w-2xl mx-auto px-4 py-8">
                <div className="bg-white dark:bg-zinc-900 rounded-lg shadow-lg p-8">
                    <h1 className="text-2xl font-bold text-zinc-900 dark:text-zinc-50 mb-2">
                        {form.title}
                    </h1>
                    {form.description && (
                        <p className="text-zinc-600 dark:text-zinc-400 mb-6">{form.description}</p>
                    )}
                    <FormSubmissionClient form={form} userId={session?.user?.id} />
                </div>
            </main>
        </div>
    );
}
