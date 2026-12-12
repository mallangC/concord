"use client";

import { Fragment, useState } from "react";
import { ActionMenu, type MenuItem } from "@/components/ActionMenu";
import { ConfirmDialog, type ConfirmRequest } from "@/components/ConfirmDialog";
import { Button, Field } from "@/components/Field";
import { formatDate } from "@/lib/format";
import { CITIES, type Member, type MemberNote } from "@/lib/types";
import { inviteMember, removeMember, saveMemberNote, sendResetLink, setAccess, setRole } from "./actions";
import { Status, useAction } from "./useAction";

const accessLabel: Record<Member["access"], string> = {
  active: "Can sign in",
  invited: "Invitation sent",
  suspended: "Access suspended",
};

export function AdminMembers({
  members,
  notes,
  me,
}: {
  members: Member[];
  /** Private notes by member id, for the owner and admins only. */
  notes: Record<string, MemberNote>;
  me: Member;
}) {
  const { pending, status, run } = useAction();
  const [inviting, setInviting] = useState(false);
  const [confirming, setConfirming] = useState<ConfirmRequest | null>(null);
  const [noting, setNoting] = useState<string | null>(null);
  const nameOf = (id: string | null) => members.find((m) => m.id === id)?.name;

  /** Everyday actions first; actions that lock someone out or delete them last. */
  function menuFor(m: Member): MenuItem[][] {
    const isMe = m.id === me.id;
    const iAmOwner = me.role === "owner";
    // Admins manage members; only the owner manages admins. Nobody manages the owner here.
    const canManage = !isMe && m.role !== "owner" && (m.role === "member" || iAmOwner);
    const everyday: MenuItem[] = [];
    const risky: MenuItem[] = [];

    // Any admin may keep a note on anyone, the owner included: it's never shown to the member.
    everyday.push({ label: notes[m.id] ? "Edit note" : "Add a note", onSelect: () => setNoting(m.id) });

    if (m.access === "active") {
      everyday.push({ label: "Send password reset link", onSelect: () => run(() => sendResetLink(m.email)) });
    }
    if (canManage && iAmOwner && m.access === "active") {
      everyday.push(
        m.role === "admin"
          ? { label: "Remove admin role", onSelect: () => run(() => setRole(m.id, "member")) }
          : { label: "Make admin", onSelect: () => run(() => setRole(m.id, "admin")) },
      );
    }
    if (canManage && m.access === "suspended") {
      everyday.push({ label: "Restore access", onSelect: () => run(() => setAccess(m.id, "active")) });
    }
    if (canManage && m.access !== "suspended") {
      risky.push({
        label: "Suspend access",
        danger: true,
        onSelect: () =>
          setConfirming({
            title: `Suspend ${m.name}?`,
            body: "They will be signed out and unable to sign in. Their replies are kept, and you can restore access at any time.",
            confirmLabel: "Suspend access",
            danger: true,
            onConfirm: () => run(() => setAccess(m.id, "suspended")),
          }),
      });
    }
    if (canManage && m.role === "member") {
      risky.push({
        label: "Remove from the club",
        danger: true,
        onSelect: () =>
          setConfirming({
            title: `Remove ${m.name}?`,
            body: "Their account and all their replies will be deleted. This can't be undone.\nTo keep their history, suspend access instead.",
            confirmLabel: "Remove member",
            danger: true,
            onConfirm: () => run(() => removeMember(m.id)),
          }),
      });
    }
    return [everyday, risky];
  }

  return (
    <section aria-labelledby="members-heading">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <h2 id="members-heading" className="font-display text-3xl">
          Members
          <span className="ml-3 text-lg text-moss">{members.length}</span>
        </h2>
        {!inviting && <Button onClick={() => setInviting(true)}>Invite a member</Button>}
      </div>

      {inviting && (
        <form
          action={(form) => run(() => inviteMember(form), () => setInviting(false))}
          className="engraved mt-6 grid gap-6 px-6 py-8 sm:grid-cols-3 sm:px-8"
        >
          <Field id="inv-name" name="name" label="Full name" required />
          <Field id="inv-email" name="email" label="Email" type="email" required />
          <div>
            <label htmlFor="inv-city" className="block text-sm text-moss">
              City
            </label>
            <select
              id="inv-city"
              name="city"
              className="mt-1 w-full border-0 border-b border-rule bg-transparent py-2"
            >
              {CITIES.map((c) => (
                <option key={c}>{c}</option>
              ))}
            </select>
          </div>
          <p className="text-sm text-moss sm:col-span-3">
            They will receive an email with a link to choose a password.
          </p>
          <div className="flex flex-wrap gap-4 sm:col-span-3">
            <Button type="submit" disabled={pending}>
              Send invitation
            </Button>
            <Button type="button" variant="quiet" onClick={() => setInviting(false)}>
              Cancel
            </Button>
          </div>
        </form>
      )}

      <Status status={status} />

      <div className="mt-2">
        {/* Fixed column shares, so spare width doesn't all pool in Name. */}
        <table className="w-full table-fixed border-collapse text-left">
          <thead className="text-sm text-moss">
            <tr className="border-b border-ink/40">
              <th className="w-[54%] py-3 pl-2 pr-2 font-medium sm:w-[36%] sm:pl-6 sm:pr-4">Name</th>
              <th className="hidden py-3 pr-4 font-medium sm:table-cell sm:w-[20%]">City</th>
              <th className="w-[30%] py-3 pr-2 font-medium sm:w-[28%] sm:pr-4">Access</th>
              <th className="w-[16%] py-3 pr-1 text-center font-medium sm:w-[16%] sm:pr-6">Manage</th>
            </tr>
          </thead>
          <tbody>
            {members.map((m) => (
              <Fragment key={m.id}>
              <tr className={`align-top ${noting === m.id ? "" : "border-b border-rule"}`}>
                <td className="break-words py-4 pl-2 pr-2 sm:pl-6 sm:pr-4">
                  {m.name}
                  {m.role !== "member" && (
                    <span className="ml-2 inline-block text-sm italic text-brass">{m.role}</span>
                  )}
                  {(m.details.jobTitle || m.details.company) && (
                    <div className="text-sm italic text-ink">
                      {[m.details.jobTitle, m.details.company].filter(Boolean).join(", ")}
                    </div>
                  )}
                  <div className="break-all text-sm text-moss">{m.email}</div>
                  {m.access === "active" && !m.detailsComplete && (
                    <div className="text-sm italic text-moss">Details not given yet</div>
                  )}
                  {(m.details.phone || m.details.country) && (
                    <div className="text-sm text-moss">
                      {[m.details.phone, m.details.country].filter(Boolean).join(" · ")}
                    </div>
                  )}
                  {m.secretaryEmail && (
                    <div className="break-all text-sm text-moss">
                      <span className="italic">Secretary (cc):</span> {m.secretaryEmail}
                    </div>
                  )}
                  {/* The City column is hidden on small screens, so show it here instead. */}
                  {m.city && <div className="mt-0.5 text-sm text-ink sm:hidden">{m.city}</div>}
                  {notes[m.id] && noting !== m.id && (
                    <NoteText note={notes[m.id]} author={nameOf(notes[m.id].updatedBy)} />
                  )}
                </td>
                <td className="hidden py-4 pr-4 sm:table-cell">{m.city ?? ""}</td>
                <td className={`py-4 pr-2 sm:pr-4 ${m.access === "suspended" ? "text-oxblood" : ""}`}>
                  {accessLabel[m.access]}
                </td>
                <td className="py-3 pr-1 text-center sm:pr-6">
                  <div className="inline-block">
                  <ActionMenu
                    label={`Actions for ${m.name}`}
                    disabled={pending}
                    groups={menuFor(m)}
                  />
                  </div>
                </td>
              </tr>
              {noting === m.id && (
                <tr className="border-b border-rule">
                  <td colSpan={4} className="px-2 pb-6 sm:px-6">
                    <NoteForm
                      member={m}
                      note={notes[m.id]}
                      pending={pending}
                      onSave={(body) => run(() => saveMemberNote(m.id, body), () => setNoting(null))}
                      onCancel={() => setNoting(null)}
                    />
                  </td>
                </tr>
              )}
              </Fragment>
            ))}
          </tbody>
        </table>
      </div>

      <ConfirmDialog request={confirming} onClose={() => setConfirming(null)} />
    </section>
  );
}

