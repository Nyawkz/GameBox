import { NEON_AUTH_URL } from './config.js';

let authClientPromise;

function getAuthClient() {
  if (!authClientPromise) {
    authClientPromise = import('https://esm.sh/@neon/neon-js@0.10.3/auth?bundle')
      .then(({ createAuthClient }) => createAuthClient(NEON_AUTH_URL));
  }
  return authClientPromise;
}

export const isConfigured = () => Boolean(NEON_AUTH_URL);

export async function signUp(email, password) {
  const auth = await getAuthClient();
  const { data } = await auth.signUp.email({
    email,
    password,
    name: email.split('@')[0] || 'GameBox Player'
  });
  return data;
}

export async function verifyEmail(email, otp) {
  const auth = await getAuthClient();
  const { data } = await auth.emailOtp.verifyEmail({ email, otp });
  return data;
}

export async function signIn(email, password) {
  const auth = await getAuthClient();
  const { data } = await auth.signIn.email({ email, password });
  return data;
}

export async function getCurrentUser() {
  const auth = await getAuthClient();
  const { data } = await auth.getSession();
  return data?.user || data?.session?.user || null;
}

export async function signOut() {
  const auth = await getAuthClient();
  await auth.signOut();
}
