import type { WishlistRepository } from "../ports";

export class SetWishlistPurchasedUseCase {
  constructor(private readonly repository: WishlistRepository) {}

  execute(itemId: string, isPurchased: boolean, todayKey: string) {
    return this.repository.setPurchased(itemId, {
      isPurchased,
      purchasedAt: isPurchased ? todayKey : null,
    });
  }
}
