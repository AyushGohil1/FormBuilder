import { NextRequest, NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

// Create option
export async function POST(request: NextRequest) {
    try {
        const session = await requireAuth();
        const userId = session.user.id;

        const body = await request.json();
        const { questionId, label, isCorrect } = body;

        // Verify ownership through question -> form
        const question = await prisma.question.findUnique({
            where: { id: questionId },
            include: {
                form: true,
            },
        });

        if (!question || question.form.ownerId !== userId) {
            return NextResponse.json({ error: "Not found" }, { status: 404 });
        }

        // Get max order
        const maxOrder = await prisma.option.findFirst({
            where: { questionId },
            orderBy: { order: "desc" },
            select: { order: true },
        });

        const newOrder = (maxOrder?.order ?? -1) + 1;

        const option = await prisma.option.create({
            data: {
                questionId,
                label,
                isCorrect: isCorrect ?? false,
                order: newOrder,
            },
        });

        return NextResponse.json(option);
    } catch (error) {
        console.error("Error creating option:", error);
        return NextResponse.json(
            { error: "Failed to create option" },
            { status: 500 }
        );
    }
}
