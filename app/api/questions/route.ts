import { NextRequest, NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { QuestionType } from "@prisma/client";

// Create question
export async function POST(request: NextRequest) {
    try {
        const session = await requireAuth();
        const userId = session.user.id;

        const body = await request.json();
        const { formId, type, prompt, required, points } = body;

        // Verify form ownership
        const form = await prisma.form.findUnique({
            where: { id: formId },
        });

        if (!form || form.ownerId !== userId) {
            return NextResponse.json({ error: "Not found" }, { status: 404 });
        }

        // Get max order
        const maxOrder = await prisma.question.findFirst({
            where: { formId },
            orderBy: { order: "desc" },
            select: { order: true },
        });

        const newOrder = (maxOrder?.order ?? -1) + 1;

        const question = await prisma.question.create({
            data: {
                formId,
                type: type as QuestionType,
                prompt,
                required: required ?? false,
                points: points ?? 0,
                order: newOrder,
            },
        });

        return NextResponse.json(question);
    } catch (error) {
        console.error("Error creating question:", error);
        return NextResponse.json(
            { error: "Failed to create question" },
            { status: 500 }
        );
    }
}
