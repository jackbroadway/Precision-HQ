// Database types for Supabase.
//
// Once the tables exist, regenerate this file from the real schema with:
//   npx supabase gen types typescript --project-id <your-project-ref> > src/types/database.ts
// Until then it is an empty schema so the client still type checks.

export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

export type Database = {
  public: {
    Tables: Record<string, never>;
    Views: Record<string, never>;
    Functions: Record<string, never>;
    Enums: Record<string, never>;
    CompositeTypes: Record<string, never>;
  };
};
