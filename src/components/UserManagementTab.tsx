import React, { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { 
  Table, 
  TableBody, 
  TableCell, 
  TableHead, 
  TableHeader, 
  TableRow 
} from "@/components/ui/table";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { 
  Edit, 
  UserPlus, 
  Search, 
  Shield, 
  ShieldAlert, 
  UserCheck, 
  UserX,
  Loader2
} from "lucide-react";
import { Input } from "@/components/ui/input";
import { toast } from "sonner";
import type { Profile, ProfilePermissions } from "@/lib/auth-types";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

const DEFAULT_PERMISSIONS: ProfilePermissions = {
  planilha_principal: 'view',
  config_planilha: 'view',
  config_usuarios: 'view',
  config_preferencias: 'view',
};

const PERMISSION_LABELS: Record<string, string> = {
  planilha_principal: "Planilha Principal",
  config_planilha: "Configuração: Planilha",
  config_usuarios: "Configuração: Usuários",
  config_preferencias: "Configuração: Preferências",
};

export const UserManagementTab = () => {
  const [profiles, setProfiles] = useState<Profile[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [editingUser, setEditingUser] = useState<Profile | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  
  // Edit form state
  const [editName, setEditName] = useState("");
  const [editIsAdmin, setEditIsAdmin] = useState(false);
  const [editIsAuthorized, setEditIsAuthorized] = useState(false);
  const [editIsComprador, setEditIsComprador] = useState(false);
  const [editPermissions, setEditPermissions] = useState<ProfilePermissions>(DEFAULT_PERMISSIONS);
  const [saveLoading, setSaveLoading] = useState(false);

  const fetchProfiles = async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from("profiles")
      .select("*")
      .order("created_at", { ascending: false });

    if (error) {
      toast.error("Erro ao carregar usuários");
      console.error(error);
    } else {
      setProfiles(data as unknown as Profile[]);
    }
    setLoading(false);
  };

  useEffect(() => {
    fetchProfiles();
  }, []);

  const handleEdit = (user: Profile) => {
    setEditingUser(user);
    setEditName(user.full_name || "");
    setEditIsAdmin(user.is_admin || false);
    setEditIsAuthorized(user.is_authorized || false);
    setEditIsComprador(user.permissions?.is_comprador || false);
    setEditPermissions(user.permissions || DEFAULT_PERMISSIONS);
    setIsModalOpen(true);
  };

  const handleSave = async () => {
    if (!editingUser) return;
    setSaveLoading(true);
    try {
      const updateData: any = {
        full_name: editName,
        is_admin: editIsAdmin,
        is_authorized: editIsAuthorized,
        permissions: {
          ...editPermissions,
          is_comprador: editIsComprador
        }
      };
      
      console.log("Tentando atualizar usuário:", editingUser.id, updateData);

      const { error } = await supabase
        .from("profiles")
        .update(updateData)
        .eq("id", editingUser.id);

      if (error) {
        console.error("Erro detalhado do Supabase:", error);
        throw error;
      }
      
      toast.success("Usuário atualizado com sucesso!");
      setIsModalOpen(false);
      fetchProfiles();
    } catch (error: any) {
      console.error("Erro ao salvar:", error);
      toast.error("Erro ao salvar: " + (error.message || "Erro desconhecido"));
    } finally {
      setSaveLoading(false);
    }
  };

  const handleResetPassword = async () => {
    if (!editingUser) return;
    try {
      const { error } = await supabase.auth.resetPasswordForEmail(editingUser.email, {
        redirectTo: `${window.location.origin}/login`,
      });
      if (error) throw error;
      toast.success("E-mail de redefinição enviado para " + editingUser.email);
    } catch (error: any) {
      toast.error("Erro ao enviar e-mail: " + error.message);
    }
  };

  const filteredProfiles = profiles.filter(p => 
    (p.full_name || "").toLowerCase().includes(search.toLowerCase()) ||
    p.email.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center gap-4">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Buscar por nome ou e-mail..."
            className="pl-9"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
      </div>

      <Card className="overflow-hidden">
        <div className="overflow-x-auto">
          <Table>
            <TableHeader className="bg-muted/50">
              <TableRow>
                <TableHead>Nome</TableHead>
                <TableHead>E-mail</TableHead>
                <TableHead>Nível</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Ações</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading ? (
                <TableRow>
                  <TableCell colSpan={5} className="h-32 text-center">
                    <Loader2 className="h-6 w-6 animate-spin mx-auto text-primary" />
                    <p className="text-xs text-muted-foreground mt-2">Carregando usuários...</p>
                  </TableCell>
                </TableRow>
              ) : filteredProfiles.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={5} className="h-32 text-center text-muted-foreground italic">
                    Nenhum usuário encontrado.
                  </TableCell>
                </TableRow>
              ) : (
                filteredProfiles.map((user) => (
                  <TableRow key={user.id} className="group hover:bg-muted/20">
                    <TableCell className="font-medium">{user.full_name || "—"}</TableCell>
                    <TableCell className="text-sm text-muted-foreground">{user.email}</TableCell>
                    <TableCell>
                      {user.is_admin ? (
                        <Badge variant="default" className="bg-primary/10 text-primary border-primary/20 hover:bg-primary/20 gap-1">
                          <Shield className="h-3 w-3" /> Admin
                        </Badge>
                      ) : (
                        <Badge variant={user.permissions?.is_comprador ? "default" : "outline"} className={user.permissions?.is_comprador ? "bg-blue-500/10 text-blue-600 border-blue-500/20" : "gap-1 text-muted-foreground"}>
                          {user.permissions?.is_comprador ? "Comprador Ativo" : "Usuário"}
                        </Badge>
                      )}
                    </TableCell>
                    <TableCell>
                      {user.is_authorized ? (
                        <Badge variant="secondary" className="bg-green-500/10 text-green-600 border-green-500/20 gap-1">
                          <UserCheck className="h-3 w-3" /> Autorizado
                        </Badge>
                      ) : (
                        <Badge variant="destructive" className="bg-red-500/10 text-red-600 border-red-500/20 gap-1">
                          <UserX className="h-3 w-3" /> Bloqueado
                        </Badge>
                      )}
                    </TableCell>
                    <TableCell className="text-right">
                      <Button variant="ghost" size="sm" onClick={() => handleEdit(user)}>
                        <Edit className="h-4 w-4 mr-1" /> Editar
                      </Button>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>
      </Card>

      <Dialog open={isModalOpen} onOpenChange={setIsModalOpen}>
        <DialogContent className="sm:max-w-[425px] max-h-[95vh] overflow-y-auto">
          <DialogHeader className="pb-2">
            <DialogTitle>Editar Usuário</DialogTitle>
            <DialogDescription className="text-xs">
              Ajuste as informações e permissões de {editingUser?.email}
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-2">
            <div className="space-y-1">
              <Label htmlFor="name" className="text-xs">Nome Completo</Label>
              <Input 
                id="name" 
                value={editName} 
                onChange={(e) => setEditName(e.target.value)} 
                className="h-9"
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1">
                <Label className="text-xs">Nível de Acesso</Label>
                <Select 
                  value={editIsAdmin ? "admin" : "user"} 
                  onValueChange={(val) => setEditIsAdmin(val === "admin")}
                >
                  <SelectTrigger className="h-9">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="user">Usuário</SelectItem>
                    <SelectItem value="admin">Administrador</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1">
                <Label className="text-xs">Status da Conta</Label>
                <Select 
                  value={editIsAuthorized ? "authorized" : "blocked"} 
                  onValueChange={(val) => setEditIsAuthorized(val === "authorized")}
                >
                  <SelectTrigger className="h-9">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="authorized">Autorizado</SelectItem>
                    <SelectItem value="blocked">Bloqueado</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="flex items-center justify-between p-2 border rounded-lg bg-muted/30">
              <div className="space-y-0">
                <Label className="text-xs">Comprador Ativo</Label>
                <p className="text-[10px] text-muted-foreground">Exibir nos gráficos de compras</p>
              </div>
              <Select 
                value={editIsComprador ? "yes" : "no"} 
                onValueChange={(val) => setEditIsComprador(val === "yes")}
              >
                <SelectTrigger className="w-20 h-8 text-xs">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="yes">Sim</SelectItem>
                  <SelectItem value="no">Não</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2 pt-2 border-t">
              <h4 className="text-xs font-semibold flex items-center gap-2">
                <ShieldAlert className="h-3 w-3" /> Permissões de Acesso
              </h4>
              <div className="space-y-1.5">
                {(Object.keys(DEFAULT_PERMISSIONS) as Array<keyof ProfilePermissions>).map((section) => (
                  <div key={section} className="flex items-center justify-between">
                    <Label className="text-[11px]">{PERMISSION_LABELS[section]}</Label>
                    <Select 
                      value={(editPermissions[section] as string) || 'view'} 
                      onValueChange={(val) => setEditPermissions(prev => ({ 
                        ...prev, 
                        [section]: val as 'view' | 'edit' | 'none'
                      }))}
                    >
                      <SelectTrigger className="w-[120px] h-7 text-[11px]">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="view">Ver</SelectItem>
                        <SelectItem value="edit">Editar</SelectItem>
                        <SelectItem value="none">Nenhum</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                ))}
              </div>
            </div>

            <div className="pt-2 border-t">
              <Button 
                variant="outline" 
                size="sm" 
                className="w-full text-xs gap-2" 
                onClick={handleResetPassword}
              >
                <Shield className="h-3 w-3" /> Enviar E-mail para Trocar Senha
              </Button>
              <p className="text-[10px] text-muted-foreground text-center mt-1">
                O usuário receberá um link para definir uma nova senha.
              </p>
            </div>
          </div>

          <DialogFooter className="pt-2">
            <Button variant="outline" size="sm" onClick={() => setIsModalOpen(false)}>Cancelar</Button>
            <Button size="sm" onClick={handleSave} disabled={saveLoading}>
              {saveLoading && <Loader2 className="h-4 w-4 animate-spin mr-2" />}
              Salvar
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};
