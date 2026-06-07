import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

import { getServiceClient, requireAdmin } from "../supabase/server";
import type { Message } from "../content";

const auth = z.string().min(1, "Auth token required");

type Row = Record<string, unknown>;

function mapMessage(m: Row): Message {
  return {
    id: String(m.id),
    name: String(m.name ?? ""),
    phone: String(m.phone ?? ""),
    email: (m.email as string) || undefined,
    message: String(m.message ?? ""),
    createdAt: m.created_at ? Date.parse(String(m.created_at)) : Date.now(),
    read: Boolean(m.read),
  };
}

/** Public: submit a contact message. */
export const sendMessage = createServerFn({ method: "POST" })
  .inputValidator(
    z.object({
      name: z.string().min(1),
      phone: z.string().min(1),
      email: z.string().optional(),
      message: z.string().min(1),
    }),
  )
  .handler(async ({ data }): Promise<Message> => {
    const sb = getServiceClient();
    const { data: row, error } = await sb
      .from("messages")
      .insert({
        name: data.name,
        phone: data.phone,
        email: data.email ?? null,
        message: data.message,
        read: false,
      })
      .select("*")
      .single();
    if (error || !row) throw new Error(error?.message ?? "Failed to send message");
    return mapMessage(row);
  });

/** Admin: list all contact messages, newest first. */
export const listMessages = createServerFn({ method: "POST" })
  .inputValidator(z.object({ token: auth }))
  .handler(async ({ data }): Promise<Message[]> => {
    await requireAdmin(data.token);
    const sb = getServiceClient();
    const { data: rows } = await sb
      .from("messages")
      .select("*")
      .order("created_at", { ascending: false });
    return (rows ?? []).map(mapMessage);
  });

export const markMessageRead = createServerFn({ method: "POST" })
  .inputValidator(z.object({ token: auth, id: z.string().min(1) }))
  .handler(async ({ data }) => {
    await requireAdmin(data.token);
    const sb = getServiceClient();
    const { error } = await sb.from("messages").update({ read: true }).eq("id", data.id);
    if (error) throw new Error(error.message);
    return { ok: true };
  });

export const deleteMessage = createServerFn({ method: "POST" })
  .inputValidator(z.object({ token: auth, id: z.string().min(1) }))
  .handler(async ({ data }) => {
    await requireAdmin(data.token);
    const sb = getServiceClient();
    const { error } = await sb.from("messages").delete().eq("id", data.id);
    if (error) throw new Error(error.message);
    return { ok: true };
  });
