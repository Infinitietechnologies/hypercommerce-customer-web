import React, { useEffect, useState } from "react";
import { useSelector } from "react-redux";
import { useTranslation } from "react-i18next";
import { useSettings } from "@/contexts/SettingsContext";
import type { RootState } from "@/lib/redux/store";
import { useDraggablePosition } from "../hooks/useDraggablePosition";
import { useShopperChat } from "../hooks/useShopperChat";
import { ShopperChatAvatar } from "./ShopperChatAvatar";
import { ShopperChatPanel } from "./ShopperChatPanel";

const MORPH_DELAY_MS = 3500;
const LAUNCHER_POS_STORAGE_KEY = "shopper_chat_launcher_pos";

const ShopperChatWidget: React.FC = () => {
  const { t } = useTranslation();
  const { aiIntegration, shopperChatbot } = useSettings();
  const isLoggedIn = useSelector((state: RootState) => state.auth.isLoggedIn);
  const [isCompact, setIsCompact] = useState(false);

  const {
    elementRef: launcherRef,
    position: launcherPos,
    isDragging,
    handlers: dragHandlers,
    consumeDragClick,
    syncPosition: syncLauncherPos,
  } = useDraggablePosition({ storageKey: LAUNCHER_POS_STORAGE_KEY });

  useEffect(() => {
    const timer = setTimeout(() => {
      setIsCompact(true);
    }, MORPH_DELAY_MS);
    return () => clearTimeout(timer);
  }, []);

  const {
    isOpen,
    setIsOpen,
    view,
    setView,
    activeConversationId,
    messages,
    isSending,
    conversations,
    isLoadingHistory,
    isLoadingConversation,
    openHistory,
    openConversation,
    startNewChat,
    sendMessage,
    selectRefinement,
    renameConversation,
    deleteConversation,
  } = useShopperChat(isLoggedIn);

  if (!aiIntegration?.enabled || !shopperChatbot?.enabled) {
    return null;
  }

  const title =
    shopperChatbot.title || t("shopperChat.defaultTitle", "AI Assistant");

  const handleLauncherClick = () => {
    if (consumeDragClick()) return;
    setIsOpen(true);
  };

  return (
    <>
      {!isOpen && (
        <button
          ref={launcherRef}
          type="button"
          onClick={handleLauncherClick}
          {...dragHandlers}
          aria-label={title}
          style={{
            ...(launcherPos
              ? { left: launcherPos.x, top: launcherPos.y }
              : {}),
            ...(shopperChatbot.background
              ? { backgroundColor: shopperChatbot.background }
              : {}),
            ...(shopperChatbot.icon_color
              ? { color: shopperChatbot.icon_color }
              : {}),
          }}
          className={`fixed z-40 h-12 rounded-full bg-primary text-primary-foreground shadow-lg flex items-center select-none touch-none overflow-hidden transition-[width,padding,transform,box-shadow] duration-300 ease-in-out ${
            launcherPos ? "" : "bottom-20 right-2 sm:right-6"
          } ${isCompact ? "w-12 justify-center p-1" : "px-3 gap-2"} ${
            isDragging
              ? "scale-105 cursor-grabbing shadow-xl"
              : "cursor-grab hover:scale-105"
          }`}
        >
          <ShopperChatAvatar size="md" />
          <span
            className={`text-xs font-medium whitespace-nowrap overflow-hidden transition-all duration-300 ease-in-out ${
              isCompact ? "max-w-0 opacity-0" : "max-w-[180px] opacity-100"
            }`}
          >
            {title}
          </span>
        </button>
      )}

      {isOpen && (
        <ShopperChatPanel
          title={title}
          starterPrompts={shopperChatbot.starter_prompts ?? []}
          iconColor={shopperChatbot.icon_color ?? undefined}
          background={shopperChatbot.background ?? undefined}
          launcherPos={launcherPos}
          onPanelMove={syncLauncherPos}
          view={view}
          messages={messages}
          activeConversationId={activeConversationId}
          conversations={conversations}
          isSending={isSending}
          isLoadingHistory={isLoadingHistory}
          isLoadingConversation={isLoadingConversation}
          onClose={() => setIsOpen(false)}
          onBackToChat={() => setView("chat")}
          onOpenHistory={openHistory}
          onSelectConversation={(id) => void openConversation(id)}
          onNewChat={startNewChat}
          onSendMessage={(text) => void sendMessage(text)}
          onSelectRefinement={(token, opt) =>
            void selectRefinement(token, opt)
          }
          onRenameConversation={renameConversation}
          onDeleteConversation={deleteConversation}
        />
      )}
    </>
  );
};

export default ShopperChatWidget;
