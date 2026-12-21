import { NEON_AUTH_URL, NEON_DATA_API_URL } from './config.js';

let clientPromise;
async function getDataClient() {
  if (!clientPromise) {
    clientPromise = import('https://esm.sh/@neon/neon-js@0.10.3?bundle').then(({ createClient }) =>
      createClient({ auth: { url: NEON_AUTH_URL }, dataApi: { url: NEON_DATA_API_URL } })
    );
  }
  return clientPromise;
}

export async function fetchProfile() {
  const client = await getDataClient();
  const { data, error } = await client
    .from('gamebox_profiles')
    .select('nickname,avatar_data')
    .limit(1);
  if (error) throw error;
  return data?.[0] || null;
}

export async function persistProfile(userId, profile) {
  const client = await getDataClient();
  const payload = {
    user_id: userId,
    nickname: profile.nickname,
    avatar_data: profile.avatar || null,
    updated_at: new Date().toISOString()
  };
  const existing = await client
    .from('gamebox_profiles')
    .select('user_id')
    .eq('user_id', userId)
    .limit(1);
  if (existing.error) throw existing.error;
  const query = existing.data?.length
    ? client.from('gamebox_profiles').update(payload).eq('user_id', userId)
    : client.from('gamebox_profiles').insert(payload);
  const { data, error } = await query.select('nickname,avatar_data').limit(1);
  if (error) throw error;
  if (!data?.[0]) throw new Error('Сервер не вернул сохранённый профиль.');
  return data[0];
}
