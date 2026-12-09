export type FeedbackCategory = "suggestion" | "note" | "complaint";

export interface InboxThread {
  id: string;
  category: FeedbackCategory;
  status: "open" | "replied";
  unreadByAdmin: boolean;
  unreadByUser: number;
  createdAt: number;
  updatedAt: number;
  lastMessagePreview: string;
  lastSender: "user" | "admin";
}

export interface InboxMessage {
  id: string;
  threadId: string;
  sender: "user" | "admin";
  body: string;
  createdAt: number;
}
