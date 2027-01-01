import type { Metadata } from "next";

import { CategoryManager } from "@/components/category/category-manager";
import { requireUser } from "@/services/auth/session.service";
import { getCategories, getTags } from "@/services/category/category.service";

export const metadata: Metadata = {
  title: "Categories and tags",
};

export default async function CategoriesPage() {
  const user = await requireUser();
  const [categories, tags] = await Promise.all([
    getCategories(user.id),
    getTags(user.id),
  ]);

  return <CategoryManager categories={categories} tags={tags} />;
}
