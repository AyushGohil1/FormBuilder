import { NextRequest, NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

// Update option
export async function PATCH(
    request: NextRequest,
    { params }: { params: Promise<{ id: string }> }
) {
    try {
        const session = await requireAuth();
        const userId = session.user.id;
        const { id } = await params;

        const body = await request.json();

        // Verify ownership through question -> form
        const option = await prisma.option.findUnique({
            where: { id },
            include: {
                question: {
                    include: {
                        form: true,
                    },
                },
            },
        });

        if (!option || option.question.form.ownerId !== userId) {
            return NextResponse.json({ error: "Not found" }, { status: 404 });
        }

        const updated = await prisma.option.update({
            where: { id },
            data: {
                label: body.label,
                isCorrect: body.isCorrect,
                order: body.order,
            },
        });

        return NextResponse.json(updated);
    } catch (error) {
        console.error("Error updating option:", error);
        return NextResponse.json(
            { error: "Failed to update option" },
            { status: 500 }
        );
    }
}

// Delete option
export async function DELETE(
    request: NextRequest,
    { params }: { params: Promise<{ id: string }> }
) {
    try {
        const session = await requireAuth();
        const userId = session.user.id;
        const { id } = await params;

        // Verify ownership
        const option = await prisma.option.findUnique({
            where: { id },
            include: {
                question: {
                    include: {
                        form: true,
                    },
                },
            },
        });

        if (!option || option.question.form.ownerId !== userId) {
            return NextResponse.json({ error: "Not found" }, { status: 404 });
        }

        await prisma.option.delete({
            where: { id },
        });

        return NextResponse.json({ success: true });
    } catch (error) {
        console.error("Error deleting option:", error);
        return NextResponse.json(
            { error: "Failed to delete option" },
            { status: 500 }
        );
    }
}
