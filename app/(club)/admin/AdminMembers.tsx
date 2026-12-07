"use client";

import { useState } from "react";
import { Button, Field } from "@/components/Field";
import { CITIES, type Member } from "@/lib/types";
import { inviteMember, sendResetLink, setAccess, setRole } from "./actions";
import { Status, useAction } from "./useAction";

const accessLabel: Record<Member["access"], string> = {
  active: "Can sign in",
  invited: "Invitation sent",
  suspended: "Access suspended",
};

export function AdminMembers({ members, myId }: { members: Member[]; myId: string }) {
  const { pending, status, run } = useAction();
  const [inviting, setInviting] = useState(false);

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

      <div className="mt-2 overflow-x-auto">
        <table className="w-full min-w-[44rem] border-collapse text-left">
          <thead className="text-sm text-moss">
            <tr className="border-b border-ink/40">
              <th className="py-3 pr-4 font-normal">Name</th>
              <th className="py-3 pr-4 font-normal">City</th>
              <th className="py-3 pr-4 font-normal">Access</th>
              <th className="py-3 font-normal">
                <span className="sr-only">Actions</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {members.map((m) => {
              const isMe = m.id === myId;
              return (
                <tr key={m.id} className="border-b border-rule align-top">
                  <td className="py-4 pr-4">
                    {m.name}
                    {m.role === "admin" && (
                      <span className="ml-2 text-sm italic text-brass">admin</span>
                    )}
                    <div className="text-sm text-moss">{m.email}</div>
                  </td>
                  <td className="py-4 pr-4">{m.city ?? ""}</td>
                  <td className={`py-4 pr-4 ${m.access === "suspended" ? "text-oxblood" : ""}`}>
                    {accessLabel[m.access]}
                  </td>
                  <td className="py-4">
                    <div className="flex flex-wrap justify-end gap-x-5 gap-y-1 text-sm">
                      {m.access === "active" && (
                        <button
                          disabled={pending}
                          className="text-moss hover:text-ink disabled:opacity-50"
                          onClick={() => run(() => sendResetLink(m.email))}
                        >
                          Send reset link
                        </button>
                      )}
                      {!isMe && m.access === "active" && (
                        <button
                          disabled={pending}
                          className="text-moss hover:text-ink disabled:opacity-50"
                          onClick={() => run(() => setRole(m.id, m.role === "admin" ? "member" : "admin"))}
                        >
                          {m.role === "admin" ? "Remove admin" : "Make admin"}
                        </button>
                      )}
                      {!isMe &&
                        (m.access === "suspended" ? (
                          <button
                            disabled={pending}
                            className="text-green hover:text-ink disabled:opacity-50"
                            onClick={() => run(() => setAccess(m.id, "active"))}
                          >
                            Restore access
                          </button>
                        ) : (
                          <button
                            disabled={pending}
                            className="text-oxblood hover:text-ink disabled:opacity-50"
                            onClick={() => {
                              if (confirm(`Suspend access for ${m.name}? They will be signed out and unable to sign in.`)) {
                                run(() => setAccess(m.id, "suspended"));
                              }
                            }}
                          >
                            Suspend access
                          </button>
                        ))}
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </section>
  );
}
