import { supabase } from "./supabase";

export type GuestbookMessage = {
  id: string;
  name: string;
  message: string;
  created_at: string;
};

const PAGE_SIZE = 4;

type MessagePage = {
  messages: GuestbookMessage[];
  hasMore: boolean;
};

// Get the newest 5 messages
export async function getLatestMessages(): Promise<MessagePage> {
  const { data, error } = await supabase
    .from("guestbook_messages")
    .select("id, name, message, created_at")
    .order("created_at", { ascending: false })
    .order("id", { ascending: false })
    .limit(PAGE_SIZE + 1);

  if (error) throw error;

  const rows = (data ?? []) as GuestbookMessage[];

  return {
    messages: rows.slice(0, PAGE_SIZE),
    hasMore: rows.length > PAGE_SIZE,
  };
}

// Get the next 5 older messages
export async function getOlderMessages(
  oldestMessage: GuestbookMessage
): Promise<MessagePage> {
  const { data, error } = await supabase
    .from("guestbook_messages")
    .select("id, name, message, created_at")
    .or(
      `created_at.lt.${oldestMessage.created_at},and(created_at.eq.${oldestMessage.created_at},id.lt.${oldestMessage.id})`
    )
    .order("created_at", { ascending: false })
    .order("id", { ascending: false })
    .limit(PAGE_SIZE + 1);

  if (error) throw error;

  const rows = (data ?? []) as GuestbookMessage[];

  return {
    messages: rows.slice(0, PAGE_SIZE),
    hasMore: rows.length > PAGE_SIZE,
  };
}

// Submit a new message
export async function submitMessage(
  name: string,
  message: string
): Promise<GuestbookMessage> {
  const cleanName = name.trim() || "anonymous";
  const cleanMessage = message.trim();

  if (!cleanMessage) {
    throw new Error("Please write a message first!");
  }

  if (cleanName.length > 24) {
    throw new Error("Nickname must be 24 characters or less.");
  }

  if (cleanMessage.length > 10000) {
    throw new Error("Message must be 10000 characters or less.");
  }

  const { data, error } = await supabase
    .from("guestbook_messages")
    .insert({
      name: cleanName,
      message: cleanMessage,
    })
    .select("id, name, message, created_at")
    .single();

  if (error) throw error;

  return data as GuestbookMessage;
}