/** The note under a member's name: a brass rule, the words as written, and who last wrote it. */
function NoteText({ note, author }: { note: MemberNote; author?: string }) {
  return (
    <div className="mt-2 border-l border-brass/70 pl-3">
      <p className="whitespace-pre-wrap break-words text-sm italic text-ink">{note.body}</p>
      <p className="mt-0.5 text-xs text-moss">
        Note{author ? ` by ${author}` : ""}, {formatDate(note.updatedAt.slice(0, 10))}
      </p>
    </div>
  );
}

function NoteForm({
  member,
  note,
  pending,
  onSave,
  onCancel,
}: {
  member: Member;
  note?: MemberNote;
  pending: boolean;
  onSave: (body: string) => void;
  onCancel: () => void;
}) {
  const [body, setBody] = useState(note?.body ?? "");
  const id = `note-${member.id}`;
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        onSave(body);
      }}
      onKeyDown={(e) => e.key === "Escape" && onCancel()}
      className="engraved px-5 py-6 sm:px-7"
    >
      <label htmlFor={id} className="block text-sm text-moss">
        Note on {member.name}
      </label>
      <textarea
        id={id}
        rows={4}
        maxLength={2000}
        autoFocus
        value={body}
        onChange={(e) => setBody(e.target.value)}
        aria-describedby={`${id}-hint`}
        placeholder="Who they are, who introduced them, anything to remember."
        className="mt-1 w-full resize-y border-0 border-b border-rule bg-transparent py-2 leading-relaxed outline-none placeholder:text-moss/60 focus:border-brass"
      />
      <p id={`${id}-hint`} className="mt-2 text-sm text-moss">
        Seen only by the owner and admins, never by {member.name}.
      </p>
      <div className="mt-5 flex flex-wrap gap-4">
        <Button type="submit" disabled={pending}>
          Save note
        </Button>
        <Button type="button" variant="quiet" onClick={onCancel}>
          Cancel
        </Button>
        {note && (
          <button
            type="button"
            disabled={pending}
            onClick={() => onSave("")}
            className="text-sm text-oxblood hover:text-ink disabled:opacity-50"
          >
            Remove note
          </button>
        )}
      </div>
    </form>
  );
}
