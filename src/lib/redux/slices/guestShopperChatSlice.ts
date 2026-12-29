import { createSlice, PayloadAction } from "@reduxjs/toolkit";
import type { ShopperChatMessage } from "@/types/shopperChat";

export interface GuestShopperChatConversation {
  id: number;
  title: string;
  updated_at: string;
  messages: ShopperChatMessage[];
}

interface GuestShopperChatState {
  conversations: GuestShopperChatConversation[];
}

const MAX_GUEST_CONVERSATIONS = 20;

const initialState: GuestShopperChatState = {
  conversations: [],
};

const guestShopperChatSlice = createSlice({
  name: "guestShopperChat",
  initialState,
  reducers: {
    upsertGuestConversation: (
      state,
      action: PayloadAction<GuestShopperChatConversation>,
    ) => {
      const idx = state.conversations.findIndex(
        (c) => c.id === action.payload.id,
      );
      if (idx >= 0) {
        state.conversations.splice(idx, 1);
      }
      state.conversations.unshift(action.payload);
      if (state.conversations.length > MAX_GUEST_CONVERSATIONS) {
        state.conversations = state.conversations.slice(
          0,
          MAX_GUEST_CONVERSATIONS,
        );
      }
    },
    renameGuestConversation: (
      state,
      action: PayloadAction<{ id: number; title: string }>,
    ) => {
      const conv = state.conversations.find((c) => c.id === action.payload.id);
      if (conv) {
        conv.title = action.payload.title;
        conv.updated_at = new Date().toISOString();
      }
    },
    deleteGuestConversation: (state, action: PayloadAction<number>) => {
      state.conversations = state.conversations.filter(
        (c) => c.id !== action.payload,
      );
    },
    clearGuestConversations: (state) => {
      state.conversations = [];
    },
  },
});

export const {
  upsertGuestConversation,
  renameGuestConversation,
  deleteGuestConversation,
  clearGuestConversations,
} = guestShopperChatSlice.actions;

export default guestShopperChatSlice.reducer;
