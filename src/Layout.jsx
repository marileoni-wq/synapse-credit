import React from "react";
import { Link, useLocation } from "react-router-dom";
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
  BookOpen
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

export default function Layout({ children, currentPageName }) {
  const location = useLocation();
  const [user, setUser] = React.useState(null);

  React.useEffect(() => {
    base44.auth.me().then(setUser).catch(() => {});
  }, []);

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
                <p className="text-xs text-slate-500">Inteligência de Carteira</p>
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
          </SidebarContent>

          <SidebarFooter className="border-t border-slate-100 p-4">
            <div className="flex items-center justify-between">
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