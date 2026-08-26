"use client";

import { useEffect } from "react";
import { PageContainer } from "@/components/ui/PageContainer";
import { Card } from "@/components/ui/Card";
import { Button, ButtonLink } from "@/components/ui/Button";

/** Route-level error boundary. Must be a Client Component. */
export default function Error({
  error,
  retry,
}: {
  error: Error & { digest?: string };
  retry: () => void;
}) {
  useEffect(() => {
    // In production this is where an error reporter would be called.
    console.error(error);
  }, [error]);

  return (
    <PageContainer width="narrow">
      <Card tone="purple" className="text-center">
        <span aria-hidden="true" className="text-5xl">
          🛸
        </span>
        <h1 className="mt-4 text-h1 text-ink">Something drifted off course</h1>
        <p className="mt-3 text-ink-muted">
          Nova hit an unexpected bump. You can try again, or head back home.
        </p>
        <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
          <Button onClick={retry} leadingIcon="↻">
            Try again
          </Button>
          <ButtonLink href="/home" variant="secondary">
            Go home
          </ButtonLink>
        </div>
      </Card>
    </PageContainer>
  );
}
