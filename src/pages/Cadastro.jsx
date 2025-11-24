import React, { useState } from "react";
import { base44 } from "@/api/base44Client";
import { useNavigate } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Zap, Shield, TrendingUp, Users, AlertCircle, CheckCircle2, ArrowRight, Sparkles } from "lucide-react";
import { toast } from "sonner";

const SynapseIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" className="w-10 h-10">
    <defs>
      <linearGradient id="synapseGrad" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="#0EA5E9" />
        <stop offset="100%" stopColor="#1E40AF" />
      </linearGradient>
    </defs>
    <circle cx="8" cy="6" r="2.5" fill="url(#synapseGrad)" />
    <circle cx="16" cy="10" r="2.5" fill="url(#synapseGrad)" />
    <circle cx="8" cy="18" r="2.5" fill="url(#synapseGrad)" />
    <path d="M10 7 L14 9.5" stroke="url(#synapseGrad)" strokeWidth="2.5" strokeLinecap="round" />
    <path d="M14 11.5 L10 16.5" stroke="url(#synapseGrad)" strokeWidth="2.5" strokeLinecap="round" />
  </svg>
);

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

  const handleCadastro = async (e) => {
    e.preventDefault();
    setErro('');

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
        is_admin: false
      });

      toast.success('Cadastro realizado! Redirecionando...');

      setTimeout(() => {
        window.location.href = createPageUrl('Dashboard');
      }, 1500);
    } catch (error) {
      console.error('Erro no cadastro:', error);
      if (error.message?.includes('already exists')) {
        setErro('Este e-mail já está cadastrado. Use "Fazer Login" abaixo.');
      } else {
        setErro(error.message || 'Erro ao criar conta. Tente novamente.');
      }
      setLoading(false);
    }
  };

  const handleJaTemConta = () => {
    base44.auth.redirectToLogin();
  };

  if (sucesso) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-900 via-blue-950 to-slate-900 flex items-center justify-center p-4 relative overflow-hidden">
        <div className="absolute inset-0 bg-grid-white/[0.02] bg-[size:60px_60px]" />
        <div className="absolute top-20 -left-40 w-96 h-96 bg-cyan-500/20 rounded-full blur-3xl" />
        <div className="absolute bottom-20 -right-40 w-96 h-96 bg-blue-500/20 rounded-full blur-3xl" />
        
        <Card className="w-full max-w-lg border-0 bg-white/95 backdrop-blur-xl shadow-2xl relative z-10">
          <CardContent className="pt-12 pb-10 px-8 text-center space-y-6">
            <div className="flex justify-center">
              <div className="w-20 h-20 bg-gradient-to-br from-emerald-500 to-emerald-600 rounded-full flex items-center justify-center shadow-xl shadow-emerald-500/30 animate-pulse">
                <CheckCircle2 className="w-10 h-10 text-white" />
              </div>
            </div>
            <div>
              <h2 className="text-3xl font-bold text-slate-900 mb-2">Bem-vindo ao Synapse!</h2>
              <p className="text-slate-600 text-lg">
                Sua conta foi criada com sucesso
              </p>
            </div>
            <div className="bg-gradient-to-br from-cyan-50 to-blue-50 rounded-2xl p-6 border border-cyan-200">
              <p className="text-slate-700 leading-relaxed">
                Faça login com o e-mail cadastrado para acessar a plataforma.
              </p>
            </div>
            <Button
              onClick={handleJaTemConta}
              className="w-full bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-600 hover:to-blue-700 text-white py-6 text-lg font-semibold shadow-xl group"
            >
              Ir para Login
              <ArrowRight className="ml-2 w-5 h-5 group-hover:translate-x-1 transition-transform" />
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-blue-950 to-slate-900 flex relative overflow-hidden">
      <div className="absolute inset-0 bg-grid-white/[0.02] bg-[size:60px_60px]" />
      <div className="absolute top-20 -left-40 w-96 h-96 bg-cyan-500/20 rounded-full blur-3xl animate-pulse" />
      <div className="absolute bottom-20 -right-40 w-96 h-96 bg-blue-500/20 rounded-full blur-3xl animate-pulse" />
      
      {/* Left Side - Benefits */}
      <div className="hidden lg:flex lg:w-1/2 relative z-10 flex-col justify-center p-12">
        <div className="max-w-xl">
          <div className="flex items-center gap-3 mb-8">
            <div className="w-16 h-16 bg-gradient-to-br from-cyan-500 to-blue-700 rounded-2xl flex items-center justify-center shadow-2xl shadow-cyan-500/30">
              <SynapseIcon />
            </div>
            <div>
              <h1 className="text-4xl font-bold text-white">Synapse Credit</h1>
              <p className="text-cyan-300">Inteligência em crédito</p>
            </div>
          </div>

          <h2 className="text-3xl font-bold text-white mb-6 leading-tight">
            A plataforma que revoluciona a gestão de crédito
          </h2>

          <div className="space-y-6">
            <div className="flex items-start gap-4 group">
              <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-cyan-500/20 to-cyan-600/20 flex items-center justify-center flex-shrink-0 group-hover:scale-110 transition-transform border border-cyan-500/30">
                <Shield className="w-6 h-6 text-cyan-400" />
              </div>
              <div>
                <h3 className="text-white font-semibold text-lg mb-1">Monitoramento Inteligente</h3>
                <p className="text-slate-400">Health score automático e alertas em tempo real para toda sua carteira</p>
              </div>
            </div>

            <div className="flex items-start gap-4 group">
              <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-purple-500/20 to-purple-600/20 flex items-center justify-center flex-shrink-0 group-hover:scale-110 transition-transform border border-purple-500/30">
                <TrendingUp className="w-6 h-6 text-purple-400" />
              </div>
              <div>
                <h3 className="text-white font-semibold text-lg mb-1">Análise Preditiva</h3>
                <p className="text-slate-400">IA identifica riscos e oportunidades antes que se tornem problemas</p>
              </div>
            </div>

            <div className="flex items-start gap-4 group">
              <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-orange-500/20 to-orange-600/20 flex items-center justify-center flex-shrink-0 group-hover:scale-110 transition-transform border border-orange-500/30">
                <Zap className="w-6 h-6 text-orange-400" />
              </div>
              <div>
                <h3 className="text-white font-semibold text-lg mb-1">Automação Total</h3>
                <p className="text-slate-400">Bloqueios automáticos, geração de oportunidades e análise de risco</p>
              </div>
            </div>

            <div className="flex items-start gap-4 group">
              <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-emerald-500/20 to-emerald-600/20 flex items-center justify-center flex-shrink-0 group-hover:scale-110 transition-transform border border-emerald-500/30">
                <Users className="w-6 h-6 text-emerald-400" />
              </div>
              <div>
                <h3 className="text-white font-semibold text-lg mb-1">Gestão Completa</h3>
                <p className="text-slate-400">Controle de cedentes, sacados, títulos e relacionamento centralizado</p>
              </div>
            </div>
          </div>

          <div className="mt-10 p-6 bg-gradient-to-br from-cyan-500/10 to-blue-500/10 rounded-2xl border border-cyan-500/30">
            <div className="flex items-center gap-2 mb-2">
              <Sparkles className="w-5 h-5 text-cyan-400" />
              <span className="text-sm font-semibold text-cyan-300">RESULTADOS COMPROVADOS</span>
            </div>
            <p className="text-white text-lg font-medium">
              Redução de <span className="text-cyan-400 font-bold">65%</span> na inadimplência e aumento de <span className="text-cyan-400 font-bold">70%</span> na eficiência operacional
            </p>
          </div>
        </div>
      </div>

      {/* Right Side - Form */}
      <div className="w-full lg:w-1/2 flex items-center justify-center p-6 relative z-10">
        <div className="w-full max-w-md">
          <div className="lg:hidden text-center mb-8">
            <div className="flex justify-center mb-4">
              <div className="w-16 h-16 bg-gradient-to-br from-cyan-500 to-blue-700 rounded-2xl flex items-center justify-center shadow-2xl shadow-cyan-500/30">
                <SynapseIcon />
              </div>
            </div>
            <h1 className="text-3xl font-bold text-white mb-1">Synapse Credit</h1>
            <p className="text-slate-400">Crie sua conta e comece agora</p>
          </div>

          <Card className="border-0 bg-white/95 backdrop-blur-xl shadow-2xl">
            <CardContent className="pt-8 pb-8 px-8">
              <div className="mb-6">
                <h2 className="text-2xl font-bold text-slate-900 mb-2">Criar Conta</h2>
                <p className="text-slate-600">Preencha seus dados para começar</p>
              </div>

              <form onSubmit={handleCadastro} className="space-y-4">
                <div>
                  <Label className="text-slate-700 font-medium">Nome Completo</Label>
                  <Input
                    type="text"
                    value={nome}
                    onChange={(e) => setNome(e.target.value)}
                    placeholder="João da Silva"
                    required
                    className="bg-white border-slate-300 text-slate-900 h-12 focus:border-cyan-500 focus:ring-cyan-500"
                  />
                </div>

                <div>
                  <Label className="text-slate-700 font-medium">E-mail</Label>
                  <Input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="seu@email.com"
                    required
                    className="bg-white border-slate-300 text-slate-900 h-12 focus:border-cyan-500 focus:ring-cyan-500"
                  />
                  <p className="text-xs text-slate-500 mt-1.5">
                    Aceito qualquer domínio de e-mail
                  </p>
                </div>

                <div>
                  <Label className="text-slate-700 font-medium">Setor / Perfil</Label>
                  <Select value={setor} onValueChange={setSetor}>
                    <SelectTrigger className="bg-white border-slate-300 text-slate-900 h-12 focus:border-cyan-500 focus:ring-cyan-500">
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
                  <Label className="text-slate-700 font-medium">Senha</Label>
                  <Input
                    type="password"
                    value={senha}
                    onChange={(e) => setSenha(e.target.value)}
                    placeholder="Mínimo 8 caracteres"
                    required
                    className="bg-white border-slate-300 text-slate-900 h-12 focus:border-cyan-500 focus:ring-cyan-500"
                  />
                </div>

                <div>
                  <Label className="text-slate-700 font-medium">Confirmar Senha</Label>
                  <Input
                    type="password"
                    value={confirmarSenha}
                    onChange={(e) => setConfirmarSenha(e.target.value)}
                    placeholder="Digite a senha novamente"
                    required
                    className="bg-white border-slate-300 text-slate-900 h-12 focus:border-cyan-500 focus:ring-cyan-500"
                  />
                </div>

                {erro && (
                  <div className="flex items-center gap-2 p-3 bg-red-50 border border-red-200 rounded-lg">
                    <AlertCircle className="w-4 h-4 text-red-600" />
                    <p className="text-sm text-red-600">{erro}</p>
                  </div>
                )}

                <Button
                  type="submit"
                  disabled={loading}
                  className="w-full bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-600 hover:to-blue-700 text-white py-6 text-lg font-semibold shadow-lg group"
                >
                  {loading ? 'Criando conta...' : 'Criar Conta Gratuita'}
                  {!loading && <ArrowRight className="ml-2 w-5 h-5 group-hover:translate-x-1 transition-transform" />}
                </Button>
              </form>

              <div className="mt-6 text-center">
                <p className="text-sm text-slate-600 mb-2">Já tem uma conta?</p>
                <Button
                  variant="ghost"
                  onClick={handleJaTemConta}
                  className="text-cyan-600 hover:text-cyan-700 hover:bg-cyan-50 font-medium"
                >
                  Fazer Login
                </Button>
              </div>
            </CardContent>
          </Card>

          <p className="text-center text-xs text-slate-400 mt-6">
            © 2025 Synapse Credit. Gestão inteligente de crédito.
          </p>
        </div>
      </div>
    </div>
  );
}