export type City = "Tokyo" | "Seoul" | "Taipei";
export const CITIES: City[] = ["Tokyo", "Seoul", "Taipei"];

export type Reply = "accepted" | "declined" | "awaiting";
export type Access = "active" | "invited" | "suspended";
/** The owner is an admin who alone can make or remove admins. */
export type Role = "member" | "admin" | "owner";
export const isAdmin = (role: Role) => role === "admin" || role === "owner";

export type Member = {
  id: string;
  name: string;
  email: string;
  city: City | null;
  role: Role;
  access: Access;
  /** Copied (cc) on club emails, if the member has given one. */
  secretaryEmail: string | null;
  /** What the member gives on first sign-in and keeps up to date under "My details". */
  details: MemberDetails;
  /** False until the member has filled in their details (club mailboxes never need to). */
  detailsComplete: boolean;
};

export type MemberDetails = {
  familyName: string;
  givenName: string;
  country: string;
  phone: string;
  company: string;
  jobTitle: string;
};

/** A private note on a member, seen only by the owner and admins. */
export type MemberNote = {
  body: string;
  updatedAt: string; // ISO timestamp
  updatedBy: string | null; // member id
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
  /** Optional link to the place on a map. */
  mapUrl: string | null;
};

export type Notice = {
  id: string;
  date: string;
  title: string;
  body: string;
};

/** What a server action reports back to the form that called it. */
export type ActionResult = { ok: true; message?: string } | { ok: false; error: string };
