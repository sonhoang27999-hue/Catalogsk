import { useRouter } from "@tanstack/react-router";
import { PageHeader } from "@/components/PageHeader";
import { ErrorState } from "./StateMessage";

/** errorComponent chung cho các trang danh mục công khai: giữ header, có nút thử lại. */
export function CatalogRouteError({ reset }: { error?: unknown; reset?: () => void }) {
  const router = useRouter();
  return (
    <div>
      <PageHeader title="Danh mục" />
      <ErrorState
        onRetry={() => {
          void router.invalidate();
          reset?.();
        }}
      />
    </div>
  );
}
