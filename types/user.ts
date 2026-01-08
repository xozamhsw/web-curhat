export interface User {
  uid: string;
  isAnonymous: boolean;
  role: "user" | "admin";
  createdAt: number;
}
