import { PageContainer } from "@/components/ui/PageContainer";
import { Card } from "@/components/ui/Card";
import { ButtonLink } from "@/components/ui/Button";

/** 404 — rendered for unmatched routes and manual notFound() calls. */
export default function NotFound() {
  return (
    <PageContainer width="narrow">
      <Card tone="cyan" className="text-center">
        <span aria-hidden="true" className="text-5xl">
          🌌
        </span>
        <h1 className="mt-4 text-h1 text-ink">Lost in space</h1>
        <p className="mt-3 text-ink-muted">
          We couldn&apos;t find that page. It may have warped somewhere else.
        </p>
        <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
          <ButtonLink href="/home" leadingIcon="🏠">
            Back to home
          </ButtonLink>
          <ButtonLink href="/creations" variant="secondary">
            See creations
          </ButtonLink>
        </div>
      </Card>
    </PageContainer>
  );
}
