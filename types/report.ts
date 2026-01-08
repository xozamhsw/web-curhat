export interface ReportItem {
  id: string;
  type: "curhat" | "comment" | "reply";
  curhatId: string;
  commentId?: string;
  commentText?: string;
  commentOwnerId: string;
  reportedBy: string;
  status: "pending" | "approved" | "rejected";
  reportedAt: any; // Firebase Timestamp
}
