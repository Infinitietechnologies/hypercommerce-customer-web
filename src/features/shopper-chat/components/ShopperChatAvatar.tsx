import React from "react";
import { Sparkles } from "lucide-react";
import { Image } from "@/components/ui";
import { useSettings } from "@/contexts/SettingsContext";

interface ShopperChatAvatarProps {
  size?: "sm" | "md";
}

export const ShopperChatAvatar: React.FC<ShopperChatAvatarProps> = ({
  size = "md",
}) => {
  const { shopperChatbot, webSettings, systemSettings } = useSettings();

  const sizeClass = size === "sm" ? "w-8 h-8" : "w-10 h-10";
  const iconClass = size === "sm" ? "w-4 h-4" : "w-5 h-5";

  const resolvedUrl =
    shopperChatbot?.avatar_url ||
    (shopperChatbot?.avatar_style === "brand"
      ? webSettings?.siteFavicon ||
        systemSettings?.favicon ||
        webSettings?.siteHeaderLogo ||
        systemSettings?.logo
      : null);

  if (resolvedUrl) {
    return (
      <Image
        src={resolvedUrl}
        alt={shopperChatbot?.title || "AI Assistant"}
        draggable={false}
        radius="full"
        className={`${sizeClass} object-contain p-0.5 bg-content1 pointer-events-none select-none`}
        classNames={{
          wrapper: `${sizeClass} rounded-full border border-divider bg-content1 overflow-hidden shrink-0 pointer-events-none`,
          img: `${sizeClass} object-contain p-0.5 pointer-events-none select-none`,
        }}
      />
    );
  }

  return (
    <span
      style={{
        ...(shopperChatbot?.background
          ? { backgroundColor: shopperChatbot.background }
          : {}),
        ...(shopperChatbot?.icon_color
          ? { color: shopperChatbot.icon_color }
          : {}),
      }}
      className={`${sizeClass} rounded-full bg-primary text-primary-foreground flex items-center justify-center shrink-0`}
    >
      <Sparkles className={iconClass} />
    </span>
  );
};
