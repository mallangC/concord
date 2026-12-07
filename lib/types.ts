export type City = "Tokyo" | "Seoul" | "Taipei";
export const CITIES: City[] = ["Tokyo", "Seoul", "Taipei"];

export type Reply = "accepted" | "declined" | "awaiting";
export type Access = "active" | "invited" | "suspended";

export type Member = {
  id: string;
  name: string;
  email: string;
  city: City | null;
  role: "member" | "admin";
  access: Access;
};

export type ClubEvent = {
  id: string;
  kind: "gathering" | "occasion";
  title: string;
  date: string; // ISO date
  time: string;
  place: string;
  city: string;
  dress: string;
  replyBy: string; // ISO date
  note: string | null;
};

export type Notice = {
  id: string;
  date: string;
  title: string;
  body: string;
};

/** What a server action reports back to the form that called it. */
export type ActionResult = { ok: true; message?: string } | { ok: false; error: string };
