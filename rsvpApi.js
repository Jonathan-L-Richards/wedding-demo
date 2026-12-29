import { supabase } from './supabaseClient.js';

export async function lookupHousehold(inviteCode) {
  const { data, error } = await supabase.rpc('lookup_household', {
    p_invite_code: inviteCode,
  });

  if (error) {
    throw error;
  }

  // Returns null if no household matched, or the JSON object if found
  return data;
}