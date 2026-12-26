import { createClient } from "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm";

const SUPABASE_URL = "https://kfkgpokxcaqiyuwwrwlw.supabase.co";
const SUPABASE_PUBLISHABLE_KEY = "sb_publishable_Y3Smqoumdbd_aOFToUE2jg_sZGjOzhr";

export const supabase = createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY);