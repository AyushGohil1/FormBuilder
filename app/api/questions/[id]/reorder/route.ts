import { NextRequest, NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

// Reorder question (move up or down)
export async function POST(
    request: NextRequest,
    { params }: { params: Promise<{ id: string }> }
) {
    try {
        const session = await requireAuth();
        const userId = session.user.id;
        const { id } = await params;

        const body = await request.json();
        const { direction } = body; // "up" or "down"

        // Verify ownership
        const question = await prisma.question.findUnique({
            where: { id },
            include: {
                form: true,
            },
        });

        if (!question || question.form.ownerId !== userId) {
            return NextResponse.json({ error: "Not found" }, { status: 404 });
        }

        const allQuestions = await prisma.question.findMany({
            where: { formId: question.formId },
            orderBy: { order: "asc" },
        });

        const currentIndex = allQuestions.findIndex((q) => q.id === id);

        if (direction === "up" && currentIndex > 0) {
            // Swap with previous
            const prevQuestion = allQuestions[currentIndex - 1];
            await prisma.$transaction([
                prisma.question.update({
                    where: { id },
                    data: { order: prevQuestion.order },
                }),
                prisma.question.update({
                    where: { id: prevQuestion.id },
                    data: { order: question.order },
                }),
            ]);
        } else if (direction === "down" && currentIndex < allQuestions.length - 1) {
            // Swap with next
            const nextQuestion = allQuestions[currentIndex + 1];
            await prisma.$transaction([
                prisma.question.update({
                    where: { id },
                    data: { order: nextQuestion.order },
                }),
                prisma.question.update({
                    where: { id: nextQuestion.id },
                    data: { order: question.order },
                }),
            ]);
        }

        return NextResponse.json({ success: true });
    } catch (error) {
        console.error("Error reordering question:", error);
        return NextResponse.json(
            { error: "Failed to reorder question" },
            { status: 500 }
        );
    }
}
