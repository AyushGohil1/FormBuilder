import { requireAuth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { redirect } from "next/navigation";

export default async function CreateFormPage() {
    const session = await requireAuth();
    const userId = session.user.id;

    // Create a new form and redirect to edit page
    const form = await prisma.form.create({
        data: {
            ownerId: userId,
            title: "Untitled Form",
            description: "",
        },
    });

    redirect(`/forms/${form.id}/edit`);
}
