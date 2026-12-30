import React, { useEffect, useRef, useState } from "react";
import {
  ArrowLeft,
  History,
  Maximize2,
  Minimize2,
  Minus,
  Plus,
  Send,
} from "lucide-react";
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
  const [isMaximized, setIsMaximized] = useState(false);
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

  const chatGradientClass =
    "bg-gradient-to-br from-content1 via-primary/5 to-primary/15 dark:from-content1 dark:via-primary/5 dark:to-primary/20";

  return (
    <>
      {isMaximized && (
        <div
          aria-hidden="true"
          onClick={() => setIsMaximized(false)}
          className="hidden md:block fixed inset-0 z-49 bg-black/40 backdrop-blur-xs"
        />
      )}
      <div
        role="dialog"
        aria-label={title}
        className={`fixed inset-0 md:inset-auto z-50 flex flex-col bg-content1 md:rounded-2xl md:border md:border-divider shadow-2xl overflow-hidden transition-all duration-200 ${
          isMaximized
            ? "md:top-1/2 md:left-1/2 md:-translate-x-1/2 md:-translate-y-1/2 md:w-[760px] md:max-w-[90vw] md:h-[680px] md:max-h-[88vh]"
            : "md:bottom-6 md:right-6 md:w-[400px] md:h-[600px] md:max-h-[82vh]"
        }`}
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
            aria-label={
              isMaximized
                ? t("shopperChat.restore", "Restore")
                : t("shopperChat.maximize", "Maximize")
            }
            onPress={() => setIsMaximized((prev) => !prev)}
            className="hidden md:inline-flex w-8 h-8 min-w-8"
          >
            {isMaximized ? (
              <Minimize2 className="w-4 h-4" />
            ) : (
              <Maximize2 className="w-4 h-4" />
            )}
          </Button>
          <Button
            isIconOnly
            size="sm"
            variant="light"
            aria-label={t("shopperChat.minimize", "Minimize")}
            onPress={onClose}
            className="w-8 h-8 min-w-8"
          >
            <Minus className="w-4 h-4" />
          </Button>
        </div>
      </div>

      {/* Body */}
      {view === "history" ? (
        <div className={`flex-1 flex flex-col min-h-0 ${chatGradientClass}`}>
          <ShopperChatHistory
            conversations={conversations}
            activeConversationId={activeConversationId}
            isLoading={isLoadingHistory}
            onSelect={onSelectConversation}
            onNewChat={onNewChat}
            onRename={onRenameConversation}
            onDelete={onDeleteConversation}
          />
        </div>
      ) : (
        <>
          <div
            ref={scrollRef}
            className={`flex-1 min-h-0 overflow-y-auto p-3.5 space-y-3 ${chatGradientClass}`}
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
    </>
  );
};
