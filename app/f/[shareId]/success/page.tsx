export default async function SuccessPage({
    searchParams,
}: {
    searchParams: Promise<{ score?: string }>;
}) {
    const params = await searchParams;
    const score = params.score ? parseInt(params.score) : null;

    return (
        <div className="min-h-screen bg-zinc-50 dark:bg-black flex items-center justify-center">
            <div className="text-center bg-white dark:bg-zinc-900 rounded-lg shadow-lg p-8 max-w-md">
                <div className="text-6xl mb-4">✓</div>
                <h1 className="text-2xl font-bold text-zinc-900 dark:text-zinc-50 mb-2">
                    Form Submitted Successfully!
                </h1>
                <p className="text-zinc-600 dark:text-zinc-400 mb-4">
                    Thank you for your response.
                </p>
                {score !== null && (
                    <div className="mt-4 p-4 bg-blue-50 dark:bg-blue-900/20 rounded-lg">
                        <p className="text-lg font-semibold text-blue-900 dark:text-blue-200">
                            Your Score: {score} points
                        </p>
                    </div>
                )}
            </div>
        </div>
    );
}
