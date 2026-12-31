import type { Category } from "./types";

export const SAME_CATEGORY_MESSAGE =
  "There is already a category with this name. Use that one, or pick another name.";

// "groceries" and "Groceries" are one category to the person using them. The
// same name may still serve income and expense separately.
export function hasSameCategory(
  categories: Pick<Category, "id" | "name" | "type">[],
  input: Pick<Category, "name" | "type">,
  exceptId?: string,
) {
  const name = input.name.trim().toLowerCase();

  return categories.some(
    (category) =>
      category.id !== exceptId &&
      category.name.trim().toLowerCase() === name &&
      (category.type === input.type ||
        category.type === "both" ||
        input.type === "both"),
  );
}
