import React from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { 
  LayoutDashboard, 
  Building2, 
  Users, 
  Bell, 
  LogOut,
  TrendingUp,
  MessageSquare,
  Plus,
  BarChart3,
  UserPlus,
  UsersRound,
  FileText,
  FilePlus,
  BookOpen,
  Shield,
  FileBarChart,
  MapPin,
  Upload,
  Target
} from "lucide-react";
import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarHeader,
  SidebarFooter,
  SidebarProvider,
  SidebarTrigger,
} from "@/components/ui/sidebar";
import { Badge } from "@/components/ui/badge";
import { base44 } from "@/api/base44Client";

const setorColors = {
  'CS': 'bg-cyan-100 text-cyan-800',
  'Cobrança': 'bg-amber-100 text-amber-800',
  'Operacional': 'bg-purple-100 text-purple-800',
  'Crédito': 'bg-emerald-100 text-emerald-800',
  'Gestão': 'bg-slate-100 text-slate-800',
};

// Ícone SVG da Synapse (letra S estilizada)
const SynapseIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" className="w-6 h-6">
    <defs>
      <linearGradient id="synapseGradient" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="#0EA5E9" />
        <stop offset="100%" stopColor="#1E40AF" />
      </linearGradient>
    </defs>
    <circle cx="8" cy="6" r="2.5" fill="url(#synapseGradient)" />
    <circle cx="16" cy="10" r="2.5" fill="url(#synapseGradient)" />
    <circle cx="8" cy="18" r="2.5" fill="url(#synapseGradient)" />
    <path d="M10 7 L14 9.5" stroke="url(#synapseGradient)" strokeWidth="2.5" strokeLinecap="round" />
    <path d="M14 11.5 L10 16.5" stroke="url(#synapseGradient)" strokeWidth="2.5" strokeLinecap="round" />
  </svg>
);

const navigationItems = [
  {
    title: "Dashboard Principal",
    url: createPageUrl("DashboardRelatorios"),
    icon: LayoutDashboard,
    destaque: true,
    key: "DashboardRelatorios",
  },
  {
    title: "Dashboard Executivo",
    url: createPageUrl("Dashboard"),
    icon: TrendingUp,
    key: "Dashboard",
  },
  {
    title: "Análise de Relacionamento",
    url: createPageUrl("DashboardRelacionamento"),
    icon: BarChart3,
    key: "DashboardRelacionamento",
  },
  {
    title: "Relatórios Financeiros",
    url: createPageUrl("RelatoriosFinanceiros"),
    icon: FileBarChart,
    key: "RelatoriosFinanceiros",
  },
  {
    title: "Cedentes",
    url: createPageUrl("Cedentes"),
    icon: Building2,
    key: "Cedentes",
  },
  {
    title: "Sacados",
    url: createPageUrl("Sacados"),
    icon: Users,
    key: "Sacados",
  },
  {
    title: "Títulos",
    url: createPageUrl("Titulos"),
    icon: FileText,
    key: "Titulos",
  },
  {
    title: "War Room",
    url: createPageUrl("OportunidadesOP"),
    icon: Target,
    key: "OportunidadesOP",
    warRoom: true,
  },
  {
    title: "Alertas",
    url: createPageUrl("Alertas"),
    icon: Bell,
    key: "Alertas",
  },
  {
    title: "Interações",
    url: createPageUrl("ListaInteracoes"),
    icon: MessageSquare,
    key: "ListaInteracoes",
  },
  {
    title: "Visitas in Loco",
    url: createPageUrl("VisitasEmLoco"),
    icon: MapPin,
    key: "VisitasEmLoco",
  },
  {
    title: "Upload Serasa",
    url: createPageUrl("UploadSerasa"),
    icon: Upload,
    key: "UploadSerasa",
  },
  {
    title: "Guia de Métricas",
    url: createPageUrl("GuiaMetricas"),
    icon: BookOpen,
    key: "GuiaMetricas",
  },
];

const acoesRapidas = [
  {
    title: "Registrar Interação",
    url: createPageUrl("NovaInteracao"),
    icon: Plus,
    color: "green",
  },
  {
    title: "Cadastrar Cedente",
    url: createPageUrl("CadastrarCedente"),
    icon: UserPlus,
    color: "blue",
  },
  {
    title: "Cadastrar Sacado",
    url: createPageUrl("CadastrarSacado"),
    icon: UsersRound,
    color: "purple",
  },
  {
    title: "Cadastrar Título",
    url: createPageUrl("CadastrarTitulo"),
    icon: FilePlus,
    color: "green",
  },
];

