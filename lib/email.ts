import "server-only";
import { formatDate } from "./format";
import { splitLinks } from "./links";
import type { ClubEvent, Notice } from "./types";

/*
 * Club emails to members: an event set as an invitation, or a notice.
 * Sent through Resend's HTTP API (the same account Supabase uses for sign-in mail),
 * one message per member so no one sees anyone else's address.
 * A member's secretary, if given, is copied (cc) on that member's message.
 *
 * Needs RESEND_API_KEY. Optional: SITE_URL (default https://concordclub.jp),
 * EMAIL_FROM (default "Concord Club <events@concordclub.jp>").
 */

export const siteUrl = () => (process.env.SITE_URL || "https://concordclub.jp").replace(/\/$/, "");
const from = () => process.env.EMAIL_FROM || "Concord Club <events@concordclub.jp>";
const replyTo = "events@concordclub.jp";

/** `cc`: the member's secretary, copied on the same message. */
export type Recipient = { email: string; name: string; cc?: string };
export type SendResult = { ok: true; sent: number } | { ok: false; error: string };

type Message = { subject: string; preview: string; html: string; text: string };

/** Sends one copy of the message to each recipient. Resend takes up to 100 per batch. */
export async function sendToMembers(recipients: Recipient[], message: Message): Promise<SendResult> {
  const key = process.env.RESEND_API_KEY;
  if (!key) return { ok: false, error: "Email isn't set up yet (RESEND_API_KEY is missing)." };
  if (recipients.length === 0) return { ok: true, sent: 0 };

  for (let i = 0; i < recipients.length; i += 100) {
    const batch = recipients.slice(i, i + 100).map((r) => ({
      from: from(),
      to: [r.email],
      ...(r.cc && r.cc.toLowerCase() !== r.email.toLowerCase() ? { cc: [r.cc] } : {}),
      reply_to: replyTo,
      subject: message.subject,
      html: message.html,
      text: message.text,
    }));
    const res = await fetch("https://api.resend.com/emails/batch", {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify(batch),
    });
    if (!res.ok) {
      const detail = await res.text().catch(() => "");
      console.error("Resend batch failed", res.status, detail);
      return { ok: false, error: `The email service refused the message (${res.status}).` };
    }
  }
  return { ok: true, sent: recipients.length };
}

/* ------------------------------------------------------------- templates */

const esc = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

/* Cormorant, as on the site; mail apps that block web fonts (Gmail) fall back to Georgia. */
const serif = "'Cormorant Garamond',Garamond,Georgia,'Times New Roman',serif";
const C = { stone: "#edede7", paper: "#f8f8f4", green: "#1e3b30", ink: "#1a211e", moss: "#56625c", brass: "#9c7f3f", brassSoft: "#d5c7a3" };

function button(href: string, label: string) {
  return `
  <table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin:32px auto 0;">
  <tr><td align="center" bgcolor="${C.green}" style="border-radius:2px;">
    <a href="${esc(href)}" style="display:inline-block;padding:14px 28px;font-family:${serif};font-size:16px;font-weight:500;letter-spacing:0.08em;color:${C.paper};text-decoration:none;">${esc(label)}</a>
  </td></tr>
  </table>`;
}

