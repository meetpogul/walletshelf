import { describe, expect, it } from "vitest";

import { CreateWishlistItemUseCase } from "../use-cases/create-wishlist-item.use-case";
import { DeleteWishlistItemUseCase } from "../use-cases/delete-wishlist-item.use-case";
import { SetWishlistPurchasedUseCase } from "../use-cases/set-wishlist-purchased.use-case";
import { UpdateWishlistItemUseCase } from "../use-cases/update-wishlist-item.use-case";

import type { WishlistRepository } from "../ports";
import type { WishlistInput } from "../../domain/wishlist.schema";

class InMemoryWishlistRepository implements WishlistRepository {
  calls: string[] = [];

  async create(input: WishlistInput & { userId: string }) {
    this.calls.push(`create:${input.userId}:${input.name}`);
  }

  async update(itemId: string, input: WishlistInput) {
    this.calls.push(`update:${itemId}:${input.name}`);
  }

  async delete(itemId: string) {
    this.calls.push(`delete:${itemId}`);
  }

  async setPurchased(
    itemId: string,
    state: { isPurchased: boolean; purchasedAt: string | null },
  ) {
    this.calls.push(
      `purchased:${itemId}:${state.isPurchased}:${state.purchasedAt}`,
    );
  }
}

const input: WishlistInput = {
  amount: 5000,
  isPurchased: false,
  name: "Course",
  notes: null,
  priority: "medium",
  savingsGoalId: null,
  targetDate: null,
  url: null,
};

describe("wishlist use cases", () => {
  it("delegates wishlist mutations to the repository", async () => {
    const repository = new InMemoryWishlistRepository();

    await new CreateWishlistItemUseCase(repository).execute(input, "user-1");
    await new UpdateWishlistItemUseCase(repository).execute("item-1", {
      ...input,
      name: "Laptop",
    });
    await new SetWishlistPurchasedUseCase(repository).execute(
      "item-1",
      true,
      "2026-05-24",
    );
    await new SetWishlistPurchasedUseCase(repository).execute(
      "item-1",
      false,
      "2026-05-24",
    );
    await new DeleteWishlistItemUseCase(repository).execute("item-1");

    expect(repository.calls).toEqual([
      "create:user-1:Course",
      "update:item-1:Laptop",
      "purchased:item-1:true:2026-05-24",
      "purchased:item-1:false:null",
      "delete:item-1",
    ]);
  });
});
