import { getNeonClient } from './auth.js';

const columns = 'id,requester_id,addressee_id,status,created_at';

export async function searchPlayers(query, currentUserId) {
  const client = await getNeonClient();
  const { data, error } = await client
    .from('gamebox_profiles')
    .select('user_id,nickname,avatar_data')
    .ilike('nickname', `%${query}%`)
    .neq('user_id', currentUserId)
    .limit(12);
  if (error) throw error;
  return data || [];
}

export async function getFriendRequests(userId) {
  const client = await getNeonClient();
  const [incoming, outgoing] = await Promise.all([
    client.from('gamebox_friend_requests').select(columns).eq('addressee_id', userId).eq('status', 'pending').order('created_at', {ascending:false}),
    client.from('gamebox_friend_requests').select(columns).eq('requester_id', userId).eq('status', 'pending').order('created_at', {ascending:false})
  ]);
  if (incoming.error) throw incoming.error;
  if (outgoing.error) throw outgoing.error;
  return {incoming:incoming.data || [], outgoing:outgoing.data || []};
}

export async function getFriends(userId) {
  const client = await getNeonClient();
  const [sent, received] = await Promise.all([
    client.from('gamebox_friend_requests').select(columns).eq('requester_id', userId).eq('status', 'accepted'),
    client.from('gamebox_friend_requests').select(columns).eq('addressee_id', userId).eq('status', 'accepted')
  ]);
  if (sent.error) throw sent.error;
  if (received.error) throw received.error;
  const relations = [...(sent.data || []), ...(received.data || [])];
  const friendIds = [...new Set(relations.map(row => row.requester_id === userId ? row.addressee_id : row.requester_id))];
  if (!friendIds.length) return [];
  const { data, error } = await client.from('gamebox_profiles').select('user_id,nickname,avatar_data').in('user_id', friendIds);
  if (error) throw error;
  return friendIds.map(id => {
    const profile = (data || []).find(item => item.user_id === id);
    const relation = relations.find(row => row.requester_id === id || row.addressee_id === id);
    return profile ? {...profile, relationId:relation?.id} : null;
  }).filter(Boolean);
}

export async function sendFriendRequest(userId, targetUserId) {
  const client = await getNeonClient();
  const { data, error } = await client.from('gamebox_friend_requests')
    .insert({requester_id:userId,addressee_id:targetUserId,status:'pending'})
    .select(columns).limit(1);
  if (error) throw error;
  return data?.[0];
}

export async function answerFriendRequest(userId, requestId, status) {
  if (!['accepted','declined'].includes(status)) throw new Error('Недопустимый статус заявки.');
  const client = await getNeonClient();
  const { data, error } = await client.from('gamebox_friend_requests')
    .update({status,updated_at:new Date().toISOString()})
    .eq('id',requestId).eq('addressee_id',userId).eq('status','pending')
    .select(columns).limit(1);
  if (error) throw error;
  if (!data?.length) throw new Error('Заявка уже обработана или недоступна.');
  if (status === 'declined') {
    const removed = await client.from('gamebox_friend_requests').delete().eq('id',requestId);
    if (removed.error) throw removed.error;
  } else {
    const accepted = data[0];
    const reverse = await client.from('gamebox_friend_requests').delete()
      .eq('requester_id',accepted.addressee_id)
      .eq('addressee_id',accepted.requester_id)
      .eq('status','pending');
    if (reverse.error) throw reverse.error;
  }
  return data[0];
}

export async function removeFriend(userId, relationId) {
  const client = await getNeonClient();
  const { error } = await client.from('gamebox_friend_requests')
    .delete().eq('id',relationId);
  if (error) throw error;
}

export async function getProfiles(userIds) {
  const ids = [...new Set(userIds)].filter(Boolean);
  if (!ids.length) return [];
  const client = await getNeonClient();
  const { data, error } = await client.from('gamebox_profiles')
    .select('user_id,nickname,avatar_data')
    .in('user_id', ids);
  if (error) throw error;
  return data || [];
}
