import { useCallback, useEffect, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { useDispatch, useSelector } from "react-redux";
import { toastError } from "@/components/ui";
import type { RootState } from "@/lib/redux/store";
import {
  deleteGuestConversation,
  renameGuestConversation,
  upsertGuestConversation,
} from "@/lib/redux/slices/guestShopperChatSlice";
import {
  createShopperChat,
  deleteShopperConversation,
  getShopperConversation,
  getShopperConversations,
  refineShopperChat,
  renameShopperConversation,
  sendShopperChatMessage,
} from "@/services/shopperChat";
import type {
  ShopperChatConversationSummary,
  ShopperChatMessage,
  ShopperChatRefinementOption,
} from "@/types/shopperChat";

export type ShopperChatView = "chat" | "history";

const extractErrorMessage = (error: unknown, fallback: string): string => {
  const err = error as {
    response?: { status?: number; data?: { message?: string } };
    message?: string;
  };
  if (err?.response?.status === 429) {
    return fallback;
  }
  return err?.response?.data?.message || err?.message || fallback;
};

const deriveGuestTitle = (messages: ShopperChatMessage[]): string => {
  const firstUserMsg = messages.find((m) => m.role === "user")?.text.trim();
  if (!firstUserMsg) return "New Chat";
  return firstUserMsg.length > 48
    ? `${firstUserMsg.slice(0, 48)}...`
    : firstUserMsg;
};

export const useShopperChat = (isLoggedIn: boolean) => {
  const { t } = useTranslation();
  const dispatch = useDispatch();
  const guestConversations = useSelector(
    (state: RootState) => state.guestShopperChat.conversations,
  );

  const [isOpen, setIsOpen] = useState(false);
  const [view, setView] = useState<ShopperChatView>("chat");
  const [activeConversationId, setActiveConversationId] = useState<
    number | null
  >(null);
  const [messages, setMessages] = useState<ShopperChatMessage[]>([]);
  const [isSending, setIsSending] = useState(false);
  const [serverConversations, setServerConversations] = useState<
    ShopperChatConversationSummary[]
  >([]);
  const [isLoadingHistory, setIsLoadingHistory] = useState(false);
  const [isLoadingConversation, setIsLoadingConversation] = useState(false);

  useEffect(() => {
    setActiveConversationId(null);
    setMessages([]);
    setView("chat");
    if (!isLoggedIn) {
      setServerConversations([]);
    }
  }, [isLoggedIn]);

  const conversations: ShopperChatConversationSummary[] = useMemo(() => {
    if (isLoggedIn) return serverConversations;
    return guestConversations.map(({ id, title, updated_at }) => ({
      id,
      title,
      updated_at,
    }));
  }, [isLoggedIn, serverConversations, guestConversations]);

  const persistGuestMessages = useCallback(
    (convId: number, nextMessages: ShopperChatMessage[]) => {
      const existing = guestConversations.find((c) => c.id === convId);
      dispatch(
        upsertGuestConversation({
          id: convId,
          title: existing?.title || deriveGuestTitle(nextMessages),
          updated_at: new Date().toISOString(),
          messages: nextMessages,
        }),
      );
    },
    [dispatch, guestConversations],
  );

  const loadHistory = useCallback(async () => {
    if (!isLoggedIn) return;
    setIsLoadingHistory(true);
    try {
      const res = await getShopperConversations();
      if (res.success && res.data) {
        setServerConversations(res.data.conversations ?? []);
      }
    } catch (error) {
      toastError(
        extractErrorMessage(
          error,
          t("shopperChat.historyError", "Failed to load chat history."),
        ),
      );
    } finally {
      setIsLoadingHistory(false);
    }
  }, [isLoggedIn, t]);

  const openHistory = useCallback(() => {
    setView("history");
    if (isLoggedIn) {
      void loadHistory();
    }
  }, [isLoggedIn, loadHistory]);

  const openConversation = useCallback(
    async (conversationId: number) => {
      setView("chat");
      if (!isLoggedIn) {
        const found = guestConversations.find((c) => c.id === conversationId);
        if (found) {
          setActiveConversationId(found.id);
          setMessages(found.messages);
        }
        return;
      }

      setIsLoadingConversation(true);
      try {
        const res = await getShopperConversation(conversationId);
        if (res.success && res.data) {
          setActiveConversationId(res.data.id);
          setMessages(res.data.messages ?? []);
        }
      } catch (error) {
        toastError(
          extractErrorMessage(
            error,
            t("shopperChat.loadError", "Failed to load conversation."),
          ),
        );
      } finally {
        setIsLoadingConversation(false);
      }
    },
    [guestConversations, isLoggedIn, t],
  );

  const startNewChat = useCallback(() => {
    setActiveConversationId(null);
    setMessages([]);
    setView("chat");
  }, []);

  const sendMessage = useCallback(
    async (rawText: string) => {
      const text = rawText.trim();
      if (!text || isSending) return;

      setView("chat");
      setIsSending(true);
      const baseMessages: ShopperChatMessage[] = [
        ...messages.map((m) =>
          m.refinements ? { ...m, refinements: null } : m,
        ),
        { role: "user", text },
      ];
      setMessages(baseMessages);

      let convId = activeConversationId;
      if (!isLoggedIn && !convId) {
        convId = -Date.now();
        setActiveConversationId(convId);
      }

      try {
        if (isLoggedIn && !convId) {
          const created = await createShopperChat();
          if (created.success && created.data?.id) {
            convId = created.data.id;
            setActiveConversationId(convId);
          }
        }

        const res = await sendShopperChatMessage({
          message: text,
          ...(isLoggedIn && convId ? { conversation_id: convId } : {}),
        });

        if (res.success && res.data) {
          const { reply, products, refinements } = res.data;
          const nextMessages: ShopperChatMessage[] = [
            ...baseMessages,
            {
              role: "assistant",
              text: reply,
              products: products ?? [],
              refinements: refinements ?? null,
            },
          ];
          setMessages(nextMessages);
          if (!isLoggedIn && convId) {
            persistGuestMessages(convId, nextMessages);
          }
        } else {
          if (!isLoggedIn && convId) {
            persistGuestMessages(convId, baseMessages);
          }
          toastError(
            res.message ||
              t("shopperChat.sendError", "Unable to get a response right now."),
          );
        }
      } catch (error) {
        if (!isLoggedIn && convId) {
          persistGuestMessages(convId, baseMessages);
        }
        const err = error as { response?: { status?: number } };
        const fallback =
          err?.response?.status === 429
            ? t(
                "shopperChat.rateLimit",
                "Too many messages. Please wait a moment and try again.",
              )
            : t("shopperChat.sendError", "Unable to get a response right now.");
        toastError(extractErrorMessage(error, fallback));
      } finally {
        setIsSending(false);
      }
    },
    [
      activeConversationId,
      isLoggedIn,
      isSending,
      messages,
      persistGuestMessages,
      t,
    ],
  );

  const selectRefinement = useCallback(
    async (token: string, option: ShopperChatRefinementOption) => {
      if (isSending) return;

      setIsSending(true);
      const baseMessages: ShopperChatMessage[] = [
        ...messages.map((m) =>
          m.refinements ? { ...m, refinements: null } : m,
        ),
        { role: "user", text: option.label },
      ];
      setMessages(baseMessages);

      try {
        const res = await refineShopperChat({
          token,
          option_id: option.id,
        });

        if (res.success && res.data) {
          const nextMessages: ShopperChatMessage[] = [
            ...baseMessages,
            {
              role: "assistant",
              text: res.data.reply,
              products: res.data.products ?? [],
              refinements: res.data.refinements ?? null,
            },
          ];
          setMessages(nextMessages);
          if (!isLoggedIn && activeConversationId) {
            persistGuestMessages(activeConversationId, nextMessages);
          }
        } else {
          toastError(
            res.message ||
              t("shopperChat.refineError", "Could not refine results."),
          );
        }
      } catch (error) {
        toastError(
          extractErrorMessage(
            error,
            t("shopperChat.refineError", "Could not refine results."),
          ),
        );
      } finally {
        setIsSending(false);
      }
    },
    [activeConversationId, isLoggedIn, isSending, messages, persistGuestMessages, t],
  );

  const renameConversation = useCallback(
    async (conversationId: number, title: string) => {
      const trimmed = title.trim();
      if (!trimmed) return false;

      if (!isLoggedIn) {
        dispatch(renameGuestConversation({ id: conversationId, title: trimmed }));
        return true;
      }

      try {
        const res = await renameShopperConversation(conversationId, trimmed);
        if (res.success) {
          setServerConversations((prev) =>
            prev.map((c) =>
              c.id === conversationId
                ? {
                    ...c,
                    title: res.data?.title ?? trimmed,
                    updated_at: res.data?.updated_at ?? c.updated_at,
                  }
                : c,
            ),
          );
          return true;
        }
        toastError(
          res.message ||
            t("shopperChat.renameError", "Failed to rename conversation."),
        );
      } catch (error) {
        toastError(
          extractErrorMessage(
            error,
            t("shopperChat.renameError", "Failed to rename conversation."),
          ),
        );
      }
      return false;
    },
    [dispatch, isLoggedIn, t],
  );

  const deleteConversation = useCallback(
    async (conversationId: number) => {
      if (!isLoggedIn) {
        dispatch(deleteGuestConversation(conversationId));
        if (activeConversationId === conversationId) {
          setActiveConversationId(null);
          setMessages([]);
        }
        return true;
      }

      try {
        const res = await deleteShopperConversation(conversationId);
        if (res.success) {
          setServerConversations((prev) =>
            prev.filter((c) => c.id !== conversationId),
          );
          if (activeConversationId === conversationId) {
            setActiveConversationId(null);
            setMessages([]);
          }
          return true;
        }
        toastError(
          res.message ||
            t("shopperChat.deleteError", "Failed to delete conversation."),
        );
      } catch (error) {
        toastError(
          extractErrorMessage(
            error,
            t("shopperChat.deleteError", "Failed to delete conversation."),
          ),
        );
      }
      return false;
    },
    [activeConversationId, dispatch, isLoggedIn, t],
  );

  return {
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
  };
};
