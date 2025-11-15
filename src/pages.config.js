import Dashboard from './pages/Dashboard';
import Cedentes from './pages/Cedentes';
import DetalhesCedente from './pages/DetalhesCedente';
import Layout from './Layout.jsx';


export const PAGES = {
    "Dashboard": Dashboard,
    "Cedentes": Cedentes,
    "DetalhesCedente": DetalhesCedente,
}

export const pagesConfig = {
    mainPage: "Dashboard",
    Pages: PAGES,
    Layout: Layout,
};