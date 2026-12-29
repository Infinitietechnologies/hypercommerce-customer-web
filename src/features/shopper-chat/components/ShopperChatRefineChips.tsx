import React from "react";
import { Button } from "@/components/ui";
import type {
  ShopperChatRefinement,
  ShopperChatRefinementOption,
} from "@/types/shopperChat";

interface ShopperChatRefineChipsProps {
  refinements: ShopperChatRefinement;
  disabled?: boolean;
  onSelect: (token: string, option: ShopperChatRefinementOption) => void;
}

export const ShopperChatRefineChips: React.FC<ShopperChatRefineChipsProps> = ({
  refinements,
  disabled = false,
  onSelect,
}) => {
  const options = refinements.filter?.options ?? [];
  if (!options.length) return null;

  return (
    <div className="flex flex-wrap gap-1.5 pt-1">
      {options.map((opt) => (
        <Button
          key={`${refinements.token}-${String(opt.id)}`}
          size="sm"
          variant="bordered"
          radius="full"
          isDisabled={disabled}
          onPress={() => onSelect(refinements.token, opt)}
          className="h-7 px-3 text-xs border-divider hover:border-primary"
        >
          {opt.label}
        </Button>
      ))}
    </div>
  );
};
