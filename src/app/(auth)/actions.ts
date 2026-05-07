'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { z } from 'zod';

const LoginSchema = z.object({
  email: z.email('Invalid email address'),
  password: z.string().min(6, 'Password must be at least 6 characters').max(128),
});

const SignupSchema = z.object({
  email: z.email('Invalid email address'),
  password: z.string().min(8, 'Password must be at least 8 characters').max(128),
  displayName: z.string().max(100).optional(),
});

export async function login(formData: FormData) {
  const parsed = LoginSchema.safeParse({
    email: formData.get('email'),
    password: formData.get('password'),
  });
  if (!parsed.success) return { error: parsed.error.issues[0].message };

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword(parsed.data);

  if (error) {
    // Return a generic message to avoid leaking account existence
    return { error: 'Invalid email or password' };
  }

  revalidatePath('/', 'layout');
  redirect('/output');
}

export async function signup(formData: FormData) {
  const parsed = SignupSchema.safeParse({
    email: formData.get('email'),
    password: formData.get('password'),
    displayName: formData.get('displayName'),
  });
  if (!parsed.success) return { error: parsed.error.issues[0].message };

  const { email, password, displayName } = parsed.data;
  const supabase = await createClient();

  const { error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      data: {
        display_name: displayName || email.split('@')[0],
      },
    },
  });

  if (error) {
    return { error: 'Could not create account. Please try again.' };
  }

  revalidatePath('/', 'layout');
  redirect('/onboarding');
}

export async function forgotPassword(formData: FormData) {
  const parsedEmail = z.email().safeParse(formData.get('email'));
  if (!parsedEmail.success) return { error: 'Invalid email address' };

  const supabase = await createClient();

  const { error } = await supabase.auth.resetPasswordForEmail(parsedEmail.data, {
    redirectTo: `${process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000'}/auth/callback?next=/settings`,
  });

  if (error) {
    // Always return success to prevent email enumeration
    return { success: 'Check your email for a password reset link.' };
  }

  return { success: 'Check your email for a password reset link.' };
}

/**
 * Kicks off the Google OAuth flow. Behaviour differs by surface:
 *
 * - Web (default): the action returns the OAuth start URL and the client
 *   navigates to it (`window.location.href = url`). Supabase redirects back
 *   to `${NEXT_PUBLIC_SITE_URL}/auth/callback?code=…`, the callback route
 *   exchanges the code, and the user lands on `/output`.
 *
 * - Desktop (`opts.desktop === true`): the redirectTo becomes the custom
 *   protocol `output://auth/callback`. The client opens the OAuth URL in the
 *   user's default browser via the preload bridge (`window.outputDesktop.openExternal`).
 *   After Google sign-in, Supabase redirects the browser to `output://…`,
 *   macOS hands it off to the Electron main process (see
 *   electron/src/main/index.ts → app.on('open-url')), which forwards the
 *   code to the local Next /auth/callback. The session ends up in the
 *   Electron window's cookie jar — exactly where we want it.
 *
 * **Important**: the `output://` redirect URL must be added to the project's
 * "Redirect URLs" allowlist in Supabase Dashboard → Authentication → URL
 * Configuration. Otherwise Supabase rejects the OAuth start request.
 */
export async function signInWithGoogle(
  opts: { desktop?: boolean } = {}
): Promise<{ url?: string; error?: string }> {
  const supabase = await createClient();
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000';

  const redirectTo = opts.desktop
    ? 'output://auth/callback'
    : `${siteUrl}/auth/callback`;

  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: 'google',
    options: {
      redirectTo,
      // We need the URL back so the client can decide how to follow it
      // (in-page navigation vs. shell.openExternal). Without this, Supabase
      // tries to send a redirect response that we'd have to chase.
      skipBrowserRedirect: true,
      queryParams: {
        access_type: 'offline',
        prompt: 'consent',
      },
    },
  });

  if (error) {
    return { error: 'Could not sign in with Google. Please try again.' };
  }
  if (!data.url) {
    return { error: 'Google sign-in returned no URL. Please try again.' };
  }
  return { url: data.url };
}

export async function logout() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  revalidatePath('/', 'layout');
  redirect('/login');
}
