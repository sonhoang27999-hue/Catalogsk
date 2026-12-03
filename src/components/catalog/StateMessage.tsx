import type { ReactNode } from "react";
import { AlertTriangle, Inbox, RotateCw } from "lucide-react";
import { Button } from "@/components/ui/button";

/** Trạng thái rỗng dùng chung cho các danh sách công khai (đọc được bằng trình đọc màn hình). */
export function EmptyState({
  title,
  hint,
  action,
}: {
  title: string;
  hint?: string;
  action?: ReactNode;
}) {
  return (
    <div role="status" className="px-4 py-10 text-center">
      <Inbox aria-hidden="true" className="mx-auto mb-3 size-9 text-gold" />
      <h2 className="text-base font-semibold">{title}</h2>
      {hint ? <p className="mt-1 text-sm text-muted-foreground">{hint}</p> : null}
      {action ? <div className="mt-4 flex justify-center">{action}</div> : null}
    </div>
  );
}

/** Trạng thái lỗi kèm nút "Thử lại": không bao giờ để khách nhìn một dòng chữ đỏ cụt. */
export function ErrorState({
  title = "Chưa tải được dữ liệu",
  hint = "Kiểm tra kết nối mạng rồi thử lại.",
  onRetry,
}: {
  title?: string;
  hint?: string;
  onRetry?: () => void;
}) {
  return (
    <div role="alert" className="px-4 py-10 text-center">
      <AlertTriangle aria-hidden="true" className="mx-auto mb-3 size-9 text-gold" />
      <h2 className="text-base font-semibold">{title}</h2>
      <p className="mt-1 text-sm text-muted-foreground">{hint}</p>
      {onRetry ? (
        <Button variant="secondary" className="mt-4 h-11" onClick={onRetry}>
          <RotateCw aria-hidden="true" />
          Thử lại
        </Button>
      ) : null}
    </div>
  );
}
