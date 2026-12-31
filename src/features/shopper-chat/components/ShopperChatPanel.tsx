import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowLeft,
  ArrowUpRight,
  History,
  Maximize2,
  Minimize2,
  Minus,
  Plus,
  Send,
  Sparkles,
} from "lucide-react";
import { useTranslation } from "react-i18next";
import { Button, Input, Spinner } from "@/components/ui";
import type {
  ShopperChatConversationSummary,
  ShopperChatMessage,
  ShopperChatRefinementOption,
} from "@/types/shopperChat";
import type { ShopperChatView } from "../hooks/useShopperChat";
import type { Position } from "../hooks/useDraggablePosition";
import { ShopperChatAvatar } from "./ShopperChatAvatar";
import { ShopperChatHistory } from "./ShopperChatHistory";
import { ShopperChatProductStrip } from "./ShopperChatProductStrip";
import { ShopperChatRefineChips } from "./ShopperChatRefineChips";

interface ShopperChatPanelProps {
  title: string;
  starterPrompts?: string[];
  iconColor?: string;
  background?: string;
  launcherPos?: Position | null;
  onPanelMove?: (pos: Position) => void;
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
  starterPrompts = [],
  iconColor,
  background,
  launcherPos,
  onPanelMove,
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
  const [draggedPos, setDraggedPos] = useState<Position | null>(null);
  const [viewport, setViewport] = useState<{ width: number; height: number } | null>(() =>
    typeof window !== "undefined"
      ? { width: window.innerWidth, height: window.innerHeight }
      : null,
  );
  const [isDraggingPanel, setIsDraggingPanel] = useState(false);
  const panelRef = useRef<HTMLDivElement | null>(null);
  const panelDragRef = useRef<{
    pointerId: number;
    startX: number;
    startY: number;
    originLeft: number;
    originTop: number;
    width: number;
    height: number;
    moved: boolean;
  } | null>(null);
  const latestPanelPosRef = useRef<Position | null>(null);
  const scrollRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const handleResize = () => {
      setViewport({ width: window.innerWidth, height: window.innerHeight });
    };
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  const panelPos = useMemo<Position | null>(() => {
    if (isMaximized || !viewport || viewport.width < 768) return null;

    const margin = 16;
    const btnSize = 48;
    const panelWidth = 400;
    const panelHeight = Math.min(600, viewport.height * 0.82);
    const maxX = Math.max(margin, viewport.width - panelWidth - margin);
    const maxY = Math.max(margin, viewport.height - panelHeight - margin);

    if (draggedPos) {
      return {
        x: Math.min(Math.max(margin, draggedPos.x), maxX),
        y: Math.min(Math.max(margin, draggedPos.y), maxY),
      };
    }

    if (!launcherPos) return null;

    const rawX =
      launcherPos.x + btnSize / 2 > viewport.width / 2
        ? launcherPos.x + btnSize - panelWidth
        : launcherPos.x;
    const rawY =
      launcherPos.y + btnSize / 2 > viewport.height / 2
        ? launcherPos.y + btnSize - panelHeight
        : launcherPos.y;

    return {
      x: Math.min(Math.max(margin, rawX), maxX),
      y: Math.min(Math.max(margin, rawY), maxY),
    };
  }, [draggedPos, isMaximized, launcherPos, viewport]);

  const handleHeaderPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (isMaximized || window.innerWidth < 768) return;
    if (e.pointerType === "mouse" && e.button !== 0) return;
    if ((e.target as HTMLElement).closest("button")) return;

    const panelEl = panelRef.current;
    if (!panelEl) return;
    const rect = panelEl.getBoundingClientRect();