export default function Layout({ children, currentPageName }) {
  const location = useLocation();
  const navigate = useNavigate();
  const [user, setUser] = React.useState(null);
  const [loading, setLoading] = React.useState(true);

  const moduloAtivo = React.useMemo(() => {
    const path = location.pathname;
    if (path.includes('Cedente')) return 'Cedentes';
    if (path.includes('Sacado')) return 'Sacados';
    if (path.includes('Titulo')) return 'Titulos';
    if (path.includes('Alerta')) return 'Alertas';
    if (path.includes('Interacao')) return 'ListaInteracoes';
    if (path.includes('Visita')) return 'VisitasEmLoco';
    if (path.includes('Serasa')) return 'UploadSerasa';
    if (path.includes('Dashboard')) {
      if (path.includes('Relacionamento')) return 'DashboardRelacionamento';
      if (path.includes('Relatorios')) return 'DashboardRelatorios';
      return 'Dashboard';
    }
    return null;
  }, [location.pathname]);

  React.useEffect(() => {
    const checkAuth = async () => {
      try {
        const isAuth = await base44.auth.isAuthenticated();
        if (!isAuth) {
          console.log('Usuário não autenticado, redirecionando para login...');
          setLoading(false);
          base44.auth.redirectToLogin(window.location.href);
          return;
        }
        
        // Tentar obter dados do usuário - se falhar, ainda permitir acesso
        try {
          const userData = await base44.auth.me();
          console.log('Usuário autenticado:', userData);
          setUser(userData);
        } catch (meError) {
          console.warn('Erro ao buscar dados do usuário, mas permitindo acesso:', meError);
          // Criar usuário mínimo para permitir acesso
          setUser({ 
            email: 'usuario@synapse.com', 
            full_name: 'Usuário',
            is_admin: false 
          });
        }
        setLoading(false);
      } catch (error) {
        console.error('Erro na autenticação:', error);
        setLoading(false);
        base44.auth.redirectToLogin(window.location.href);
      }
    };
    
    checkAuth();
  }, [currentPageName, navigate]);

  // App totalmente aberto - não há páginas restritas
  const paginasPublicas = [];
  
  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-900 via-blue-950 to-slate-900 flex items-center justify-center">
        <div className="text-center">
          <div className="w-16 h-16 bg-gradient-to-br from-cyan-500 to-blue-700 rounded-2xl flex items-center justify-center shadow-xl mx-auto mb-4">
            <SynapseIcon />
          </div>
          <p className="text-slate-300">Carregando...</p>
        </div>
      </div>
    );
  }

  // Sempre renderizar o conteúdo se tiver usuário ou se estiver carregando
  if (!user && !loading) {
    return null;
  }

  return (
    <SidebarProvider>
      <div className="min-h-screen flex w-full bg-slate-50">
        <Sidebar className="border-r border-slate-200 bg-white">
          <SidebarHeader className="border-b border-slate-100 p-6">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-gradient-to-br from-cyan-500 to-blue-700 rounded-xl flex items-center justify-center shadow-md">
                <SynapseIcon />
              </div>
              <div>
                <h2 className="font-semibold text-slate-900 text-lg tracking-tight">Synapse Credit</h2>
              </div>
            </div>
          </SidebarHeader>
          
          <SidebarContent className="p-3">
            <SidebarGroup>
              <SidebarGroupLabel className="text-xs font-medium text-slate-500 uppercase tracking-wider px-3 py-2 mb-1">
                Módulos
              </SidebarGroupLabel>
              <SidebarGroupContent>
                <SidebarMenu>
                  {navigationItems.map((item) => {
                    const isActive = location.pathname === item.url || moduloAtivo === item.key;
                    const isWarRoom = item.warRoom;
                    return (
                      <SidebarMenuItem key={item.title}>
                        <SidebarMenuButton 
                          asChild 
                          className={`rounded-lg transition-all duration-200 ${
                            isActive 
                              ? isWarRoom
                                ? 'bg-gradient-to-r from-orange-500 to-orange-600 text-white hover:from-orange-600 hover:to-orange-700 font-bold'
                                : 'bg-gradient-to-r from-cyan-500 to-blue-600 text-white hover:from-cyan-600 hover:to-blue-700'
                              : item.destaque
                              ? 'hover:bg-gradient-to-r hover:from-cyan-50 hover:to-blue-50 text-slate-700 border border-cyan-200'
                              : 'hover:bg-slate-100 text-slate-700'
                          }`}
                        >
                          <Link to={item.url} className="flex items-center gap-3 px-3 py-2.5">
                            <item.icon className={`w-4 h-4`} />
                            <span className={`font-medium text-sm ${isWarRoom ? 'font-bold' : ''}`}>{item.title}</span>
                          </Link>
                        </SidebarMenuButton>
                      </SidebarMenuItem>
                    );
                  })}
                </SidebarMenu>
              </SidebarGroupContent>
            </SidebarGroup>

            <SidebarGroup>
              <SidebarGroupLabel className="text-xs font-medium text-slate-500 uppercase tracking-wider px-3 py-2 mb-1">
                Ações Rápidas
              </SidebarGroupLabel>
              <SidebarGroupContent>
                <SidebarMenu>
                  {acoesRapidas.map((acao) => (
                    <SidebarMenuItem key={acao.title}>
                      <SidebarMenuButton 
                        asChild 
                        className={`rounded-lg hover:bg-${acao.color}-50 text-${acao.color}-700 transition-all duration-200`}
                      >
                        <Link to={acao.url} className="flex items-center gap-3 px-3 py-2.5">
                          <acao.icon className="w-4 h-4" />
                          <span className="font-medium text-sm">{acao.title}</span>
                        </Link>
                      </SidebarMenuButton>
                    </SidebarMenuItem>
                  ))}
                </SidebarMenu>
              </SidebarGroupContent>
            </SidebarGroup>

            {user?.is_admin && (
              <SidebarGroup>
                <SidebarGroupLabel className="text-xs font-medium text-slate-500 uppercase tracking-wider px-3 py-2 mb-1">
                  Administração
                </SidebarGroupLabel>
                <SidebarGroupContent>
                  <SidebarMenu>
                    <SidebarMenuItem>
                      <SidebarMenuButton 
                        asChild 
                        className="rounded-lg hover:bg-slate-100 text-slate-700 transition-all duration-200"
                      >
                        <Link to={createPageUrl("AdministracaoUsuarios")} className="flex items-center gap-3 px-3 py-2.5">
                          <Shield className="w-4 h-4" />
                          <span className="font-medium text-sm">Usuários</span>
                        </Link>
                      </SidebarMenuButton>
                    </SidebarMenuItem>
                  </SidebarMenu>
                </SidebarGroupContent>
              </SidebarGroup>
            )}
          </SidebarContent>

          <SidebarFooter className="border-t border-slate-100 p-4">
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-3 min-w-0 flex-1">
                <div className="w-9 h-9 bg-gradient-to-br from-cyan-100 to-blue-100 rounded-full flex items-center justify-center flex-shrink-0">
                  <span className="text-cyan-700 font-semibold text-sm">
                    {user?.full_name?.[0]?.toUpperCase() || 'U'}
                  </span>
                </div>
                <div className="min-w-0 flex-1">
                  <p className="font-medium text-slate-900 text-sm truncate">
                    {user?.full_name || 'Usuário'}
                  </p>
                  <p className="text-xs text-slate-500 truncate">{user?.email || ''}</p>
                </div>
              </div>
              <button
                onClick={() => base44.auth.logout()}
                className="p-2 hover:bg-slate-100 rounded-lg transition-colors flex-shrink-0"
                title="Sair"
              >
                <LogOut className="w-4 h-4 text-slate-600" />
              </button>
            </div>
            {user?.setor && (
              <div className="flex items-center gap-2">
                <Badge className={`${setorColors[user.setor]} text-xs px-2 py-0.5`}>
                  {user.setor}
                </Badge>
                {user.is_admin && (
                  <Badge variant="outline" className="border-cyan-300 text-cyan-700 text-xs px-2 py-0.5">
                    <Shield className="w-3 h-3 mr-1" />
                    Admin
                  </Badge>
                )}
              </div>
            )}
          </SidebarFooter>
        </Sidebar>

        <main className="flex-1 flex flex-col min-h-screen">
                  <header className="bg-white border-b border-slate-200 px-4 md:px-6 py-3 md:py-4 sticky top-0 z-10 md:hidden shadow-sm">
                    <div className="flex items-center gap-3">
                      <SidebarTrigger className="hover:bg-slate-100 p-2 rounded-lg transition-colors" />
                      <div className="flex items-center gap-2">
                        <div className="w-8 h-8 bg-gradient-to-br from-cyan-500 to-blue-700 rounded-lg flex items-center justify-center shadow-md">
                          <SynapseIcon />
                        </div>
                        <h1 className="text-base font-semibold text-slate-900">Synapse Credit</h1>
                      </div>
                    </div>
                  </header>

                  <div className="flex-1 overflow-auto bg-slate-50">
                    {children}
                  </div>
                </main>
      </div>
    </SidebarProvider>
  );
}