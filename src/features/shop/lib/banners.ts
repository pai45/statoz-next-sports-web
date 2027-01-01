import { shopBanners, type ShopBanner } from "@/mocks/shop";

/** A banner by its id, or the one every new player starts with. */
export const bannerById = (id: string | null | undefined): ShopBanner => shopBanners.find((banner) => banner.id === id) ?? shopBanners.find((banner) => banner.id === "south_africa")!;
