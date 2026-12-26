import { createClient } from '@supabase/supabase-js';

/**
 * Cliente Supabase para conexão com o banco de dados PostgreSQL Cloud.
 * As variáveis de ambiente devem ser configuradas no painel da Hostinger ou Vercel.
 */

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || '';
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || '';

if (!supabaseUrl || !supabaseAnonKey) {
  console.warn(
    'Supabase: URL ou Chave Anon não configuradas. Verifique o seu arquivo .env'
  );
}

export const supabase = createClient(supabaseUrl, supabaseAnonKey);
