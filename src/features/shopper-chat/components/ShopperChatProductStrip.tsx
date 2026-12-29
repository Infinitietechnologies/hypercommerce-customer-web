import React from "react";
import Link from "next/link";
import { Image } from "@/components/ui";
import type { Product } from "@/types/catalog";
import { useSettings } from "@/contexts/SettingsContext";

interface ShopperChatProductStripProps {
  products: Product[];
  onNavigate?: () => void;
}

export const ShopperChatProductStrip: React.FC<
  ShopperChatProductStripProps
> = ({ products, onNavigate }) => {
  const { formatPrice } = useSettings();

  if (!products.length) return null;

  return (
    <div className="flex gap-2.5 overflow-x-auto pb-1.5 pt-0.5 scrollbar-thin">
      {products.map((product) => {
        const defaultVariant =
          product.variants?.find((v) => v.is_default) ?? product.variants?.[0];
        const specialPrice =
          defaultVariant?.formatted_special_price ||
          (defaultVariant?.special_price
            ? formatPrice(defaultVariant.special_price)
            : null);
        const regularPrice =
          defaultVariant?.formatted ||
          (defaultVariant?.price ? formatPrice(defaultVariant.price) : "");

        return (
          <Link
            key={product.id}
            href={`/products/${product.slug}`}
            onClick={onNavigate}
            className="min-w-[148px] max-w-[148px] rounded-xl border border-divider bg-content1 hover:border-primary transition-colors p-2 flex flex-col gap-1.5 shrink-0"
          >
            <div className="w-full h-24 rounded-lg overflow-hidden bg-content2 flex items-center justify-center">
              {product.main_image ? (
                <Image
                  src={product.main_image}
                  alt={product.title}
                  radius="none"
                  className="w-full h-24 object-contain"
                  classNames={{
                    wrapper: "w-full h-24",
                    img: "w-full h-24 object-contain",
                  }}
                  loading="lazy"
                />
              ) : null}
            </div>
            <p className="text-xs font-medium text-foreground line-clamp-2 leading-snug">
              {product.title}
            </p>
            <div className="flex items-center gap-1.5 mt-auto text-xs">
              {specialPrice ? (
                <>
                  <span className="font-semibold text-primary">
                    {specialPrice}
                  </span>
                  {regularPrice && regularPrice !== specialPrice && (
                    <span className="line-through text-default-400 text-[11px]">
                      {regularPrice}
                    </span>
                  )}
                </>
              ) : (
                <span className="font-semibold text-foreground">
                  {regularPrice}
                </span>
              )}
            </div>
          </Link>
        );
      })}
    </div>
  );
};
