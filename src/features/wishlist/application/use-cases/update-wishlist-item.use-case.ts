import type { WishlistInput } from "../../domain/wishlist.schema";
import type { WishlistRepository } from "../ports";

export class UpdateWishlistItemUseCase {
  constructor(private readonly repository: WishlistRepository) {}

  execute(itemId: string, input: WishlistInput) {
    return this.repository.update(itemId, input);
  }
}
