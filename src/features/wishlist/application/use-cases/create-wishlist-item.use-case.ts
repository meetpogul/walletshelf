import type { WishlistInput } from "../../domain/wishlist.schema";
import type { WishlistRepository } from "../ports";

export class CreateWishlistItemUseCase {
  constructor(private readonly repository: WishlistRepository) {}

  execute(input: WishlistInput, userId: string) {
    return this.repository.create({ ...input, userId });
  }
}
