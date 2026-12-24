import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { History, RotateCcw } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useRefreshCatalog } from "@/hooks/useRefreshCatalog";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogTrigger,
} from "@/components/ui/dialog";
const tables: Record<string, string> = {
  products: "Sản phẩm",
  product_dealer_prices: "Giá nhập",
  categories: "Hãng xe",
  series: "Đời xe",
  models: "Năm sản xuất",
  nodes: "Danh mục con",
  videos: "Video",
};
const fields: Record<string, string> = {
  name: "Tên",
  price: "Giá niêm yết",
  sale_price: "Giá khuyến mãi",
  dealer_price: "Giá nhập chưa VAT",
  dealer_price_vat: "Giá nhập đã VAT",
  image_url: "Ảnh",
  video_url: "Video",
  detail_url: "Link chi tiết",
  description: "Chú thích",
  sort: "Thứ tự",
  layout: "Cấu trúc",
  node_id: "Mục chứa",
  category_id: "Hãng xe",
  model_id: "Năm sản xuất",
};
function rowObject(value: unknown): Record<string, unknown> {
  return value && typeof value === "object" && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : {};
}
function valueText(v: unknown): string {
  return v == null
    ? "Trống"
    : typeof v === "number"
      ? v.toLocaleString("vi-VN")
      : typeof v === "object"
        ? JSON.stringify(v)
        : String(v);
}
export function ChangeHistory() {
  const [open, setOpen] = useState(false);
  const [filter, setFilter] = useState("all");
  const [limit, setLimit] = useState(50);
  const [restoring, setRestoring] = useState<string | null>(null);
  const refresh = useRefreshCatalog();
  const { data, error, isFetching, refetch } = useQuery({
    queryKey: ["catalog-history", filter, limit],
    enabled: open,
    queryFn: async () => {
      let query = supabase
        .from("catalog_change_history")
        .select("*")
        .order("created_at", { ascending: false })
        .order("id")
        .limit(limit);
      if (filter !== "all") query = query.eq("table_name", filter);
      const { data, error } = await query;
      if (error) throw new Error(error.message);
      return data;
    },
  });
  const restore = async (id: string) => {
    if (
      !window.confirm(
        "Khôi phục giá trị trước lần sửa này? Các thay đổi mới hơn sẽ không bị ghi đè.",
      )
    )
      return;
    setRestoring(id);
    try {
      const { error } = await supabase.rpc("restore_catalog_edit", { _event_id: id });
      if (error) throw new Error(error.message);
      await refresh();
      await refetch();
      toast.success("Đã khôi phục và ghi lại trong lịch sử.");
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setRestoring(null);
    }
  };
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="outline" className="w-full justify-start">
          <History className="size-4" /> Lịch sử chỉnh sửa
        </Button>
      </DialogTrigger>
      <DialogContent className="flex max-h-[90vh] flex-col sm:max-w-3xl">
        <DialogHeader>
          <DialogTitle>Lịch sử chỉnh sửa</DialogTitle>
          <DialogDescription>
            Ghi nhận từ khi tính năng được bật. Khôi phục từng lần sửa; thêm/xóa được ghi nhận nhưng
            không tự phục hồi.
          </DialogDescription>
        </DialogHeader>
        <Select value={filter} onValueChange={setFilter}>
          <SelectTrigger>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Tất cả</SelectItem>
            {Object.entries(tables).map(([k, v]) => (
              <SelectItem key={k} value={k}>
                {v}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <div className="min-h-0 flex-1 space-y-4 overflow-y-auto">
          {error ? (
            <p role="alert" className="text-destructive">
              Không tải được lịch sử.
            </p>
          ) : !data?.length ? (
            <p className="py-8 text-center text-muted-foreground">
              {isFetching ? "Đang tải…" : "Chưa có thay đổi được ghi nhận."}
            </p>
          ) : (
            data.map((event) => {
              const before = rowObject(event.before_row),
                after = rowObject(event.after_row);
              const changed = Object.keys({ ...before, ...after }).filter(
                (k) =>
                  !["id", "product_id", "created_at", "updated_at"].includes(k) &&
                  JSON.stringify(before[k]) !== JSON.stringify(after[k]),
              );
              return (
                <section key={event.id} className="border-b border-border pb-4">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="break-words text-sm font-semibold">
                        {tables[event.table_name]} ·{" "}
                        {String(after["name"] ?? before["name"] ?? event.entity_id)}
                      </p>
                      <p className="break-words text-xs text-muted-foreground">
                        {event.actor_email || "Hệ thống"} ·{" "}
                        {new Date(event.created_at).toLocaleString("vi-VN")} ·{" "}
                        {event.operation === "INSERT"
                          ? "Thêm"
                          : event.operation === "DELETE"
                            ? "Xóa"
                            : "Sửa"}
                      </p>
                    </div>
                    {event.operation === "UPDATE" ? (
                      <Button
                        variant="outline"
                        size="icon"
                        title="Khôi phục lần sửa"
                        aria-label="Khôi phục lần sửa"
                        disabled={Boolean(restoring)}
                        onClick={() => restore(event.id)}
                      >
                        <RotateCcw className="size-4" />
                      </Button>
                    ) : null}
                  </div>
                  <dl className="mt-2 space-y-2 text-xs">
                    {changed.map((k) => (
                      <div key={k}>
                        <dt className="font-semibold">{fields[k] ?? k}</dt>
                        <dd className="break-words text-muted-foreground">
                          {event.operation !== "INSERT" ? (
                            <span className="line-through">{valueText(before[k])}</span>
                          ) : null}
                          {event.operation === "UPDATE" ? " → " : ""}
                          {event.operation !== "DELETE" ? (
                            <span className="text-foreground">{valueText(after[k])}</span>
                          ) : null}
                        </dd>
                      </div>
                    ))}
                  </dl>
                </section>
              );
            })
          )}
          {data?.length === limit ? (
            <Button
              variant="outline"
              className="w-full"
              disabled={isFetching}
              onClick={() => setLimit((v) => v + 50)}
            >
              Xem thêm
            </Button>
          ) : null}
        </div>
      </DialogContent>
    </Dialog>
  );
}
