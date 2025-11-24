import React, { useState } from "react";
import { base44 } from "@/api/base44Client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Users, Search, CheckCircle, XCircle, Shield } from "lucide-react";
import { toast } from "sonner";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";

const statusColors = {
  'Ativo': 'bg-green-100 text-green-800 border-green-200',
  'Inativo': 'bg-slate-100 text-slate-800 border-slate-200',
  'Pendente de Aprovação': 'bg-amber-100 text-amber-800 border-amber-200',
};

export default function AdministracaoUsuarios() {
  const queryClient = useQueryClient();
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('todos');

  const { data: currentUser } = useQuery({
    queryKey: ['currentUser'],
    queryFn: () => base44.auth.me(),
  });

  const { data: usuarios = [], isLoading } = useQuery({
    queryKey: ['usuarios'],
    queryFn: async () => {
      const users = await base44.entities.User.list('-created_date');
      return users;
    },
  });

  const atualizarUsuarioMutation = useMutation({
    mutationFn: ({ userId, data }) => base44.entities.User.update(userId, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['usuarios'] });
      toast.success('Usuário atualizado com sucesso!');
    },
    onError: () => {
      toast.error('Erro ao atualizar usuário');
    },
  });

  // Verificar se usuário atual é admin
  if (!currentUser?.is_admin) {
    return (
      <div className="p-6 md:p-8 bg-slate-50 min-h-screen">
        <div className="max-w-4xl mx-auto text-center py-12">
          <Shield className="w-16 h-16 text-slate-400 mx-auto mb-4" />
          <h1 className="text-2xl font-bold text-slate-900 mb-2">Acesso Restrito</h1>
          <p className="text-slate-600">
            Esta área é acessível apenas para administradores do sistema.
          </p>
        </div>
      </div>
    );
  }

  const aprovarUsuario = (userId) => {
    atualizarUsuarioMutation.mutate({
      userId,
      data: { status_aprovacao: 'Ativo' }
    });
  };

  const rejeitarUsuario = (userId) => {
    atualizarUsuarioMutation.mutate({
      userId,
      data: { status_aprovacao: 'Inativo' }
    });
  };

  const alternarAdmin = (userId, isAdmin) => {
    atualizarUsuarioMutation.mutate({
      userId,
      data: { is_admin: !isAdmin }
    });
  };

  const alterarSetor = (userId, novoSetor) => {
    atualizarUsuarioMutation.mutate({
      userId,
      data: { setor: novoSetor }
    });
  };

  const usuariosFiltrados = usuarios.filter(u => {
    const matchSearch = u.full_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                       u.email?.toLowerCase().includes(searchTerm.toLowerCase());
    const matchStatus = statusFilter === 'todos' || u.status_aprovacao === statusFilter;
    return matchSearch && matchStatus;
  });

  const pendentes = usuarios.filter(u => u.status_aprovacao === 'Pendente de Aprovação').length;

  return (
    <div className="p-6 md:p-8 bg-slate-50 min-h-screen">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-slate-900 tracking-tight">Administração de Usuários</h1>
            <p className="text-slate-600 mt-1">Gerencie acessos e perfis da plataforma</p>
          </div>
          {pendentes > 0 && (
            <Badge className="bg-amber-100 text-amber-800 border-amber-200 px-4 py-2 text-base">
              {pendentes} pendente{pendentes > 1 ? 's' : ''} de aprovação
            </Badge>
          )}
        </div>

        {/* Estatísticas */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <Card className="border-slate-200">
            <CardContent className="p-5">
              <p className="text-sm text-slate-600 font-medium">Total de Usuários</p>
              <p className="text-3xl font-bold text-slate-900 mt-1">{usuarios.length}</p>
            </CardContent>
          </Card>
          <Card className="border-slate-200 bg-green-50">
            <CardContent className="p-5">
              <p className="text-sm text-green-700 font-medium">Ativos</p>
              <p className="text-3xl font-bold text-green-900 mt-1">
                {usuarios.filter(u => u.status_aprovacao === 'Ativo').length}
              </p>
            </CardContent>
          </Card>
          <Card className="border-slate-200 bg-amber-50">
            <CardContent className="p-5">
              <p className="text-sm text-amber-700 font-medium">Pendentes</p>
              <p className="text-3xl font-bold text-amber-900 mt-1">{pendentes}</p>
            </CardContent>
          </Card>
          <Card className="border-slate-200 bg-blue-50">
            <CardContent className="p-5">
              <p className="text-sm text-blue-700 font-medium">Administradores</p>
              <p className="text-3xl font-bold text-blue-900 mt-1">
                {usuarios.filter(u => u.is_admin).length}
              </p>
            </CardContent>
          </Card>
        </div>

        {/* Filtros */}
        <Card className="border-slate-200">
          <CardContent className="p-5">
            <div className="grid md:grid-cols-2 gap-4">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                <Input
                  placeholder="Buscar por nome ou e-mail..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-10"
                />
              </div>
              <Select value={statusFilter} onValueChange={setStatusFilter}>
                <SelectTrigger>
                  <SelectValue placeholder="Status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="todos">Todos</SelectItem>
                  <SelectItem value="Ativo">Ativos</SelectItem>
                  <SelectItem value="Inativo">Inativos</SelectItem>
                  <SelectItem value="Pendente de Aprovação">Pendentes</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </CardContent>
        </Card>

        {/* Lista de Usuários */}
        <Card className="border-slate-200">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Users className="w-5 h-5" />
              Usuários ({usuariosFiltrados.length})
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {isLoading ? (
                <p className="text-center text-slate-400 py-8">Carregando usuários...</p>
              ) : usuariosFiltrados.length > 0 ? (
                usuariosFiltrados.map((usuario) => (
                  <div
                    key={usuario.id}
                    className="border border-slate-200 rounded-lg p-4 hover:border-slate-300 transition-colors"
                  >
                    <div className="flex items-start justify-between gap-4">
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-2">
                          <h3 className="font-bold text-slate-900 text-lg">{usuario.full_name}</h3>
                          {usuario.is_admin && (
                            <Badge variant="outline" className="border-blue-300 text-blue-700">
                              <Shield className="w-3 h-3 mr-1" />
                              Admin
                            </Badge>
                          )}
                        </div>
                        <p className="text-sm text-slate-600 mb-2">{usuario.email}</p>
                        <div className="flex items-center gap-2 flex-wrap">
                          <Badge className={statusColors[usuario.status_aprovacao]}>
                            {usuario.status_aprovacao}
                          </Badge>
                          {usuario.setor && (
                            <Badge variant="outline" className="border-slate-300">
                              {usuario.setor}
                            </Badge>
                          )}
                        </div>
                        {usuario.data_ultima_atividade && (
                          <p className="text-xs text-slate-500 mt-2">
                            Último acesso: {format(new Date(usuario.data_ultima_atividade), "dd/MM/yyyy 'às' HH:mm", { locale: ptBR })}
                          </p>
                        )}
                      </div>

                      <div className="flex flex-col gap-2">
                        {usuario.status_aprovacao === 'Pendente de Aprovação' && (
                          <>
                            <Button
                              size="sm"
                              onClick={() => aprovarUsuario(usuario.id)}
                              className="bg-green-600 hover:bg-green-700"
                            >
                              <CheckCircle className="w-4 h-4 mr-1" />
                              Aprovar
                            </Button>
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => rejeitarUsuario(usuario.id)}
                              className="border-red-300 text-red-700 hover:bg-red-50"
                            >
                              <XCircle className="w-4 h-4 mr-1" />
                              Rejeitar
                            </Button>
                          </>
                        )}

                        {usuario.status_aprovacao === 'Ativo' && usuario.id !== currentUser.id && (
                          <>
                            <Select
                              value={usuario.setor || ''}
                              onValueChange={(value) => alterarSetor(usuario.id, value)}
                            >
                              <SelectTrigger className="w-40">
                                <SelectValue placeholder="Alterar setor" />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="CS">CS</SelectItem>
                                <SelectItem value="Cobrança">Cobrança</SelectItem>
                                <SelectItem value="Operacional">Operacional</SelectItem>
                                <SelectItem value="Crédito">Crédito</SelectItem>
                                <SelectItem value="Gestão">Gestão</SelectItem>
                              </SelectContent>
                            </Select>
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => alternarAdmin(usuario.id, usuario.is_admin)}
                            >
                              <Shield className="w-4 h-4 mr-1" />
                              {usuario.is_admin ? 'Remover Admin' : 'Tornar Admin'}
                            </Button>
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => rejeitarUsuario(usuario.id)}
                              className="border-red-300 text-red-700 hover:bg-red-50"
                            >
                              Desativar
                            </Button>
                          </>
                        )}

                        {usuario.status_aprovacao === 'Inativo' && (
                          <Button
                            size="sm"
                            onClick={() => aprovarUsuario(usuario.id)}
                          >
                            Reativar
                          </Button>
                        )}
                      </div>
                    </div>
                  </div>
                ))
              ) : (
                <p className="text-center text-slate-400 py-8">
                  Nenhum usuário encontrado com os filtros aplicados
                </p>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Informações */}
        <Card className="border-green-200 bg-green-50">
          <CardContent className="p-5">
            <h3 className="font-semibold text-green-900 mb-2 flex items-center gap-2">
              <Shield className="w-5 h-5" />
              Política de Acesso
            </h3>
            <p className="text-sm text-green-800">
              Todos os domínios de e-mail são aceitos. Novos usuários podem se cadastrar livremente e acessar a plataforma após autenticação.
            </p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}