export interface ProfilePermissions {
  planilha_principal: 'view' | 'edit' | 'none';
  config_planilha: 'view' | 'edit' | 'none';
  config_usuarios: 'view' | 'edit' | 'none';
  config_preferencias: 'view' | 'edit' | 'none';
  is_comprador?: boolean;
}

export interface Profile {
  id: string;
  email: string;
  is_admin: boolean;
  is_authorized: boolean;
  is_comprador?: boolean;
  full_name?: string;
  data_nascimento?: string;
  permissions?: ProfilePermissions;
}

export const ADMIN_EMAIL = "regis@comercial2001.com.br";
