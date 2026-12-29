import React, { useState } from "react";
import { Check, Pencil, Plus, Trash2, X } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Button, Input, Spinner } from "@/components/ui";
import type { ShopperChatConversationSummary } from "@/types/shopperChat";

interface ShopperChatHistoryProps {
  conversations: ShopperChatConversationSummary[];
  activeConversationId: number | null;
  isLoading: boolean;
  onSelect: (id: number) => void;
  onNewChat: () => void;
  onRename: (id: number, title: string) => Promise<boolean>;
  onDelete: (id: number) => Promise<boolean>;
}

export const ShopperChatHistory: React.FC<ShopperChatHistoryProps> = ({
  conversations,
  activeConversationId,
  isLoading,
  onSelect,
  onNewChat,
  onRename,
  onDelete,
}) => {
  const { t } = useTranslation();
  const [editingId, setEditingId] = useState<number | null>(null);
  const [draftTitle, setDraftTitle] = useState("");
  const [confirmDeleteId, setConfirmDeleteId] = useState<number | null>(null);
  const [busyId, setBusyId] = useState<number | null>(null);

  const startRename = (conv: ShopperChatConversationSummary) => {
    setConfirmDeleteId(null);
    setEditingId(conv.id);
    setDraftTitle(conv.title);
  };

  const submitRename = async (id: number) => {
    if (!draftTitle.trim()) return;
    setBusyId(id);
    const ok = await onRename(id, draftTitle);
    setBusyId(null);
    if (ok) setEditingId(null);
  };

  const confirmDelete = async (id: number) => {
    setBusyId(id);
    await onDelete(id);
    setBusyId(null);
    setConfirmDeleteId(null);
  };

  return (
    <div className="flex-1 flex flex-col min-h-0 p-3 gap-3 overflow-y-auto">
      <Button
        color="primary"
        size="sm"
        startContent={<Plus className="w-4 h-4" />}
        onPress={onNewChat}
        className="w-full shrink-0"
      >
        {t("shopperChat.newChat", "New Chat")}
      </Button>

      {isLoading ? (
        <div className="flex-1 flex items-center justify-center py-8">
          <Spinner size="sm" />
        </div>
      ) : conversations.length === 0 ? (
        <div className="flex-1 flex items-center justify-center text-center text-xs text-default-500 px-4 py-8">
          {t(
            "shopperChat.emptyHistory",
            "No past conversations yet. Start a new chat to ask for product recommendations.",
          )}
        </div>
      ) : (
        <div className="space-y-2">
          {conversations.map((conv) => {
            const isActive = conv.id === activeConversationId;
            const isBusy = busyId === conv.id;

            return (
              <div
                key={conv.id}
                className={`rounded-xl border p-2.5 transition-colors ${
                  isActive
                    ? "border-primary bg-primary/5"
                    : "border-divider bg-content1 hover:border-primary/60"
                }`}
              >
                {editingId === conv.id ? (
                  <div className="flex items-center gap-1.5">
                    <Input
                      size="sm"
                      value={draftTitle}
                      onValueChange={setDraftTitle}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") void submitRename(conv.id);
                        if (e.key === "Escape") setEditingId(null);
                      }}
                      className="flex-1"
                    />
                    <Button
                      isIconOnly
                      size="sm"
                      color="primary"
                      isLoading={isBusy}
                      aria-label={t("shopperChat.save", "Save")}
                      onPress={() => void submitRename(conv.id)}
                    >
                      <Check className="w-3.5 h-3.5" />
                    </Button>
                    <Button
                      isIconOnly
                      size="sm"
                      variant="light"
                      aria-label={t("shopperChat.cancel", "Cancel")}
                      onPress={() => setEditingId(null)}
                    >
                      <X className="w-3.5 h-3.5" />
                    </Button>
                  </div>
                ) : confirmDeleteId === conv.id ? (
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="text-danger font-medium">
                      {t("shopperChat.confirmDelete", "Delete this chat?")}
                    </span>
                    <div className="flex items-center gap-1">
                      <Button
                        size="sm"
                        color="danger"
                        isLoading={isBusy}
                        onPress={() => void confirmDelete(conv.id)}
                        className="h-7 px-2.5 text-xs"
                      >
                        {t("shopperChat.delete", "Delete")}
                      </Button>
                      <Button
                        size="sm"
                        variant="light"
                        onPress={() => setConfirmDeleteId(null)}
                        className="h-7 px-2.5 text-xs"
                      >
                        {t("shopperChat.cancel", "Cancel")}
                      </Button>
                    </div>
                  </div>
                ) : (
                  <div className="flex items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => onSelect(conv.id)}
                      className="flex-1 min-w-0 text-left cursor-pointer"
                    >
                      <p className="text-xs font-medium text-foreground truncate">
                        {conv.title || t("shopperChat.untitled", "Untitled Chat")}
                      </p>
                    </button>
                    <div className="flex items-center gap-1 shrink-0">
                      <Button
                        isIconOnly
                        size="sm"
                        variant="light"
                        aria-label={t("shopperChat.rename", "Rename")}
                        onPress={() => startRename(conv)}
                        className="w-7 h-7 min-w-7"
                      >
                        <Pencil className="w-3.5 h-3.5 text-default-500" />
                      </Button>
                      <Button
                        isIconOnly
                        size="sm"
                        variant="light"
                        aria-label={t("shopperChat.delete", "Delete")}
                        onPress={() => {
                          setEditingId(null);
                          setConfirmDeleteId(conv.id);
                        }}
                        className="w-7 h-7 min-w-7"
                      >
                        <Trash2 className="w-3.5 h-3.5 text-danger" />
                      </Button>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
