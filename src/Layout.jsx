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
    title: "Visitas in Loco",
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
  },
  {
    title: "Cadastrar Cedente",
    url: createPageUrl("CadastrarCedente"),
    icon: UserPlus,
  },
  {
    title: "Cadastrar Sacado",
    url: createPageUrl("CadastrarSacado"),
    icon: UsersRound,
  },
  {
    title: "Cadastrar Título",
    url: createPageUrl("CadastrarTitulo"),
    icon: FilePlus,
  },
];

const setorColors = {
  'CS': 'bg-sky-50 text-sky-800 border-sky-200',
  'Cobrança': 'bg-amber-50 text-amber-800 border-amber-200',
  'Operacional': 'bg-violet-50 text-violet-800 border-violet-200',
  'Crédito': 'bg-emerald-50 text-emerald-800 border-emerald-200',
  'Gestão': 'bg-slate-50 text-slate-800 border-slate-200',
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
          <div className="w-16 h-16 bg-gradient-to-br from-teal-600 to-teal-700 rounded-2xl flex items-center justify-center shadow-2xl mx-auto mb-4">
            <TrendingUp className="w-8 h-8 text-white animate-pulse" strokeWidth={1.5} />
          </div>
          <p className="text-slate-600 font-medium">Carregando...</p>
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
        <Sidebar className="border-r border-slate-800 bg-slate-950">
          <SidebarHeader className="border-b border-slate-800 p-6">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-gradient-to-br from-teal-600 to-teal-700 rounded-xl flex items-center justify-center shadow-lg">
                <TrendingUp className="w-5 h-5 text-white" strokeWidth={1.5} />
              </div>
              <div>
                <h2 className="font-semibold text-white text-lg tracking-tight">Synapse Credit</h2>
              </div>
            </div>
          </SidebarHeader>
          
          <SidebarContent className="p-3">
            <SidebarGroup>
              <SidebarGroupLabel className="text-[10px] font-semibold text-slate-500 uppercase tracking-wider px-3 py-2 mb-1">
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
                          className={`rounded-lg transition-all duration-150 relative ${
                            isActive 
                              ? 'bg-slate-900 text-white hover:bg-slate-900' 
                              : 'hover:bg-slate-900/50 text-slate-300 hover:text-slate-50'
                          }`}
                        >
                          <Link to={item.url} className="flex items-center gap-3 px-3 py-2.5">
                            {isActive && (
                              <div className="absolute left-0 top-1/2 -translate-y-1/2 w-1 h-6 bg-teal-600 rounded-r-full" />
                            )}
                            <item.icon className="w-4 h-4" strokeWidth={1.5} />
                            <span className="font-medium text-sm">{item.title}</span>
                          </Link>
                        </SidebarMenuButton>
                      </SidebarMenuItem>
                    );
                  })}
                </SidebarMenu>
              </SidebarGroupContent>
            </SidebarGroup>

            <SidebarGroup className="mt-4">
              <SidebarGroupLabel className="text-[10px] font-semibold text-slate-500 uppercase tracking-wider px-3 py-2 mb-1">
                Ações Rápidas
              </SidebarGroupLabel>
              <SidebarGroupContent>
                <SidebarMenu>
                  {acoesRapidas.map((acao) => (
                    <SidebarMenuItem key={acao.title}>
                      <SidebarMenuButton 
                        asChild 
                        className="rounded-lg hover:bg-slate-900/50 text-slate-300 hover:text-slate-50 transition-all duration-150"
                      >
                        <Link to={acao.url} className="flex items-center gap-3 px-3 py-2.5">
                          <acao.icon className="w-4 h-4" strokeWidth={1.5} />
                          <span className="font-medium text-sm">{acao.title}</span>
                        </Link>
                      </SidebarMenuButton>
                    </SidebarMenuItem>
                  ))}
                </SidebarMenu>
              </SidebarGroupContent>
            </SidebarGroup>

            {user?.is_admin && (
              <SidebarGroup className="mt-4">
                <SidebarGroupLabel className="text-[10px] font-semibold text-slate-500 uppercase tracking-wider px-3 py-2 mb-1">
                  Administração
                </SidebarGroupLabel>
                <SidebarGroupContent>
                  <SidebarMenu>
                    <SidebarMenuItem>
                      <SidebarMenuButton 
                        asChild 
                        className="rounded-lg hover:bg-slate-900/50 text-slate-300 hover:text-slate-50 transition-all duration-150"
                      >
                        <Link to={createPageUrl("AdministracaoUsuarios")} className="flex items-center gap-3 px-3 py-2.5">
                          <Shield className="w-4 h-4" strokeWidth={1.5} />
                          <span className="font-medium text-sm">Usuários</span>
                        </Link>
                      </SidebarMenuButton>
                    </SidebarMenuItem>
                  </SidebarMenu>
                </SidebarGroupContent>
              </SidebarGroup>
            )}
          </SidebarContent>

          <SidebarFooter className="border-t border-slate-800 p-4">
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-3 min-w-0 flex-1">
                <div className="w-9 h-9 bg-slate-800 rounded-full flex items-center justify-center flex-shrink-0 border border-slate-700">
                  <span className="text-slate-300 font-semibold text-sm">
                    {user?.full_name?.[0]?.toUpperCase() || 'U'}
                  </span>
                </div>
                <div className="min-w-0 flex-1">
                  <p className="font-medium text-slate-50 text-sm truncate">
                    {user?.full_name || 'Usuário'}
                  </p>
                  <p className="text-xs text-slate-400 truncate">{user?.email || ''}</p>
                </div>
              </div>
              <button
                onClick={() => base44.auth.logout()}
                className="p-2 hover:bg-slate-800 rounded-lg transition-all duration-150 flex-shrink-0 group"
                title="Sair"
              >
                <LogOut className="w-4 h-4 text-slate-400 group-hover:text-slate-300" strokeWidth={1.5} />
              </button>
            </div>
            {user?.setor && (
              <div className="flex items-center gap-2 flex-wrap">
                <Badge className={`${setorColors[user.setor]} border text-[10px] px-2 py-0.5 rounded-full font-medium`}>
                  {user.setor}
                </Badge>
                {user.is_admin && (
                  <Badge className="bg-blue-50 text-blue-700 border border-blue-200 text-[10px] px-2 py-0.5 rounded-full font-medium">
                    <Shield className="w-3 h-3 mr-1" strokeWidth={1.5} />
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
              <SidebarTrigger className="hover:bg-slate-100 p-2 rounded-lg transition-all duration-150" />
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 bg-gradient-to-br from-teal-600 to-teal-700 rounded-lg flex items-center justify-center">
                  <TrendingUp className="w-4 h-4 text-white" strokeWidth={1.5} />
                </div>
                <h1 className="text-base font-semibold text-slate-900">Synapse Credit</h1>
              </div>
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