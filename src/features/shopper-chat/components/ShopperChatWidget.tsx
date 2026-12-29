import React from "react";
import { useSelector } from "react-redux";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui";
import { useSettings } from "@/contexts/SettingsContext";
import type { RootState } from "@/lib/redux/store";
import { useShopperChat } from "../hooks/useShopperChat";
import { ShopperChatAvatar } from "./ShopperChatAvatar";
import { ShopperChatPanel } from "./ShopperChatPanel";

const ShopperChatWidget: React.FC = () => {
  const { t } = useTranslation();
  const { aiIntegration, shopperChatbot } = useSettings();
  const isLoggedIn = useSelector((state: RootState) => state.auth.isLoggedIn);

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

  return (
    <>
      {!isOpen && (
        <Button
          onPress={() => setIsOpen(true)}
          aria-label={title}
          radius="full"
          color="primary"
          className="fixed bottom-20 md:bottom-20 right-2 sm:right-6 z-40 shadow-lg h-12 px-3.5 gap-2 hover:scale-105 transition-transform"
        >
          <ShopperChatAvatar size="sm" />
          <span className="hidden sm:inline text-xs font-medium">{title}</span>
        </Button>
      )}

      {isOpen && (
        <ShopperChatPanel
          title={title}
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
