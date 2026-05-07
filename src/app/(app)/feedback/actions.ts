'use server';

import { createClient } from '@/lib/supabase/server';
import { Resend } from 'resend';
import { z } from 'zod';

const FeedbackSchema = z.object({
  message: z.string().trim().min(1, 'Please write something first.').max(5000),
});

const FEEDBACK_TO = 'builtbyabdul@gmail.com';
// Until a custom domain is verified in Resend, use their shared sender.
// Once you verify a domain, swap this to e.g. `feedback@yourdomain.com`.
const FEEDBACK_FROM = process.env.RESEND_FROM ?? 'Output Feedback <onboarding@resend.dev>';

function escapeHtml(s: string) {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export async function submitFeedback(data: { message: string }) {
  const parsed = FeedbackSchema.safeParse(data);
  if (!parsed.success) return { error: parsed.error.issues[0].message };

  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: 'Not authenticated' };

  const { error } = await supabase.from('feedback').insert({
    user_id: user.id,
    message: parsed.data.message,
  });

  if (error) return { error: error.message };

  // Fire-and-forget email notification. We've already persisted the feedback
  // to Supabase, so we don't fail the user-facing submit if email delivery
  // hiccups — just log it.
  const apiKey = process.env.RESEND_API_KEY;
  if (apiKey) {
    try {
      const resend = new Resend(apiKey);
      const fromUser = user.email ?? user.id;
      const text = parsed.data.message;
      const html = `
        <div style="font-family: ui-sans-serif, system-ui, -apple-system, Segoe UI, Roboto, sans-serif; line-height: 1.6; color: #111;">
          <p style="margin: 0 0 12px; font-size: 13px; color: #666;">
            From: <strong>${escapeHtml(fromUser)}</strong>
          </p>
          <div style="white-space: pre-wrap; font-size: 15px;">${escapeHtml(text)}</div>
        </div>
      `;
      await resend.emails.send({
        from: FEEDBACK_FROM,
        to: FEEDBACK_TO,
        replyTo: user.email ?? undefined,
        subject: `Output feedback from ${fromUser}`,
        text: `From: ${fromUser}\n\n${text}`,
        html,
      });
    } catch (e) {
      console.error('[feedback] email send failed', e);
    }
  } else {
    console.warn('[feedback] RESEND_API_KEY not set; skipping email notification');
  }

  return { success: true };
}
