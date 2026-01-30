"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Form, Question, Option, QuestionType } from "@prisma/client";

type FormWithQuestions = Form & {
    questions: (Question & {
        options: Option[];
    })[];
};

export default function FormSubmissionClient({
    form,
    userId,
}: {
    form: FormWithQuestions;
    userId?: string;
}) {
    const router = useRouter();
    const [formData, setFormData] = useState<Record<string, any>>({});
    const [errors, setErrors] = useState<Record<string, string>>({});
    const [submitting, setSubmitting] = useState(false);

    const handleChange = (questionId: string, value: any) => {
        setFormData({ ...formData, [questionId]: value });
        // Clear error when user starts typing
        if (errors[questionId]) {
            const newErrors = { ...errors };
            delete newErrors[questionId];
            setErrors(newErrors);
        }
    };

    const validate = (): boolean => {
        const newErrors: Record<string, string> = {};

        form.questions.forEach((question) => {
            const value = formData[question.id];

            if (question.required) {
                if (
                    !value ||
                    value === "" ||
                    (Array.isArray(value) && value.length === 0)
                ) {
                    newErrors[question.id] = "This field is required";
                    return;
                }
            }

            if (question.type === "MULTIPLE_CHOICE" || question.type === "DROPDOWN") {
                if (question.required && !value) {
                    newErrors[question.id] = "Please select an option";
                }
            }

            if (question.type === "CHECKBOX") {
                if (question.required && (!value || value.length === 0)) {
                    newErrors[question.id] = "Please select at least one option";
                }
            }
        });

        setErrors(newErrors);
        return Object.keys(newErrors).length === 0;
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();

        if (!validate()) {
            return;
        }

        setSubmitting(true);

        try {
            const res = await fetch(`/api/forms/${form.id}/submit`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    answers: formData,
                    userId,
                }),
            });

            if (res.ok) {
                const result = await res.json();
                router.push(`/f/${form.shareId}/success?score=${result.score || ""}`);
            } else {
                const error = await res.json();
                alert(error.error || "Failed to submit form");
            }
        } catch (error) {
            console.error("Error submitting form:", error);
            alert("Failed to submit form. Please try again.");
        } finally {
            setSubmitting(false);
        }
    };

    const renderQuestion = (question: Question & { options: Option[] }) => {
        const value = formData[question.id];
        const error = errors[question.id];

        switch (question.type) {
            case "SHORT_TEXT":
                return (
                    <div key={question.id} className="mb-6">
                        <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-1">
                            {question.prompt}
                            {question.required && <span className="text-red-500 ml-1">*</span>}
                        </label>
                        <input
                            type="text"
                            value={value || ""}
                            onChange={(e) => handleChange(question.id, e.target.value)}
                            className={`w-full px-4 py-2 rounded-lg border ${
                                error
                                    ? "border-red-500"
                                    : "border-zinc-300 dark:border-zinc-700"
                            } bg-white dark:bg-zinc-800 text-zinc-900 dark:text-zinc-50 focus:outline-none focus:ring-2 focus:ring-blue-500`}
                        />
                        {error && <p className="mt-1 text-sm text-red-500">{error}</p>}
                    </div>
                );

            case "LONG_TEXT":
                return (
                    <div key={question.id} className="mb-6">
                        <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-1">
                            {question.prompt}
                            {question.required && <span className="text-red-500 ml-1">*</span>}
                        </label>
                        <textarea
                            value={value || ""}
                            onChange={(e) => handleChange(question.id, e.target.value)}
                            rows={4}
                            className={`w-full px-4 py-2 rounded-lg border ${
                                error
                                    ? "border-red-500"
                                    : "border-zinc-300 dark:border-zinc-700"
                            } bg-white dark:bg-zinc-800 text-zinc-900 dark:text-zinc-50 focus:outline-none focus:ring-2 focus:ring-blue-500`}
                        />
                        {error && <p className="mt-1 text-sm text-red-500">{error}</p>}
                    </div>
                );

            case "MULTIPLE_CHOICE":
                return (
                    <div key={question.id} className="mb-6">
                        <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-2">
                            {question.prompt}
                            {question.required && <span className="text-red-500 ml-1">*</span>}
                        </label>
                        <div className="space-y-2">
                            {question.options.map((option) => (
                                <label
                                    key={option.id}
                                    className="flex items-center gap-2 cursor-pointer"
                                >
                                    <input
                                        type="radio"
                                        name={question.id}
                                        value={option.id}
                                        checked={value === option.id}
                                        onChange={(e) => handleChange(question.id, option.id)}
                                        className="w-4 h-4 border-zinc-300 dark:border-zinc-700 text-blue-600 focus:ring-blue-500"
                                    />
                                    <span className="text-zinc-700 dark:text-zinc-300">
                                        {option.label}
                                    </span>
                                </label>
                            ))}
                        </div>
                        {error && <p className="mt-1 text-sm text-red-500">{error}</p>}
                    </div>
                );

            case "CHECKBOX":
                return (
                    <div key={question.id} className="mb-6">
                        <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-2">
                            {question.prompt}
                            {question.required && <span className="text-red-500 ml-1">*</span>}
                        </label>
                        <div className="space-y-2">
                            {question.options.map((option) => (
                                <label
                                    key={option.id}
                                    className="flex items-center gap-2 cursor-pointer"
                                >
                                    <input
                                        type="checkbox"
                                        checked={(value || []).includes(option.id)}
                                        onChange={(e) => {
                                            const current = value || [];
                                            const newValue = e.target.checked
                                                ? [...current, option.id]
                                                : current.filter((id: string) => id !== option.id);
                                            handleChange(question.id, newValue);
                                        }}
                                        className="w-4 h-4 rounded border-zinc-300 dark:border-zinc-700 text-blue-600 focus:ring-blue-500"
                                    />
                                    <span className="text-zinc-700 dark:text-zinc-300">
                                        {option.label}
                                    </span>
                                </label>
                            ))}
                        </div>
                        {error && <p className="mt-1 text-sm text-red-500">{error}</p>}
                    </div>
                );

            case "DROPDOWN":
                return (
                    <div key={question.id} className="mb-6">
                        <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-1">
                            {question.prompt}
                            {question.required && <span className="text-red-500 ml-1">*</span>}
                        </label>
                        <select
                            value={value || ""}
                            onChange={(e) => handleChange(question.id, e.target.value)}
                            className={`w-full px-4 py-2 rounded-lg border ${
                                error
                                    ? "border-red-500"
                                    : "border-zinc-300 dark:border-zinc-700"
                            } bg-white dark:bg-zinc-800 text-zinc-900 dark:text-zinc-50 focus:outline-none focus:ring-2 focus:ring-blue-500`}
                        >
                            <option value="">Select an option</option>
                            {question.options.map((option) => (
                                <option key={option.id} value={option.id}>
                                    {option.label}
                                </option>
                            ))}
                        </select>
                        {error && <p className="mt-1 text-sm text-red-500">{error}</p>}
                    </div>
                );

            default:
                return null;
        }
    };

    return (
        <form onSubmit={handleSubmit}>
            {form.questions.map((question) => renderQuestion(question))}
            <button
                type="submit"
                disabled={submitting}
                className="w-full mt-6 px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors font-medium disabled:opacity-50 disabled:cursor-not-allowed"
            >
                {submitting ? "Submitting..." : "Submit"}
            </button>
        </form>
    );
}
