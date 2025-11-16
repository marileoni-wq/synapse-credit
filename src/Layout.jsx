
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
  Upload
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

const navigationItems = [
  {
    title: "Dashboard Executivo",
    url: createPageUrl("Dashboard"),
    icon: LayoutDashboard,
  },
  {
    title: "Análise de Relacionamento",
    url: createPageUrl("DashboardRelacionamento"),
    icon: BarChart3,
  },
  {
    title: "Relatórios Financeiros",
    url: createPageUrl("RelatoriosFinanceiros"),
    icon: FileBarChart,
  },
  {
    title: "Cedentes",
    url: createPageUrl("Cedentes"),
    icon: Building2,
  },
  {
    title: "Sacados",
    url: createPageUrl("Sacados"),
    icon: Users,
  },
  {
    title: "Títulos",
    url: createPageUrl("Titulos"),
    icon: FileText,
  },
  {
    title: "Alertas",
    url: createPageUrl("Alertas"),
    icon: Bell,
  },
  {
    title: "Interações",
    url: createPageUrl("ListaInteracoes"),
    icon: MessageSquare,
  },
  {
    title: "Visitas em Loco",
    url: createPageUrl("VisitasEmLoco"),
    icon: MapPin,
  },
  {
    title: "Upload Serasa",
    url: createPageUrl("UploadSerasa"),
    icon: Upload,
  },
  {
    title: "Guia de Métricas",
    url: createPageUrl("GuiaMetricas"),
    icon: BookOpen,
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

const setorColors = {
  'CS': 'bg-blue-100 text-blue-800',
  'Cobrança': 'bg-amber-100 text-amber-800',
  'Operacional': 'bg-purple-100 text-purple-800',
  'Crédito': 'bg-green-100 text-green-800',
  'Gestão': 'bg-slate-100 text-slate-800',
};

export default function Layout({ children, currentPageName }) {
  const location = useLocation();
  const navigate = useNavigate();
  const [user, setUser] = React.useState(null);
  const [loading, setLoading] = React.useState(true);

  React.useEffect(() => {
    base44.auth.me()
      .then(userData => {
        setUser(userData);
        setLoading(false);
      })
      .catch(() => {
        setLoading(false);
        if (currentPageName !== 'Cadastro' && currentPageName !== 'RecuperarSenha') {
          navigate(createPageUrl('Cadastro'));
        }
      });
  }, [currentPageName, navigate]);

  const paginasPublicas = ['Cadastro', 'RecuperarSenha'];
  
  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <div className="text-center">
          <div className="w-16 h-16 bg-gradient-to-br from-blue-500 to-blue-600 rounded-2xl flex items-center justify-center shadow-xl mx-auto mb-4">
            <TrendingUp className="w-8 h-8 text-white animate-pulse" />
          </div>
          <p className="text-slate-600">Carregando...</p>
        </div>
      </div>
    );
  }

  if (!user && paginasPublicas.includes(currentPageName)) {
    return <div>{children}</div>;
  }

  if (!user) {
    return null;
  }

  return (
    <SidebarProvider>
      <div className="min-h-screen flex w-full bg-slate-50">
        <Sidebar className="border-r border-slate-200 bg-white">
          <SidebarHeader className="border-b border-slate-100 p-6">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-gradient-to-br from-slate-900 to-slate-700 rounded-xl flex items-center justify-center shadow-md">
                <TrendingUp className="w-5 h-5 text-white" />
              </div>
              <div>
                <h2 className="font-semibold text-slate-900 text-lg tracking-tight">Synapse Credit</h2>
                <p className="text-xs text-slate-500">Prime Securitizadora</p>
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
                    const isActive = location.pathname === item.url;
                    return (
                      <SidebarMenuItem key={item.title}>
                        <SidebarMenuButton 
                          asChild 
                          className={`rounded-lg transition-all duration-200 ${
                            isActive 
                              ? 'bg-slate-900 text-white hover:bg-slate-800' 
                              : 'hover:bg-slate-100 text-slate-700'
                          }`}
                        >
                          <Link to={item.url} className="flex items-center gap-3 px-3 py-2.5">
                            <item.icon className="w-4 h-4" />
                            <span className="font-medium text-sm">{item.title}</span>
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
                <div className="w-9 h-9 bg-slate-200 rounded-full flex items-center justify-center flex-shrink-0">
                  <span className="text-slate-700 font-semibold text-sm">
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
                  <Badge variant="outline" className="border-blue-300 text-blue-700 text-xs px-2 py-0.5">
                    <Shield className="w-3 h-3 mr-1" />
                    Admin
                  </Badge>
                )}
              </div>
            )}
          </SidebarFooter>
        </Sidebar>

        <main className="flex-1 flex flex-col">
          <header className="bg-white border-b border-slate-200 px-6 py-4 md:hidden">
            <div className="flex items-center gap-4">
              <SidebarTrigger className="hover:bg-slate-100 p-2 rounded-lg transition-colors" />
              <h1 className="text-lg font-semibold text-slate-900">Synapse Credit</h1>
            </div>
          </header>

          <div className="flex-1 overflow-auto">
            {children}
          </div>
        </main>
      </div>
    </SidebarProvider>
  );
}
