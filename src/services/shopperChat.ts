import { api } from "./client";
import type { ApiResponse } from "@/types/common";
import type {
  ShopperChatConversationDetail,
  ShopperChatConversationsResponse,
  ShopperChatConversationSummary,
  ShopperChatSendResponse,
} from "@/types/shopperChat";

const JSON_HEADERS = {
  Accept: "application/json",
  "Content-Type": "application/json",
};

export const createShopperChat = async (): Promise<
  ApiResponse<{ id: number }>
> => {
  const response = await api.post<ApiResponse<{ id: number }>>(
    "/shopper-chat/create-chat",
    {},
    { headers: JSON_HEADERS },
  );
  return response.data;
};

export const getShopperConversations = async (
  page?: number,
): Promise<ApiResponse<ShopperChatConversationsResponse>> => {
  const response = await api.get<
    ApiResponse<ShopperChatConversationsResponse>
  >("/shopper-chat/conversations", {
    params: page ? { page } : undefined,
    headers: { Accept: "application/json" },
  });
  return response.data;
};

export const getShopperConversation = async (
  conversationId: number,
): Promise<ApiResponse<ShopperChatConversationDetail>> => {
  const response = await api.get<ApiResponse<ShopperChatConversationDetail>>(
    `/shopper-chat/conversations/${conversationId}`,
    { headers: { Accept: "application/json" } },
  );
  return response.data;
};

export const renameShopperConversation = async (
  conversationId: number,
  title: string,
): Promise<ApiResponse<ShopperChatConversationSummary>> => {
  const response = await api.patch<ApiResponse<ShopperChatConversationSummary>>(
    `/shopper-chat/conversations/${conversationId}`,
    { title },
    { headers: JSON_HEADERS },
  );
  return response.data;
};

export const deleteShopperConversation = async (
  conversationId: number,
): Promise<ApiResponse<null>> => {
  const response = await api.delete<ApiResponse<null>>(
    `/shopper-chat/conversations/${conversationId}`,
    { headers: { Accept: "application/json" } },
  );
  return response.data;
};

export const sendShopperChatMessage = async (payload: {
  message: string;
  conversation_id?: number;
}): Promise<ApiResponse<ShopperChatSendResponse>> => {
  const response = await api.post<ApiResponse<ShopperChatSendResponse>>(
    "/shopper-chat",
    payload,
    { headers: JSON_HEADERS },
  );
  return response.data;
};

export const refineShopperChat = async (payload: {
  token: string;
  option_id: number | null;
}): Promise<ApiResponse<ShopperChatSendResponse>> => {
  const response = await api.post<ApiResponse<ShopperChatSendResponse>>(
    "/shopper-chat/refine",
    payload,
    { headers: JSON_HEADERS },
  );
  return response.data;
};