    e.currentTarget.setPointerCapture(e.pointerId);
    panelDragRef.current = {
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      originLeft: rect.left,
      originTop: rect.top,
      width: rect.width,
      height: rect.height,
      moved: false,
    };
  };

  const handleHeaderPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const drag = panelDragRef.current;
    if (!drag || drag.pointerId !== e.pointerId) return;

    const dx = e.clientX - drag.startX;
    const dy = e.clientY - drag.startY;
    if (!drag.moved) {
      if (Math.hypot(dx, dy) <= 4) return;
      drag.moved = true;
      setIsDraggingPanel(true);
    }

    const margin = 16;
    const maxX = Math.max(margin, window.innerWidth - drag.width - margin);
    const maxY = Math.max(margin, window.innerHeight - drag.height - margin);
    const next = {
      x: Math.min(Math.max(margin, drag.originLeft + dx), maxX),
      y: Math.min(Math.max(margin, drag.originTop + dy), maxY),
    };
    latestPanelPosRef.current = next;
    setDraggedPos(next);
  };

  const handleHeaderPointerEnd = (e: React.PointerEvent<HTMLDivElement>) => {
    const drag = panelDragRef.current;
    if (!drag || drag.pointerId !== e.pointerId) return;

    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
    panelDragRef.current = null;
    setIsDraggingPanel(false);

    if (drag.moved && latestPanelPosRef.current && onPanelMove) {
      const pos = latestPanelPosRef.current;
      const btnSize = 48;
      const btnX =
        pos.x + drag.width / 2 > window.innerWidth / 2
          ? pos.x + drag.width - btnSize
          : pos.x;
      const btnY =
        pos.y + drag.height / 2 > window.innerHeight / 2
          ? pos.y + drag.height - btnSize
          : pos.y;
      onPanelMove({ x: btnX, y: btnY });
    }
  };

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
        ref={panelRef}
        role="dialog"
        aria-label={title}
        style={
          panelPos && !isMaximized
            ? { left: panelPos.x, top: panelPos.y }
            : undefined
        }
        className={`fixed inset-0 md:inset-auto z-50 flex flex-col bg-content1 md:rounded-2xl md:border md:border-divider shadow-2xl overflow-hidden ${
          isDraggingPanel ? "transition-none" : "transition-all duration-200"
        } ${
          isMaximized
            ? "md:top-1/2 md:left-1/2 md:-translate-x-1/2 md:-translate-y-1/2 md:w-[760px] md:max-w-[90vw] md:h-[680px] md:max-h-[88vh]"
            : `${panelPos ? "" : "md:bottom-6 md:right-6 "}md:w-[400px] md:h-[600px] md:max-h-[82vh]`
        }`}
      >
      {/* Header */}
      <div
        onPointerDown={handleHeaderPointerDown}
        onPointerMove={handleHeaderPointerMove}
        onPointerUp={handleHeaderPointerEnd}
        onPointerCancel={handleHeaderPointerEnd}
        className={`flex items-center justify-between gap-2 px-3.5 py-3 border-b border-divider bg-content2 shrink-0 select-none ${
          isMaximized
            ? ""
            : isDraggingPanel
              ? "md:cursor-grabbing touch-none"
              : "md:cursor-grab touch-none"
        }`}
      >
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
            {view === "chat" && messages.length === 0 && (
              <p className="text-[11px] text-default-500 leading-tight">
                {t("shopperChat.newChat", "New Chat")}
              </p>
            )}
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
            style={
              background
                ? {
                    backgroundImage: `linear-gradient(135deg, ${background}1a 0%, transparent 55%)`,
                  }
                : undefined
            }
            className={`flex-1 min-h-0 overflow-y-auto p-4 space-y-3 ${chatGradientClass}`}
          >
            {isLoadingConversation ? (
              <div className="flex items-center justify-center py-10">
                <Spinner size="sm" />
              </div>
            ) : messages.length === 0 ? (
              <div className="pt-2 space-y-4">
                <div className="space-y-1">
                  <h3 className="text-base font-bold text-foreground">
                    {t(
                      "shopperChat.emptyHeading",
                      "What are you shopping for?",
                    )}
                  </h3>
                  <p className="text-xs text-default-500 leading-relaxed">
                    {t(
                      "shopperChat.emptySubtitle",
                      "Describe what you're looking for, set a budget or compare products from our catalog.",
                    )}
                  </p>
                </div>
                {starterPrompts.length > 0 && (
                  <div className="flex flex-col items-start gap-2">
                    {starterPrompts.map((prompt, idx) => (
                      <button
                        key={idx}
                        type="button"
                        disabled={isSending}
                        onClick={() => onSendMessage(prompt)}
                        className="rounded-full bg-content1 border border-divider px-3.5 py-2 text-xs font-medium text-foreground flex items-center gap-2 max-w-full hover:border-primary/50 hover:bg-content2 transition-colors cursor-pointer text-start shadow-xs disabled:opacity-50"
                      >
                        <Sparkles
                          className="w-3.5 h-3.5 shrink-0 text-primary"
                          style={iconColor ? { color: iconColor } : undefined}
                        />
                        <span className="truncate">{prompt}</span>
                        <ArrowUpRight className="w-3.5 h-3.5 shrink-0 text-default-400" />
                      </button>
                    ))}
                  </div>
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
