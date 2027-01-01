import { supabase } from "./client";

export type Entitlement = {
  product: "indicator" | "vip" | "journal";
  granted_at: string;
};

export async function getMyEntitlements(): Promise<Entitlement[]> {
  const { data, error } = await supabase
    .from("entitlements")
    .select("product, granted_at");

  if (error) return [];
  return data as Entitlement[];
}
