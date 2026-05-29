import type { WishlistRepository } from "../ports";

export class DeleteWishlistItemUseCase {
  constructor(private readonly repository: WishlistRepository) {}

  execute(itemId: string) {
    return this.repository.delete(itemId);
  }
}
