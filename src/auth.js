import { NEON_AUTH_URL, NEON_DATA_API_URL } from './config.js';

let neonClientPromise;

export function getNeonClient() {
  if (!neonClientPromise) {
    neonClientPromise = import('https://esm.sh/@neon/neon-js@0.10.3?bundle')
      .then(({ createClient }) => createClient({
        auth: { url: NEON_AUTH_URL },
        dataApi: { url: NEON_DATA_API_URL }
      }));
  }
  return neonClientPromise;
}

async function getAuthClient() {
  const client = await getNeonClient();
  return client.auth;
}

export const isConfigured = () => Boolean(NEON_AUTH_URL);

export async function signUp(email, password, name) {
  const auth = await getAuthClient();
  const { data, error } = await auth.signUp.email({ email, password, name });
  if (error) throw error;
  return data;
}

export async function resendVerificationEmail(email) {
  const auth = await getAuthClient();
  const { data, error } = await auth.emailOtp.sendVerificationOtp({email,type:'email-verification'});
  if (error) throw error;
  return data;
}

export async function verifyEmail(email, otp) {
  const auth = await getAuthClient();
  const { data, error } = await auth.emailOtp.verifyEmail({ email, otp });
  if (error) throw error;
  return data;
}

export async function signIn(email, password) {
  const auth = await getAuthClient();
  const { data, error } = await auth.signIn.email({ email, password });
  if (error) throw error;
  return data;
}

export async function signInWithGoogle() {
  const auth = await getAuthClient();
  const { data, error } = await auth.signIn.social({
    provider: 'google',
    callbackURL: window.location.origin + window.location.pathname
  });
  if (error) throw error;
  return data;
}

export async function getCurrentUser() {
  const auth = await getAuthClient();
  const { data, error } = await auth.getSession();
  if (error) throw error;
  return data?.user || data?.session?.user || null;
}

export async function signOut() {
  const auth = await getAuthClient();
  const { error } = await auth.signOut();
  if (error) throw error;
}
