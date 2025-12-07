import Dashboard from './pages/Dashboard';
import Cedentes from './pages/Cedentes';
import DetalhesCedente from './pages/DetalhesCedente';
import Alertas from './pages/Alertas';
import Sacados from './pages/Sacados';
import NovaInteracao from './pages/NovaInteracao';
import ListaInteracoes from './pages/ListaInteracoes';
import DashboardRelacionamento from './pages/DashboardRelacionamento';
import CadastrarCedente from './pages/CadastrarCedente';
import CadastrarSacado from './pages/CadastrarSacado';
import CadastrarTitulo from './pages/CadastrarTitulo';
import Titulos from './pages/Titulos';
import GuiaMetricas from './pages/GuiaMetricas';
import Cadastro from './pages/Cadastro';
import AdministracaoUsuarios from './pages/AdministracaoUsuarios';
import RecuperarSenha from './pages/RecuperarSenha';
import RelatoriosFinanceiros from './pages/RelatoriosFinanceiros';
import VisitasEmLoco from './pages/VisitasEmLoco';
import DetalhesSacado from './pages/DetalhesSacado';
import MinhasTarefas from './pages/MinhasTarefas';
import DashboardRelatorios from './pages/DashboardRelatorios';
import UploadSerasa from './pages/UploadSerasa';
import GerenciarParcelas from './pages/GerenciarParcelas';
import OportunidadesOP from './pages/OportunidadesOP';
import DetalhesOportunidades from './pages/DetalhesOportunidades';
import LandingPage from './pages/LandingPage';
import DetalhesCedenteNovo from './pages/DetalhesCedenteNovo';
import AguardandoAprovacao from './pages/AguardandoAprovacao';
import TrialExpired from './pages/TrialExpired';
import BibliotecaMarketing from './pages/BibliotecaMarketing';
import Oraculo from './pages/Oraculo';
import DashboardAnaliticoIA from './pages/DashboardAnaliticoIA';
import __Layout from './Layout.jsx';


export const PAGES = {
    "Dashboard": Dashboard,
    "Cedentes": Cedentes,
    "DetalhesCedente": DetalhesCedente,
    "Alertas": Alertas,
    "Sacados": Sacados,
    "NovaInteracao": NovaInteracao,
    "ListaInteracoes": ListaInteracoes,
    "DashboardRelacionamento": DashboardRelacionamento,
    "CadastrarCedente": CadastrarCedente,
    "CadastrarSacado": CadastrarSacado,
    "CadastrarTitulo": CadastrarTitulo,
    "Titulos": Titulos,
    "GuiaMetricas": GuiaMetricas,
    "Cadastro": Cadastro,
    "AdministracaoUsuarios": AdministracaoUsuarios,
    "RecuperarSenha": RecuperarSenha,
    "RelatoriosFinanceiros": RelatoriosFinanceiros,
    "VisitasEmLoco": VisitasEmLoco,
    "DetalhesSacado": DetalhesSacado,
    "MinhasTarefas": MinhasTarefas,
    "DashboardRelatorios": DashboardRelatorios,
    "UploadSerasa": UploadSerasa,
    "GerenciarParcelas": GerenciarParcelas,
    "OportunidadesOP": OportunidadesOP,
    "DetalhesOportunidades": DetalhesOportunidades,
    "LandingPage": LandingPage,
    "DetalhesCedenteNovo": DetalhesCedenteNovo,
    "AguardandoAprovacao": AguardandoAprovacao,
    "TrialExpired": TrialExpired,
    "BibliotecaMarketing": BibliotecaMarketing,
    "Oraculo": Oraculo,
    "DashboardAnaliticoIA": DashboardAnaliticoIA,
}

export const pagesConfig = {
    mainPage: "Dashboard",
    Pages: PAGES,
    Layout: __Layout,
};