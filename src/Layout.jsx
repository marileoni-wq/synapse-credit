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
  'CS': 'bg-blue-50 text-blue-700 border border-blue-200',
  'Cobrança': 'bg-slate-50 text-slate-700 border border-slate-200',
  'Operacional': 'bg-slate-50 text-slate-700 border border-slate-200',
  'Crédito': 'bg-slate-50 text-slate-700 border border-slate-200',
  'Gestão': 'bg-slate-50 text-slate-700 border border-slate-200',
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
          <div className="w-16 h-16 bg-slate-900 rounded-lg flex items-center justify-center shadow-sm mx-auto mb-4">
            <TrendingUp className="w-8 h-8 text-white" />
          </div>
          <p className="text-slate-600 text-sm font-medium">Carregando...</p>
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
      <div className="min-h-screen flex w-full bg-white">
        <Sidebar className="border-r border-slate-200/60 bg-slate-50">
          <SidebarHeader className="border-b border-slate-200/60 px-6 py-5">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 bg-slate-900 rounded-lg flex items-center justify-center">
                <TrendingUp className="w-5 h-5 text-white" />
              </div>
              <div>
                <h2 className="font-semibold text-slate-900 text-base tracking-tight">Synapse Credit</h2>
                <p className="text-[10px] text-slate-500 uppercase tracking-wider">Risk Intelligence</p>
              </div>
            </div>
          </SidebarHeader>
          
          <SidebarContent className="px-3 py-4">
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
                          className={`rounded-md transition-all duration-200 mb-0.5 ${
                            isActive 
                              ? 'bg-slate-900 text-white hover:bg-slate-800 shadow-sm' 
                              : 'hover:bg-white text-slate-700 hover:shadow-sm'
                          }`}
                        >
                          <Link to={item.url} className="flex items-center gap-3 px-3 py-2.5">
                            <item.icon className="w-[18px] h-[18px]" strokeWidth={1.5} />
                            <span className="font-medium text-[13px]">{item.title}</span>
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
                        className="rounded-md hover:bg-white text-slate-700 hover:shadow-sm transition-all duration-200 mb-0.5"
                      >
                        <Link to={acao.url} className="flex items-center gap-3 px-3 py-2.5">
                          <acao.icon className="w-[18px] h-[18px]" strokeWidth={1.5} />
                          <span className="font-medium text-[13px]">{acao.title}</span>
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
                        className="rounded-md hover:bg-white text-slate-700 hover:shadow-sm transition-all duration-200"
                      >
                        <Link to={createPageUrl("AdministracaoUsuarios")} className="flex items-center gap-3 px-3 py-2.5">
                          <Shield className="w-[18px] h-[18px]" strokeWidth={1.5} />
                          <span className="font-medium text-[13px]">Usuários</span>
                        </Link>
                      </SidebarMenuButton>
                    </SidebarMenuItem>
                  </SidebarMenu>
                </SidebarGroupContent>
              </SidebarGroup>
            )}
          </SidebarContent>

          <SidebarFooter className="border-t border-slate-200/60 p-4">
            <div className="bg-white rounded-lg p-3 border border-slate-200/60 shadow-sm">
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-3 min-w-0 flex-1">
                  <div className="w-9 h-9 bg-slate-100 rounded-lg flex items-center justify-center flex-shrink-0 border border-slate-200">
                    <span className="text-slate-700 font-semibold text-sm">
                      {user?.full_name?.[0]?.toUpperCase() || 'U'}
                    </span>
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="font-semibold text-slate-900 text-[13px] truncate">
                      {user?.full_name || 'Usuário'}
                    </p>
                    <p className="text-[11px] text-slate-500 truncate">{user?.email || ''}</p>
                  </div>
                </div>
                <button
                  onClick={() => base44.auth.logout()}
                  className="p-1.5 hover:bg-slate-100 rounded-md transition-colors flex-shrink-0"
                  title="Sair"
                >
                  <LogOut className="w-4 h-4 text-slate-600" strokeWidth={1.5} />
                </button>
              </div>
              {user?.setor && (
                <div className="flex items-center gap-2 mt-2 pt-2 border-t border-slate-100">
                  <Badge className={`${setorColors[user.setor]} text-[10px] px-2 py-0.5 font-medium`}>
                    {user.setor}
                  </Badge>
                  {user.is_admin && (
                    <Badge className="bg-slate-900 text-white text-[10px] px-2 py-0.5 font-medium border-0">
                      <Shield className="w-2.5 h-2.5 mr-1" />
                      Admin
                    </Badge>
                  )}
                </div>
              )}
            </div>
          </SidebarFooter>
        </Sidebar>

        <main className="flex-1 flex flex-col bg-slate-50">
          <header className="bg-white border-b border-slate-200/60 px-6 py-4 md:hidden">
            <div className="flex items-center gap-4">
              <SidebarTrigger className="hover:bg-slate-100 p-2 rounded-md transition-colors" />
              <h1 className="text-base font-semibold text-slate-900">Synapse Credit</h1>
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