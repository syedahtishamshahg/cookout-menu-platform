import SearchClient, { type SearchDoc } from "@/components/search-client";
import { listMenuItems, listNutrition } from "@/lib/repository";

// Search reads the same published D1 rows as /menu, so it can never fall out of
// sync with the catalog again (it previously searched a hardcoded 12-item list).
export const dynamic = "force-dynamic";

export default async function SearchPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const { q } = await searchParams;
  let items: SearchDoc[] = [];
  let unavailable = false;

  try {
    const [menu, nutrition] = await Promise.all([listMenuItems(), listNutrition()]);
    const byId = new Map(nutrition.map((row) => [row.id, row]));
    items = menu.map((item) => {
      const n = byId.get(item.id);
      return {
        slug: item.slug,
        name: item.name,
        category: item.category_name,
        description: item.description ?? "",
        calories: n?.calories ?? null,
        protein: n?.protein_g ?? null,
        sodium: n?.sodium_mg ?? null,
      };
    });
  } catch {
    unavailable = true;
  }

  return <SearchClient items={items} initialQuery={q ?? ""} unavailable={unavailable} />;
}
