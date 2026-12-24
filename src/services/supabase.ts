import "react-native-url-polyfill/auto";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { createClient } from "@supabase/supabase-js";
const url = process.env.EXPO_PUBLIC_SUPABASE_URL;
const key = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY;
export const appSchema = process.env.EXPO_PUBLIC_SUPABASE_SCHEMA || "public";
export const supabase =
  url && key
    ? createClient(url, key, {
        db: { schema: appSchema },
        auth: {
          storage: AsyncStorage,
          autoRefreshToken: true,
          persistSession: true,
          detectSessionInUrl: false,
          flowType: "pkce",
        },
      })
    : null;
export async function requireProfile(userId: string) {
  if (!supabase)
    throw new Error("Configure o Supabase para acessar sua conta.");
  const { data, error } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", userId)
    .single();
  if (error) throw error;
  return data as {
    id: string;
    name: string;
    role: "parent" | "teacher" | "child";
    institution_id: string | null;
  };
}
