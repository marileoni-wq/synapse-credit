import Dashboard from './pages/Dashboard';
import Cedentes from './pages/Cedentes';
import DetalhesCedente from './pages/DetalhesCedente';
import Alertas from './pages/Alertas';
import Sacados from './pages/Sacados';
import DetalhesSacado from './pages/DetalhesSacado';
import NovaInteracao from './pages/NovaInteracao';
import ListaInteracoes from './pages/ListaInteracoes';
import DashboardRelacionamento from './pages/DashboardRelacionamento';
import Layout from './Layout.jsx';


export const PAGES = {
    "Dashboard": Dashboard,
    "Cedentes": Cedentes,
    "DetalhesCedente": DetalhesCedente,
    "Alertas": Alertas,
    "Sacados": Sacados,
    "DetalhesSacado": DetalhesSacado,
    "NovaInteracao": NovaInteracao,
    "ListaInteracoes": ListaInteracoes,
    "DashboardRelacionamento": DashboardRelacionamento,
}

export const pagesConfig = {
    mainPage: "Dashboard",
    Pages: PAGES,
    Layout: Layout,
};