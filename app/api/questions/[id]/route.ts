import { NextRequest, NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { QuestionType } from "@prisma/client";

// Update question
export async function PATCH(
    request: NextRequest,
    { params }: { params: Promise<{ id: string }> }
) {
    try {
        const session = await requireAuth();
        const userId = session.user.id;
        const { id } = await params;

        const body = await request.json();

        // Verify ownership through form
        const question = await prisma.question.findUnique({
            where: { id },
            include: {
                form: true,
            },
        });

        if (!question || question.form.ownerId !== userId) {
            return NextResponse.json({ error: "Not found" }, { status: 404 });
        }

        const updated = await prisma.question.update({
            where: { id },
            data: {
                prompt: body.prompt,
                required: body.required,
                points: body.points,
                order: body.order,
            },
        });

        return NextResponse.json(updated);
    } catch (error) {
        console.error("Error updating question:", error);
        return NextResponse.json(
            { error: "Failed to update question" },
            { status: 500 }
        );
    }
}

// Delete question
export async function DELETE(
    request: NextRequest,
    { params }: { params: Promise<{ id: string }> }
) {
    try {
        const session = await requireAuth();
        const userId = session.user.id;
        const { id } = await params;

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

        await prisma.question.delete({
            where: { id },
        });

        return NextResponse.json({ success: true });
    } catch (error) {
        console.error("Error deleting question:", error);
        return NextResponse.json(
            { error: "Failed to delete question" },
            { status: 500 }
        );
    }
}
