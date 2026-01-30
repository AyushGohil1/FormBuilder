import { requireAuth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { notFound, redirect } from "next/navigation";
import FormEditorClient from "@/components/FormEditorClient";
import { QuestionType } from "@prisma/client";

async function getForm(formId: string, userId: string) {
    const form = await prisma.form.findUnique({
        where: {
            id: formId,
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

    if (!form || form.ownerId !== userId) {
        return null;
    }

    return form;
}

export default async function EditFormPage({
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

    return (
        <div className="min-h-screen bg-zinc-50 dark:bg-black">
            <main className="max-w-5xl mx-auto px-4 py-8">
                <FormEditorClient form={form} />
            </main>
        </div>
    );
}