/** The club band, the engraved card holding `card`, and the footer. */
function layout({ title, preview, card, link }: { title: string; preview: string; card: string; link: string }) {
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="color-scheme" content="light only">
<title>${esc(title)}</title>
<link rel="preconnect" href="https://fonts.googleapis.com">
<link href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,500;0,600;1,500&display=swap" rel="stylesheet">
<style>@import url('https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,500;0,600;1,500&display=swap');</style>
</head>
<body style="margin:0;padding:0;background:${C.stone};">
<div style="display:none;max-height:0;overflow:hidden;opacity:0;">${esc(preview)}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:${C.stone};">
<tr><td align="center" style="padding:40px 16px;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:520px;">
    <tr><td align="center" style="background:${C.green};padding:36px 24px 30px;">
      <img src="${siteUrl()}/email/header.png" width="264" height="80" alt="Concord Club" style="display:block;border:0;margin:0 auto;color:#f8f8f4;font-family:Georgia,serif;font-size:22px;letter-spacing:4px;">
    </td></tr>
    <tr><td style="background:${C.paper};padding:28px 24px 32px;">
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="border:1px solid ${C.brass};">
      <tr><td style="padding:5px;">
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="border:1px solid ${C.brassSoft};">
        <tr><td align="center" style="padding:40px 28px 36px;font-family:${serif};font-weight:500;color:${C.ink};">
${card}
        </td></tr>
        </table>
      </td></tr>
      </table>
    </td></tr>
    <tr><td align="center" style="padding:24px 16px 0;font-family:${serif};font-size:13px;line-height:1.7;color:${C.moss};">
      Concord Club, Tokyo<br>
      You received this email as a member of the club. Sign in to read it on the members' pages.<br>
      If the button doesn't work, copy this address into your browser:<br>
      <span style="word-break:break-all;color:${C.green};">${esc(link)}</span>
    </td></tr>
  </table>
</td></tr>
</table>
</body>
</html>`;
}

const flourish = `
          <table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin:26px auto;">
          <tr>
            <td style="width:56px;border-top:1px solid ${C.brass};font-size:0;line-height:0;">&nbsp;</td>
            <td style="padding:0 10px;font-size:9px;line-height:1;color:${C.brass};">&#9670;</td>
            <td style="width:56px;border-top:1px solid ${C.brass};font-size:0;line-height:0;">&nbsp;</td>
          </tr>
          </table>`;

/** The event as an engraved invitation, with a button to reply on the site. */
export function eventEmail(event: ClubEvent, mapHref: string | undefined): Message {
  const link = `${siteUrl()}/events#${event.id}`;
  const when = formatDate(event.date, { weekday: "long" });
  const opening =
    event.kind === "occasion"
      ? "The committee requests the pleasure of your company for a"
      : "The pleasure of your company is requested at the";
  const replyBy = formatDate(event.replyBy, { year: undefined });

  const card = `
          <p style="margin:0;font-size:16px;line-height:1.6;font-style:italic;color:${C.moss};">${esc(opening)}</p>
          <p style="margin:12px 0 0;font-size:30px;line-height:1.2;color:${C.green};">${esc(event.title)}</p>
          ${flourish}
          <p style="margin:0;font-size:17px;line-height:1.6;">${esc(when)}<br>${esc(event.time)}<span style="color:${C.moss};">, ${esc(event.city)} time</span></p>
          <p style="margin:16px 0 0;font-size:16px;line-height:1.6;">${esc(event.place)}<br>${esc(event.city)}</p>
          ${mapHref ? `<p style="margin:8px 0 0;font-size:13px;"><a href="${esc(mapHref)}" style="color:${C.moss};text-decoration:none;border-bottom:1px solid ${C.brass};">View map</a></p>` : ""}
          ${event.note ? `<p style="margin:22px auto 0;max-width:320px;font-size:15px;line-height:1.6;font-style:italic;color:${C.moss};">${esc(event.note)}</p>` : ""}
          <p style="margin:30px 0 0;padding-top:16px;border-top:1px solid #cfd1c8;font-size:13px;line-height:1.8;color:${C.moss};">
            Dress: ${esc(event.dress)}<br>R.s.v.p. by ${esc(replyBy)}
          </p>
          ${button(link, "Reply to the invitation")}`;

  const text = [
    opening,
    event.title,
    "",
    when,
    `${event.time}, ${event.city} time`,
    `${event.place}, ${event.city}`,
    mapHref ? `Map: ${mapHref}` : "",
    event.note ?? "",
    "",
    `Dress: ${event.dress}`,
    `R.s.v.p. by ${replyBy}`,
    "",
    `Reply on the club site: ${link}`,
  ]
    .filter((line, i, all) => line !== "" || all[i - 1] !== "")
    .join("\n");

  return {
    subject: `Invitation: ${event.title}, ${formatDate(event.date, { year: undefined }).trim()}`,
    preview: `${when}, ${event.time} at ${event.place}. Please reply by ${replyBy}.`,
    html: layout({ title: event.title, preview: `${when}, ${event.time} at ${event.place}.`, card, link }),
    text,
  };
}

/** A notice from the committee, with its links kept and a button to the members' page. */
export function noticeEmail(notice: Notice): Message {
  const link = `${siteUrl()}/members#notice-${notice.id}`;
  const body = splitLinks(notice.body)
    .map((p) =>
      "href" in p
        ? `<a href="${esc(p.href)}" style="color:${C.green};text-decoration:none;border-bottom:1px solid ${C.brass};">${esc(p.label)}</a>`
        : esc(p.text),
    )
    .join("")
    .replace(/\n/g, "<br>");
  const plainBody = splitLinks(notice.body)
    .map((p) => ("href" in p ? (p.label === p.href ? p.href : `${p.label} (${p.href})`) : p.text))
    .join("");

  const card = `
          <p style="margin:0;font-size:13px;letter-spacing:2px;text-transform:uppercase;color:${C.moss};">A notice from the committee</p>
          <p style="margin:12px 0 0;font-size:26px;line-height:1.25;color:${C.green};">${esc(notice.title)}</p>
          ${flourish}
          <div style="margin:0 auto;max-width:400px;text-align:left;font-size:16px;line-height:1.7;">${body}</div>
          ${button(link, "Read on the club site")}`;

  const firstLine = notice.body.split("\n").find((l) => l.trim()) ?? "";
  return {
    subject: notice.title,
    preview: plainBody.replace(/\s+/g, " ").slice(0, 140) || firstLine,
    html: layout({ title: notice.title, preview: plainBody.replace(/\s+/g, " ").slice(0, 140), card, link }),
    text: `A notice from the committee\n\n${notice.title}\n\n${plainBody}\n\nRead on the club site: ${link}`,
  };
}
