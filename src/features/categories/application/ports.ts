import type { CategoryInput } from "../domain/category.schema";
import type { Category } from "../domain/types";

export type CategoryRepository = {
  create(input: CategoryInput & { userId: string }): Promise<void>;
  update(categoryId: string, input: CategoryInput): Promise<void>;
  softDelete(categoryId: string, deletedAt: string): Promise<void>;
  // The ones in use, to tell a repeated name.
  list(): Promise<Pick<Category, "id" | "name" | "type">[]>;
};
