import { useNavigate, useLocation } from 'react-router-dom';

/**
 * Hook para gerenciar contexto de navegação
 * Salva o estado da página atual (filtros, busca, scroll) antes de navegar
 */
export function useNavigationContext() {
  const navigate = useNavigate();
  const location = useLocation();

  const navigateWithContext = (to, options = {}) => {
    const currentContext = {
      pathname: location.pathname,
      search: location.search,
      scrollY: window.scrollY,
      timestamp: Date.now(),
      ...options.context
    };

    navigate(to, {
      ...options,
      state: {
        from: currentContext,
        ...options.state
      }
    });
  };

  const goBack = () => {
    const from = location.state?.from;
    
    if (from) {
      // Voltar para o contexto salvo
      navigate(from.pathname + from.search, {
        replace: true,
        state: { restoreScroll: from.scrollY }
      });
    } else {
      // Fallback: usar navigate(-1)
      navigate(-1);
    }
  };

  return {
    navigateWithContext,
    goBack,
    from: location.state?.from,
    restoreScroll: location.state?.restoreScroll
  };
}

export default useNavigationContext;