import { getNeonClient } from './auth.js';

async function getDataClient() {
  return getNeonClient();
}

export async function fetchProfile() {
  const client = await getDataClient();
  const { data, error } = await client
    .from('gamebox_profiles')
    .select('nickname,avatar_data,username,gamebox_id,nickname_changed_at')
    .limit(1);
  if (error) throw error;
  return data?.[0] || null;
}

export async function isUsernameAvailable(username) {
  const client = await getDataClient();
  const { data, error } = await client.from('gamebox_profiles').select('user_id').eq('username', username.toLowerCase()).limit(1);
  if (error) throw error;
  return !data?.length;
}

export async function persistProfile(userId, profile) {
  const client = await getDataClient();
  const payload = {
    user_id: userId,
    nickname: profile.nickname,
    avatar_data: profile.avatar || null,
    updated_at: new Date().toISOString(),
    ...(profile.username ? { username: profile.username } : {})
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
  const { data, error } = await query.select('nickname,avatar_data,username,gamebox_id,nickname_changed_at').limit(1);
  if (error) throw error;
  if (!data?.[0]) throw new Error('Сервер не вернул сохранённый профиль.');
  return data[0];
}
