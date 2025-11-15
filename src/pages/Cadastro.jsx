import React, { useState } from "react";
import { base44 } from "@/api/base44Client";
import { useNavigate } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { TrendingUp, AlertCircle, CheckCircle2 } from "lucide-react";
import { toast } from "sonner";

export default function Cadastro() {
  const navigate = useNavigate();
  const [nome, setNome] = useState('');
  const [email, setEmail] = useState('');
  const [senha, setSenha] = useState('');
  const [confirmarSenha, setConfirmarSenha] = useState('');
  const [setor, setSetor] = useState('');
  const [loading, setLoading] = useState(false);
  const [sucesso, setSucesso] = useState(false);
  const [erro, setErro] = useState('');

  const validarDominio = (email) => {
    return email.endsWith('@primesecuritizadora.com.br');
  };

  const handleCadastro = async (e) => {
    e.preventDefault();
    setErro('');

    // Validações
    if (!validarDominio(email)) {
      setErro('Apenas e-mails corporativos @primesecuritizadora.com.br são permitidos');
      return;
    }

    if (senha.length < 8) {
      setErro('A senha deve ter no mínimo 8 caracteres');
      return;
    }

    if (senha !== confirmarSenha) {
      setErro('As senhas não coincidem');
      return;
    }

    if (!setor) {
      setErro('Selecione seu setor');
      return;
    }

    setLoading(true);
    try {
      await base44.auth.register({
        email,
        password: senha,
        full_name: nome,
        setor,
        status_aprovacao: 'Pendente de Aprovação',
        is_admin: false
      });

      setSucesso(true);
      toast.success('Cadastro realizado! Aguarde aprovação do administrador.');
    } catch (error) {
      setErro(error.message || 'Erro ao criar conta. Tente novamente.');
    } finally {
      setLoading(false);
    }
  };

  const handleJaTemConta = () => {
    base44.auth.redirectToLogin();
  };

  if (sucesso) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 flex items-center justify-center p-4">
        <Card className="w-full max-w-md border-slate-700 bg-slate-800/50 backdrop-blur">
          <CardContent className="pt-6 text-center space-y-4">
            <div className="flex justify-center">
              <div className="w-16 h-16 bg-green-500/20 rounded-full flex items-center justify-center">
                <CheckCircle2 className="w-8 h-8 text-green-400" />
              </div>
            </div>
            <h2 className="text-2xl font-bold text-white">Cadastro Realizado!</h2>
            <p className="text-slate-400">
              Sua conta foi criada e está <strong>pendente de aprovação</strong> pelo administrador.
              Você receberá um e-mail quando sua conta for aprovada.
            </p>
            <Button
              onClick={handleJaTemConta}
              className="w-full bg-blue-600 hover:bg-blue-700"
            >
              Fazer Login
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 flex items-center justify-center p-4">
      <div className="w-full max-w-md space-y-6">
        <div className="text-center space-y-2">
          <div className="flex justify-center">
            <div className="w-16 h-16 bg-gradient-to-br from-blue-500 to-blue-600 rounded-2xl flex items-center justify-center shadow-xl">
              <TrendingUp className="w-8 h-8 text-white" />
            </div>
          </div>
          <h1 className="text-3xl font-bold text-white tracking-tight">Synapse Credit</h1>
          <p className="text-slate-400">Sistema de Inteligência de Carteira</p>
        </div>

        <Card className="border-slate-700 bg-slate-800/50 backdrop-blur">
          <CardHeader>
            <CardTitle className="text-white">Bem-vindo à Prime Securitizadora</CardTitle>
            <CardDescription className="text-slate-400">
              Crie sua conta corporativa para acessar a plataforma
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleCadastro} className="space-y-4">
              <div>
                <Label className="text-slate-300">Nome Completo</Label>
                <Input
                  type="text"
                  value={nome}
                  onChange={(e) => setNome(e.target.value)}
                  placeholder="João da Silva"
                  required
                  className="bg-slate-900 border-slate-600 text-white"
                />
              </div>

              <div>
                <Label className="text-slate-300">E-mail Corporativo</Label>
                <Input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="seu.nome@primesecuritizadora.com.br"
                  required
                  className="bg-slate-900 border-slate-600 text-white"
                />
                <p className="text-xs text-slate-500 mt-1">
                  Apenas e-mails @primesecuritizadora.com.br
                </p>
              </div>

              <div>
                <Label className="text-slate-300">Setor / Perfil</Label>
                <Select value={setor} onValueChange={setSetor}>
                  <SelectTrigger className="bg-slate-900 border-slate-600 text-white">
                    <SelectValue placeholder="Selecione seu setor" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="CS">CS (Customer Success)</SelectItem>
                    <SelectItem value="Cobrança">Cobrança</SelectItem>
                    <SelectItem value="Operacional">Operacional</SelectItem>
                    <SelectItem value="Crédito">Crédito</SelectItem>
                    <SelectItem value="Gestão">Gestão / Diretoria</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div>
                <Label className="text-slate-300">Senha</Label>
                <Input
                  type="password"
                  value={senha}
                  onChange={(e) => setSenha(e.target.value)}
                  placeholder="Mínimo 8 caracteres"
                  required
                  className="bg-slate-900 border-slate-600 text-white"
                />
              </div>

              <div>
                <Label className="text-slate-300">Confirmar Senha</Label>
                <Input
                  type="password"
                  value={confirmarSenha}
                  onChange={(e) => setConfirmarSenha(e.target.value)}
                  placeholder="Digite a senha novamente"
                  required
                  className="bg-slate-900 border-slate-600 text-white"
                />
              </div>

              {erro && (
                <div className="flex items-center gap-2 p-3 bg-red-500/10 border border-red-500/20 rounded-lg">
                  <AlertCircle className="w-4 h-4 text-red-400" />
                  <p className="text-sm text-red-400">{erro}</p>
                </div>
              )}

              <Button
                type="submit"
                disabled={loading}
                className="w-full bg-blue-600 hover:bg-blue-700"
              >
                {loading ? 'Criando conta...' : 'Criar Conta'}
              </Button>
            </form>

            <div className="mt-6 text-center">
              <p className="text-sm text-slate-400 mb-2">Já tem uma conta?</p>
              <Button
                variant="ghost"
                onClick={handleJaTemConta}
                className="text-blue-400 hover:text-blue-300"
              >
                Fazer Login
              </Button>
            </div>
          </CardContent>
        </Card>

        <p className="text-center text-xs text-slate-500">
          © 2025 Prime Securitizadora. Sistema de uso corporativo restrito.
        </p>
      </div>
    </div>
  );
}