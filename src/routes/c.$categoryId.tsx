import { createFileRoute, Link, notFound, Outlet, useChildMatches } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { useSuspenseQuery } from "@tanstack/react-query";
import { RememberVehicle } from "@/components/catalog/RememberVehicle";
import { PageHeader } from "@/components/PageHeader";
import { SearchBar } from "@/components/SearchBar";
import { categoryQueryOptions } from "@/data/catalog.queries";
import { normalize } from "@/data/catalog.repository";
import { AddTile } from "@/components/admin/AddTile";
import { SortControls } from "@/components/admin/SortControls";
import { DeleteButton } from "@/components/admin/DeleteButton";
import { EditButton, externalImage } from "@/components/admin/EditDialogs";
import { AddSeriesDialog } from "@/components/admin/AddDialogs";
import { useAdmin } from "@/hooks/useAdmin";
import { NodeLevel } from "@/components/NodeLevel";
import { SmartImage } from "@/components/SmartImage";
import { PageSkeleton } from "@/components/CatalogSkeleton";
import {
  categoryDescription,
  categoryHeading,
  categorySearchPlaceholder,
  categoryTitle,
} from "@/lib/catalogCopy";

export const Route = createFileRoute("/c/$categoryId")({
  // Chỉ nạp dữ liệu con của đúng hãng xe đang xem.
  loader: async ({ params, context }) => {
    const category = await context.queryClient.ensureQueryData(
      categoryQueryOptions(params.categoryId),
    );
    if (!category) throw notFound();
    return { category };
  },
  head: ({ loaderData }) => {
    const name = loaderData?.category.name ?? "Danh mục";
    const slug = loaderData?.category.id ?? "";
    const title = categoryTitle(slug, name);
    const description = categoryDescription(slug, name);
    return {
      meta: [
        { property: "og:type", content: "website" },
        { name: "twitter:card", content: "summary_large_image" },
        { title },
        { name: "description", content: description },
        { property: "og:title", content: title },
        { property: "og:description", content: description },
      ],
    };
  },
  component: CategoryPage,
  pendingComponent: PageSkeleton,
});

function CategoryPage() {
  const params = Route.useParams();
  const { data } = useSuspenseQuery(categoryQueryOptions(params.categoryId));
  const loaderData = Route.useLoaderData();
  const category = data ?? loaderData.category;
  const childMatches = useChildMatches();
  const [query, setQuery] = useState("");
  const { canManage: isAdmin } = useAdmin();
  const [addOpen, setAddOpen] = useState(false);

  const series = useMemo(
    () => category.series.filter((s) => normalize(s.name).includes(normalize(query))),
    [category.series, query],
  );

  if (childMatches.length > 0) {
    return <Outlet />;
  }

  // Cấu trúc cây linh hoạt: mỗi tầng vừa có mục con vừa có sản phẩm riêng.
  if (category.layout === "tree") {
    return (
      <div>
        <RememberVehicle path={`/c/${category.id}`} name={category.name} />
        <PageHeader title={category.name} canCapture={category.rootProducts.length > 0} />
        <NodeLevel
          categoryId={category.id}
          categoryDbId={category.dbId}
          parentNodeId={null}
          parentName={category.name}
          childLabel="tầng 2"
          nodes={category.nodes}
          products={category.rootProducts}
        />
      </div>
    );
  }

  return (
    <div>
      <RememberVehicle path={`/c/${category.id}`} name={category.name} />
      <PageHeader title={categoryHeading(category.id, category.name)} />
      <div className="sk-sticky-sub sk-glass sticky top-14 z-20 px-3 py-3">
        <SearchBar
          value={query}
          onChange={setQuery}
          placeholder={categorySearchPlaceholder(category.id, category.name)}
        />
      </div>
      <div className="grid grid-cols-2 gap-4 p-3 sm:grid-cols-3 lg:grid-cols-4">
        {series.map((s) => (
          <div key={s.id} className="sk-reveal flex flex-col gap-1">
            <Link
              to="/c/$categoryId/$seriesId"
              params={{ categoryId: category.id, seriesId: s.id }}
              className="sk-edge sk-shimmer overflow-hidden rounded-lg"
            >
              <SmartImage
                src={s.image}
                alt={s.name}
                size="thumb"
                sizes="33vw"
                className="aspect-square w-full rounded-t-lg object-contain p-2"
              />

              <p className="px-1 py-2 text-center text-[11px] leading-tight font-medium text-foreground">
                {s.name}
              </p>
            </Link>
            {isAdmin ? (
              <div className="flex items-center justify-center gap-1">
                <SortControls
                  table="series"
                  ids={category.series.map((x) => x.dbId)}
                  index={category.series.findIndex((x) => x.id === s.id)}
                />
                <EditButton
                  kind="series"
                  id={s.dbId}
                  values={{ name: s.name, imageUrl: externalImage(s.image) }}
                />
                <DeleteButton table="series" id={s.dbId} name={s.name} warnChildren />
              </div>
            ) : null}
          </div>
        ))}
        {isAdmin ? <AddTile label="Thêm Đời Xe" onClick={() => setAddOpen(true)} /> : null}
        {series.length === 0 && !isAdmin ? (
          <p className="col-span-3 py-8 text-center text-sm text-muted-foreground">
            Không có dòng xe phù hợp.
          </p>
        ) : null}
      </div>
      {isAdmin ? (
        <AddSeriesDialog
          open={addOpen}
          onOpenChange={setAddOpen}
          categoryDbId={category.dbId}
          categoryName={category.name}
        />
      ) : null}
    </div>
  );
}
