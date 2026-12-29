import React, { useEffect, useRef, useState } from "react";
import { ArrowLeft, History, Plus, Send, X } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Button, Input, Spinner } from "@/components/ui";
import type {
  ShopperChatConversationSummary,
  ShopperChatMessage,
  ShopperChatRefinementOption,
} from "@/types/shopperChat";
import type { ShopperChatView } from "../hooks/useShopperChat";
import { ShopperChatAvatar } from "./ShopperChatAvatar";
import { ShopperChatHistory } from "./ShopperChatHistory";
import { ShopperChatProductStrip } from "./ShopperChatProductStrip";
import { ShopperChatRefineChips } from "./ShopperChatRefineChips";

interface ShopperChatPanelProps {
  title: string;
  view: ShopperChatView;
  messages: ShopperChatMessage[];
  activeConversationId: number | null;
  conversations: ShopperChatConversationSummary[];
  isSending: boolean;
  isLoadingHistory: boolean;
  isLoadingConversation: boolean;
  onClose: () => void;
  onBackToChat: () => void;
  onOpenHistory: () => void;
  onSelectConversation: (id: number) => void;
  onNewChat: () => void;
  onSendMessage: (text: string) => void;
  onSelectRefinement: (
    token: string,
    option: ShopperChatRefinementOption,
  ) => void;
  onRenameConversation: (id: number, title: string) => Promise<boolean>;
  onDeleteConversation: (id: number) => Promise<boolean>;
}

export const ShopperChatPanel: React.FC<ShopperChatPanelProps> = ({
  title,
  view,
  messages,
  activeConversationId,
  conversations,
  isSending,
  isLoadingHistory,
  isLoadingConversation,
  onClose,
  onBackToChat,
  onOpenHistory,
  onSelectConversation,
  onNewChat,
  onSendMessage,
  onSelectRefinement,
  onRenameConversation,
  onDeleteConversation,
}) => {
  const { t } = useTranslation();
  const [input, setInput] = useState("");
  const scrollRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (view === "chat" && scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, isSending, view]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || isSending) return;
    onSendMessage(input);
    setInput("");
  };

  return (
    <div
      role="dialog"
      aria-label={title}
      className="fixed inset-0 md:inset-auto md:bottom-6 md:right-6 z-50 md:w-[400px] md:h-[600px] md:max-h-[82vh] flex flex-col bg-content1 md:rounded-2xl md:border md:border-divider shadow-2xl overflow-hidden"
    >
      {/* Header */}
      <div className="flex items-center justify-between gap-2 px-3.5 py-3 border-b border-divider bg-content2 shrink-0">
        <div className="flex items-center gap-2.5 min-w-0">
          {view === "history" ? (
            <Button
              isIconOnly
              size="sm"
              variant="light"
              aria-label={t("shopperChat.back", "Back")}
              onPress={onBackToChat}
              className="w-8 h-8 min-w-8"
            >
              <ArrowLeft className="w-4 h-4" />
            </Button>
          ) : (
            <ShopperChatAvatar size="sm" />
          )}
          <div className="min-w-0">
            <h2 className="text-sm font-semibold text-foreground truncate">
              {view === "history"
                ? t("shopperChat.historyTitle", "Chat History")
                : title}
            </h2>
          </div>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          {view === "chat" && (
            <>
              <Button
                isIconOnly
                size="sm"
                variant="light"
                aria-label={t("shopperChat.historyTitle", "Chat History")}
                onPress={onOpenHistory}
                className="w-8 h-8 min-w-8"
              >
                <History className="w-4 h-4" />
              </Button>
              <Button
                isIconOnly
                size="sm"
                variant="light"
                aria-label={t("shopperChat.newChat", "New Chat")}
                onPress={onNewChat}
                className="w-8 h-8 min-w-8"
              >
                <Plus className="w-4 h-4" />
              </Button>
            </>
          )}
          <Button
            isIconOnly
            size="sm"
            variant="light"
            aria-label={t("shopperChat.close", "Close")}
            onPress={onClose}
            className="w-8 h-8 min-w-8"
          >
            <X className="w-4 h-4" />
          </Button>
        </div>
      </div>

      {/* Body */}
      {view === "history" ? (
        <ShopperChatHistory
          conversations={conversations}
          activeConversationId={activeConversationId}
          isLoading={isLoadingHistory}
          onSelect={onSelectConversation}
          onNewChat={onNewChat}
          onRename={onRenameConversation}
          onDelete={onDeleteConversation}
        />
      ) : (
        <>
          <div
            ref={scrollRef}
            className="flex-1 min-h-0 overflow-y-auto p-3.5 space-y-3 bg-background"
          >
            {isLoadingConversation ? (
              <div className="flex items-center justify-center py-10">
                <Spinner size="sm" />
              </div>
            ) : messages.length === 0 ? (
              <div className="bg-content1 border border-divider rounded-2xl p-3.5 text-xs text-foreground max-w-[88%]">
                {t(
                  "shopperChat.welcome",
                  "Hi! Ask me to find products, compare options, or narrow down categories.",
                )}
              </div>
            ) : (
              messages.map((msg, idx) =>
                msg.role === "user" ? (
                  <div
                    key={idx}
                    className="ms-auto w-fit max-w-[82%] rounded-2xl rounded-ee-sm bg-primary text-primary-foreground px-3.5 py-2 text-xs whitespace-pre-wrap"
                  >
                    {msg.text}
                  </div>
                ) : (
                  <div key={idx} className="space-y-2 max-w-[95%]">
                    <div className="w-fit max-w-full rounded-2xl rounded-bl-sm bg-content1 border border-divider px-3.5 py-2.5 text-xs text-foreground whitespace-pre-wrap">
                      {msg.text}
                    </div>
                    {msg.products && msg.products.length > 0 && (
                      <ShopperChatProductStrip
                        products={msg.products}
                        onNavigate={onClose}
                      />
                    )}
                    {msg.refinements && (
                      <ShopperChatRefineChips
                        refinements={msg.refinements}
                        disabled={isSending}
                        onSelect={onSelectRefinement}
                      />
                    )}
                  </div>
                ),
              )
            )}

            {isSending && (
              <div className="w-fit rounded-2xl bg-content1 border border-divider px-3.5 py-2 flex items-center gap-2 text-xs text-default-500">
                <Spinner size="sm" />
                <span>{t("shopperChat.thinking", "Thinking...")}</span>
              </div>
            )}
          </div>

          {/* Input */}
          <form
            onSubmit={handleSubmit}
            className="p-2.5 border-t border-divider bg-content1 flex items-center gap-2 shrink-0"
          >
            <Input
              size="sm"
              value={input}
              onValueChange={setInput}
              placeholder={t(
                "shopperChat.placeholder",
                "Ask for products...",
              )}
              isDisabled={isSending}
              className="flex-1"
            />
            <Button
              type="submit"
              isIconOnly
              size="sm"
              color="primary"
              isDisabled={!input.trim() || isSending}
              aria-label={t("shopperChat.send", "Send")}
            >
              <Send className="w-4 h-4" />
            </Button>
          </form>
        </>
      )}
    </div>
  );
};
