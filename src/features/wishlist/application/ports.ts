import type { WishlistInput } from "../domain/wishlist.schema";

export type WishlistRepository = {
  create(input: WishlistInput & { userId: string }): Promise<void>;
  update(itemId: string, input: WishlistInput): Promise<void>;
  delete(itemId: string): Promise<void>;
  setPurchased(
    itemId: string,
    state: { isPurchased: boolean; purchasedAt: string | null },
  ): Promise<void>;
};
