import { getNeonClient } from './auth.js';
async function rpc(name,args={}){const client=await getNeonClient();const {data,error}=await client.rpc(name,args);if(error)throw error;return data;}
export async function checkAdmin(){return Boolean(await rpc('gamebox_is_admin'));}
export async function listAdminUsers(query=''){return rpc('gamebox_admin_list_users',{search_query:query||null});}
export async function adminUpdateUsername(userId,username){return rpc('gamebox_admin_update_username',{target_user_id:userId,new_username:username});}
export async function adminResetUsername(userId){return rpc('gamebox_admin_reset_username',{target_user_id:userId});}
export async function adminUpdateNickname(userId,nickname){return rpc('gamebox_admin_update_nickname',{target_user_id:userId,new_nickname:nickname});}
export async function adminSetBan(userId,shouldBan,reason=null){return rpc('gamebox_admin_set_ban',{target_user_id:userId,should_ban:shouldBan,reason});}
