import type { Product } from "./catalog";

export interface ShopperChatbotSettings {
  enabled: boolean;
  title: string;
  avatar_style: "brand" | string;
  avatar_url: string | null;
  starter_prompts?: string[];
  icon_color?: string | null;
  background?: string | null;
}

export interface AiIntegrationSettings {
  enabled: boolean;
  shopper_chatbot?: ShopperChatbotSettings;
}

export interface ShopperChatConversationSummary {
  id: number;
  title: string;
  updated_at: string;
}

export interface ShopperChatConversationsResponse {
  conversations: ShopperChatConversationSummary[];
  next_page: number | string | null;
}

export interface ShopperChatRefinementOption {
  id: number | null;
  label: string;
}

export interface ShopperChatRefinement {
  token: string;
  filter: {
    type: string;
    options: ShopperChatRefinementOption[];
  };
  step: number;
  is_last: boolean;
}

export interface ShopperChatMessage {
  role: "user" | "assistant";
  text: string;
  products?: Product[];
  refinements?: ShopperChatRefinement | null;
}

export interface ShopperChatConversationDetail {
  id: number;
  messages: ShopperChatMessage[];
}

export interface ShopperChatSendResponse {
  reply: string;
  products: Product[];
  refinements?: ShopperChatRefinement | null;
}
