"use client";

interface ErrorBannerProps {
  message: string;
  suggestion?: string;
  onDismiss: () => void;
}

export function ErrorBanner({ message, suggestion, onDismiss }: ErrorBannerProps) {
  return (
    <div className="rounded-lg border border-red-200 bg-red-50 p-4 dark:border-red-800 dark:bg-red-950">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-sm font-medium text-red-800 dark:text-red-200">
            {message}
          </p>
          {suggestion && (
            <p className="mt-1 text-sm text-red-600 dark:text-red-400">
              {suggestion}
            </p>
          )}
        </div>
        <button
          onClick={onDismiss}
          className="ml-4 text-red-400 hover:text-red-600 dark:hover:text-red-200"
          aria-label="Dismiss error"
        >
          <svg className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
            <path
              fillRule="evenodd"
              d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z"
              clipRule="evenodd"
            />
          </svg>
        </button>
      </div>
    </div>
  );
}