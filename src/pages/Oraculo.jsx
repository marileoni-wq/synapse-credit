import React, { useState, useEffect, useMemo } from "react";
import { base44 } from "@/api/base44Client";
import { useQuery } from "@tanstack/react-query";
import { Loader2, ChevronDown } from "lucide-react";
import { formatarValor, formatarCNPJ, formatarDataBR, limparCNPJ } from "@/components/utils/formatters";

export default function Oraculo() {
  const [cnpj, setCnpj] = useState("");
  const [modoSelecao, setModoSelecao] = useState("manual"); // manual ou lista
  const [entidadeSelecionada, setEntidadeSelecionada] = useState(null);
  const [mostrarLista, setMostrarLista] = useState(false);
  const [filtroLista, setFiltroLista] = useState("");
  const [consultando, setConsultando] = useState(false);
  const [resultado, setResultado] = useState(null);
  const [erro, setErro] = useState(null);
  const [textoAnimado, setTextoAnimado] = useState("");
  const [mostrarCursor, setMostrarCursor] = useState(true);

  // Dados internos
  const { data: cedentes = [] } = useQuery({
    queryKey: ['cedentes'],
    queryFn: () => base44.entities.Cedente.list(),
  });

  const { data: sacados = [] } = useQuery({
    queryKey: ['sacados'],
    queryFn: () => base44.entities.Sacado.list(),
  });

  const { data: titulos = [] } = useQuery({
    queryKey: ['titulos'],
    queryFn: () => base44.entities.Titulo.list(),
  });

  const { data: parcelas = [] } = useQuery({
    queryKey: ['parcelas'],
    queryFn: () => base44.entities.Parcela.list(),
  });

  const { data: interacoes = [] } = useQuery({
    queryKey: ['interacoes'],
    queryFn: () => base44.entities.Interacao.list(),
  });

  const { data: dadosSerasa = [] } = useQuery({
    queryKey: ['dadosSerasa'],
    queryFn: () => base44.entities.DadosSerasa.list(),
  });

  const { data: notas = [] } = useQuery({
    queryKey: ['notas'],
    queryFn: () => base44.entities.Nota.list(),
  });

  const { data: alertas = [] } = useQuery({
    queryKey: ['alertas'],
    queryFn: () => base44.entities.Alerta.list(),
  });

  // Lista unificada de cedentes e sacados para seleção
  const listaEntidades = useMemo(() => {
    const lista = [
      ...cedentes.map(c => ({ 
        ...c, 
        tipo: 'Cedente', 
        label: `${c.nome} (Cedente)`,
        doc: c.documento 
      })),
      ...sacados.map(s => ({ 
        ...s, 
        tipo: 'Sacado', 
        label: `${s.nome} (Sacado - ${s.cedente_nome || 'Sem cedente'})`,
        doc: s.documento 
      }))
    ];
    
    if (!filtroLista) return lista;
    const filtroLower = filtroLista.toLowerCase();
    return lista.filter(e => 
      e.nome?.toLowerCase().includes(filtroLower) ||
      e.documento?.includes(filtroLista)
    );
  }, [cedentes, sacados, filtroLista]);

  // Cursor piscando
  useEffect(() => {
    const interval = setInterval(() => {
      setMostrarCursor(prev => !prev);
    }, 530);
    return () => clearInterval(interval);
  }, []);

  // Animação de digitação
  const animarTexto = async (texto) => {
    setTextoAnimado("");
    for (let i = 0; i < texto.length; i++) {
      await new Promise(r => setTimeout(r, 8));
      setTextoAnimado(prev => prev + texto[i]);
    }
  };

  const buscarDadosInternos = (documento, entidadePreSelecionada = null) => {
    // Se já temos a entidade pré-selecionada, usar diretamente
    if (entidadePreSelecionada) {
      if (entidadePreSelecionada.tipo === 'Cedente') {
        return buscarDadosCedente(entidadePreSelecionada);
      } else {
        return buscarDadosSacado(entidadePreSelecionada);
      }
    }
    
    const docLimpo = limparCNPJ(documento);
    
    // Buscar como cedente
    const cedente = cedentes.find(c => limparCNPJ(c.documento) === docLimpo);
    if (cedente) {
      return buscarDadosCedente(cedente);
    }

    // Buscar como sacado
    const sacado = sacados.find(s => limparCNPJ(s.documento) === docLimpo);
    if (sacado) {
      return buscarDadosSacado(sacado);
    }

    return null;
  };

  const buscarDadosCedente = (cedente) => {
    const titulosCedente = titulos.filter(t => t.cedente_id === cedente.id);
    const sacadosCedente = sacados.filter(s => s.cedente_id === cedente.id);
    const interacoesCedente = interacoes.filter(i => i.cedente_id === cedente.id);
    const serasaCedente = dadosSerasa.find(d => d.entidade_id === cedente.id && d.tipo_entidade === 'Cedente');
    const notasCedente = notas.filter(n => n.entidade_id === cedente.id && n.tipo_entidade === 'Cedente');
    const alertasCedente = alertas.filter(a => a.cedente_id === cedente.id);
    
    const titulosEmAtraso = titulosCedente.filter(t => t.status === 'Em Atraso');
    const titulosPagos = titulosCedente.filter(t => t.status === 'Pago');
    const titulosPagosComAtraso = titulosCedente.filter(t => t.flag_pago_com_atraso);
    const valorEmAtraso = titulosEmAtraso.reduce((sum, t) => sum + (t.valor_nominal || 0), 0);
    const valorTotal = titulosCedente.reduce((sum, t) => sum + (t.valor_nominal || 0), 0);
    
    // Interações problemáticas detalhadas
    const interacoesProblematicas = interacoesCedente.filter(i => 
      i.clima === 'Tenso' || 
      i.clima === 'Crítico' ||
      i.tipos_interacao?.some(t => 
        t.includes('Conflito') || 
        t.includes('Reclamação') || 
        t.includes('ameaçou encerrar') ||
        t.includes('Insatisfação')
      ) ||
      i.resultados?.some(r => 
        r.includes('ameaçou encerrar') || 
        r.includes('encerrou relação') ||
        r.includes('Escalado')
      )
    );

    // Interações positivas
    const interacoesPositivas = interacoesCedente.filter(i => 
      i.e_positiva || 
      i.clima === 'Suave' ||
      i.tipos_interacao?.some(t => t.includes('Elogio') || t.includes('Feedback positivo'))
    );

    // Histórico de relacionamento (últimas interações com contexto)
    const historicoRelacionamento = interacoesCedente
      .sort((a, b) => new Date(b.created_date) - new Date(a.created_date))
      .slice(0, 10)
      .map(i => ({
        data: i.created_date,
        tipos: i.tipos_interacao,
        clima: i.clima,
        area: i.area_responsavel,
        resultados: i.resultados,
        impactos: i.impactos,
        observacao: i.observacao,
        peso_atrito: i.peso_atrito,
        e_critica: i.e_critica,
        e_positiva: i.e_positiva,
      }));

    // Alertas ativos
    const alertasAtivos = alertasCedente.filter(a => a.status === 'Novo' || a.status === 'Em Andamento');

    // Análise de sacados
    const sacadosCriticos = sacadosCedente.filter(s => s.health_sacado === 'Crítico' || s.bloqueado);
    const sacadosBloqueados = sacadosCedente.filter(s => s.bloqueado);
    const sacadosComProblemas = sacadosCedente.filter(s => 
      s.indice_atrito > 50 || 
      s.percentual_problematicos > 30 ||
      s.titulos_aberto_atrasados > 0
    );

    // Notas importantes
    const notasImportantes = notasCedente.filter(n => 
      n.tipo_nota === 'Observação Importante' || 
      n.tipo_nota === 'Alerta' ||
      n.tipo_nota === 'Acordo'
    );

    return {
      tipo: 'Cedente',
      entidade: cedente,
      titulos: titulosCedente,
      titulosEmAtraso,
      titulosPagos,
      titulosPagosComAtraso,
      valorEmAtraso,
      valorTotal,
      sacados: sacadosCedente,
      sacadosCriticos,
      sacadosBloqueados,
      sacadosComProblemas,
      interacoes: interacoesCedente,
      interacoesProblematicas,
      interacoesPositivas,
      historicoRelacionamento,
      alertasAtivos,
      notas: notasCedente,
      notasImportantes,
      serasa: serasaCedente,
    };
  };

  const buscarDadosSacado = (sacado) => {
    const titulosSacado = titulos.filter(t => t.sacado_id === sacado.id);
    const interacoesSacado = interacoes.filter(i => i.sacado_id === sacado.id);
    const serasaSacado = dadosSerasa.find(d => d.entidade_id === sacado.id && d.tipo_entidade === 'Sacado');
    const cedenteVinculado = cedentes.find(c => c.id === sacado.cedente_id);
    const notasSacado = notas.filter(n => n.entidade_id === sacado.id && n.tipo_entidade === 'Sacado');
    const alertasSacado = alertas.filter(a => a.sacado_id === sacado.id);
    
    const titulosEmAtraso = titulosSacado.filter(t => t.status === 'Em Atraso');
    const titulosPagos = titulosSacado.filter(t => t.status === 'Pago');
    const titulosPagosComAtraso = titulosSacado.filter(t => t.flag_pago_com_atraso);
    const valorEmAtraso = titulosEmAtraso.reduce((sum, t) => sum + (t.valor_nominal || 0), 0);
    const valorTotal = titulosSacado.reduce((sum, t) => sum + (t.valor_nominal || 0), 0);
    
    const parcelasSacado = parcelas.filter(p => 
      titulosSacado.some(t => t.id === p.titulo_id)
    );
    const parcelasAtrasadas = parcelasSacado.filter(p => p.status === 'Em Atraso');

    // Interações problemáticas detalhadas
    const interacoesProblematicas = interacoesSacado.filter(i => 
      i.clima === 'Tenso' || 
      i.clima === 'Crítico' ||
      i.tipos_interacao?.some(t => 
        t.includes('Conflito') || 
        t.includes('Reclamação') || 
        t.includes('ameaçou encerrar') ||
        t.includes('Insatisfação')
      )
    );

    // Histórico de relacionamento
    const historicoRelacionamento = interacoesSacado
      .sort((a, b) => new Date(b.created_date) - new Date(a.created_date))
      .slice(0, 10)
      .map(i => ({
        data: i.created_date,
        tipos: i.tipos_interacao,
        clima: i.clima,
        area: i.area_responsavel,
        resultados: i.resultados,
        impactos: i.impactos,
        observacao: i.observacao,
        peso_atrito: i.peso_atrito,
        e_critica: i.e_critica,
        e_positiva: i.e_positiva,
      }));

    // Alertas ativos
    const alertasAtivos = alertasSacado.filter(a => a.status === 'Novo' || a.status === 'Em Andamento');

    // Notas importantes
    const notasImportantes = notasSacado.filter(n => 
      n.tipo_nota === 'Observação Importante' || 
      n.tipo_nota === 'Alerta' ||
      n.tipo_nota === 'Acordo'
    );

    // Análise de padrão de pagamento
    const taxaPontualidade = titulosSacado.length > 0 
      ? ((titulosPagos.length - titulosPagosComAtraso.length) / titulosSacado.length * 100)
      : 0;

    return {
      tipo: 'Sacado',
      entidade: sacado,
      cedente: cedenteVinculado,
      titulos: titulosSacado,
      titulosEmAtraso,
      titulosPagos,
      titulosPagosComAtraso,
      valorEmAtraso,
      valorTotal,
      taxaPontualidade,
      parcelas: parcelasSacado,
      parcelasAtrasadas,
      interacoes: interacoesSacado,
      interacoesProblematicas,
      historicoRelacionamento,
      alertasAtivos,
      notas: notasSacado,
      notasImportantes,
      serasa: serasaSacado,
    };
  };

  const gerarAnalise = async (dadosInternos, dadosExternos) => {
    const prompt = `Você é o ORÁCULO - um sistema de análise de crédito IMPLACÁVEL e VERDADEIRO.
Sua função é dar uma opinião REAL e CIRÚRGICA sobre operar ou não com esta entidade.
NÃO SEJA GENÉRICO. Use os dados concretos fornecidos para embasar cada afirmação.

CONTEXTO: Somos uma securitizadora/FIDC que precisa decidir se opera com este ${dadosInternos.tipo}.

═══════════════════════════════════════════
DADOS INTERNOS DO SYNAPSE (HISTÓRICO REAL):
═══════════════════════════════════════════
${JSON.stringify(dadosInternos, null, 2)}

═══════════════════════════════════════════
DADOS EXTERNOS (CONSULTA PÚBLICA):
═══════════════════════════════════════════
${JSON.stringify(dadosExternos, null, 2)}

═══════════════════════════════════════════
INSTRUÇÕES PARA ANÁLISE:
═══════════════════════════════════════════

1. HISTÓRICO DE RELACIONAMENTO É CRÍTICO:
   - Analise CADA interação problemática listada (datas, tipos, clima, observações)
   - Se houve conflito, reclamação ou tensão, CITE A DATA E O CONTEXTO
   - Exemplo: "Em 15/03/2024 houve conflito grave sobre cobrança que gerou ameaça de encerramento"

2. PADRÃO DE PAGAMENTO:
   - Taxa de pontualidade, títulos pagos com atraso, valor em atraso
   - Se tem padrão de atraso, especifique quantos e valores

3. ALERTAS E NOTAS:
   - Use as notas importantes e alertas ativos como evidências
   - Se há observação importante registrada, CITE-A

4. SACADOS (se for Cedente):
   - Quantos sacados críticos/bloqueados tem?
   - Isso indica qualidade da carteira do cedente

5. OPINIÃO REAL:
   - Dê sua OPINIÃO como se fosse um analista sênior falando a verdade
   - Não seja político ou evasivo
   - Se for arriscado, diga CLARAMENTE o porquê

6. SINAIS DE ALERTA que devem pesar MUITO:
   - Clima "Tenso" ou "Crítico" em interações
   - Ameaças de encerrar relacionamento
   - Bloqueios ativos
   - Índice de atrito alto (>50)
   - Múltiplos títulos em atraso
   - Interações escaladas internamente

Responda com:
- veredito: "OPERAR" (risco baixo, histórico limpo), "NÃO OPERAR" (risco alto, histórico ruim), ou "OPERAR COM CAUTELA" (sinais de alerta mas não impeditivos)
- score_risco: 0-100 (seja preciso, não arredonde para números bonitos)
- sintese: 2-3 frases DIRETAS explicando a decisão com FATOS CONCRETOS
- pontos_criticos: lista de pontos que REALMENTE importam, com DATAS e VALORES quando disponíveis
- historico_relevante: eventos específicos do histórico que influenciaram a decisão (com datas)
- opiniao_analista: sua opinião pessoal como analista experiente, sem filtros
- recomendacao: ação específica e imediata

Seja IMPLACÁVEL com a verdade. O usuário prefere ouvir uma verdade dura do que uma mentira confortável.`;

    const response = await base44.integrations.Core.InvokeLLM({
      prompt,
      response_json_schema: {
        type: "object",
        properties: {
          veredito: { type: "string", enum: ["OPERAR", "NÃO OPERAR", "OPERAR COM CAUTELA"] },
          score_risco: { type: "number" },
          sintese: { type: "string" },
          pontos_criticos: { type: "array", items: { type: "string" } },
          historico_relevante: { type: "array", items: { type: "string" } },
          opiniao_analista: { type: "string" },
          recomendacao: { type: "string" }
        },
        required: ["veredito", "score_risco", "sintese", "pontos_criticos", "recomendacao"]
      }
    });

    return response;
  };

  const consultar = async () => {
    // Verificar se tem entidade selecionada ou CNPJ digitado
    if (!entidadeSelecionada && limparCNPJ(cnpj).length < 11) {
      setErro("Selecione uma entidade ou digite um CNPJ válido");
      return;
    }

    setConsultando(true);
    setResultado(null);
    setErro(null);
    setTextoAnimado("");

    await animarTexto("[ INICIANDO CONSULTA... ]");

    try {
      // Buscar dados internos
      await animarTexto("[ ACESSANDO BASE DE DADOS INTERNA... ]");
      const dadosInternos = entidadeSelecionada 
        ? buscarDadosInternos(null, entidadeSelecionada)
        : buscarDadosInternos(limparCNPJ(cnpj));

      // Buscar dados externos via LLM com internet
      await animarTexto("[ CONSULTANDO FONTES EXTERNAS... ]");
      const docParaConsulta = entidadeSelecionada?.documento || cnpj;
      let dadosExternos = {};
      try {
        dadosExternos = await base44.integrations.Core.InvokeLLM({
          prompt: `Busque informações sobre a empresa com CNPJ ${formatarCNPJ(docParaConsulta)}. 
          Retorne: situação cadastral, data de abertura, capital social, natureza jurídica, 
          se há notícias negativas recentes, protestos conhecidos, processos judiciais relevantes, 
          recuperação judicial, falência, ou qualquer informação relevante para análise de crédito.`,
          add_context_from_internet: true,
          response_json_schema: {
            type: "object",
            properties: {
              razao_social: { type: "string" },
              situacao_cadastral: { type: "string" },
              data_abertura: { type: "string" },
              capital_social: { type: "string" },
              natureza_juridica: { type: "string" },
              noticias_negativas: { type: "array", items: { type: "string" } },
              alertas: { type: "array", items: { type: "string" } },
              resumo_risco: { type: "string" }
            }
          }
        });
      } catch (e) {
        dadosExternos = { erro: "Não foi possível consultar fontes externas" };
      }

      // Preparar dados para análise - MUITO MAIS COMPLETO
      await animarTexto("[ PROCESSANDO ANÁLISE... ]");
      
      const dadosParaAnalise = {
        encontrado_no_sistema: !!dadosInternos,
        ...(dadosInternos ? {
          tipo: dadosInternos.tipo,
          nome: dadosInternos.entidade?.nome,
          documento: dadosInternos.entidade?.documento,
          health: dadosInternos.entidade?.health_sacado || dadosInternos.entidade?.health_cedente,
          bloqueado: dadosInternos.entidade?.bloqueado || dadosInternos.entidade?.limite_bloqueado,
          motivo_bloqueio: dadosInternos.entidade?.motivo_bloqueio,
          data_bloqueio: dadosInternos.entidade?.data_bloqueio,
          
          // Métricas financeiras
          total_titulos: dadosInternos.titulos?.length || 0,
          titulos_em_atraso: dadosInternos.titulosEmAtraso?.length || 0,
          titulos_pagos_com_atraso: dadosInternos.titulosPagosComAtraso?.length || 0,
          valor_em_atraso: dadosInternos.valorEmAtraso || 0,
          valor_total_operado: dadosInternos.valorTotal || 0,
          percentual_atraso: dadosInternos.titulos?.length > 0 
            ? ((dadosInternos.titulosEmAtraso?.length || 0) / dadosInternos.titulos.length * 100).toFixed(1)
            : 0,
          taxa_pontualidade: dadosInternos.taxaPontualidade?.toFixed(1) || null,
          
          // Métricas de relacionamento - CRÍTICO
          total_interacoes: dadosInternos.interacoes?.length || 0,
          interacoes_problematicas: dadosInternos.interacoesProblematicas?.length || 0,
          interacoes_positivas: dadosInternos.interacoesPositivas?.length || 0,
          indice_atrito: dadosInternos.entidade?.indice_atrito || 0,
          
          // HISTÓRICO DETALHADO DE INTERAÇÕES - O CORAÇÃO DA ANÁLISE
          historico_relacionamento: dadosInternos.historicoRelacionamento?.map(h => ({
            data: formatarDataBR(h.data),
            tipos: h.tipos?.join(', '),
            clima: h.clima,
            area: h.area,
            resultados: h.resultados?.join(', '),
            impactos: h.impactos?.join(', '),
            observacao: h.observacao,
            foi_critica: h.e_critica,
            foi_positiva: h.e_positiva,
            peso_atrito: h.peso_atrito
          })) || [],
          
          // Alertas e notas
          alertas_ativos: dadosInternos.alertasAtivos?.map(a => ({
            tipo: a.tipo,
            prioridade: a.prioridade,
            descricao: a.descricao,
            acao_sugerida: a.acao_sugerida
          })) || [],
          
          notas_importantes: dadosInternos.notasImportantes?.map(n => ({
            tipo: n.tipo_nota,
            conteudo: n.conteudo,
            data: formatarDataBR(n.created_date)
          })) || [],
          
          // Serasa
          serasa: dadosInternos.serasa ? {
            score: dadosInternos.serasa.score_serasa,
            classificacao_risco: dadosInternos.serasa.classificacao_risco,
            protestos: dadosInternos.serasa.protestos,
            valor_protestos: dadosInternos.serasa.valor_protestos,
            pendencias: dadosInternos.serasa.pendencias_financeiras,
            valor_pendencias: dadosInternos.serasa.valor_pendencias,
            acoes_judiciais: dadosInternos.serasa.acoes_judiciais,
            data_consulta: formatarDataBR(dadosInternos.serasa.data_consulta),
            status_analise: dadosInternos.serasa.status_analise,
          } : null,
          
          // Específico de Cedente
          ...(dadosInternos.tipo === 'Cedente' ? {
            arquetipo: dadosInternos.entidade?.arquetipo_sugerido,
            sacados_total: dadosInternos.sacados?.length || 0,
            sacados_criticos: dadosInternos.sacadosCriticos?.length || 0,
            sacados_bloqueados: dadosInternos.sacadosBloqueados?.length || 0,
            sacados_com_problemas: dadosInternos.sacadosComProblemas?.length || 0,
            limite_credito: dadosInternos.entidade?.limite_credito,
            valor_em_aberto: dadosInternos.entidade?.valor_em_aberto,
            percentual_limite_utilizado: dadosInternos.entidade?.percentual_limite_utilizado,
            media_indice_atrito: dadosInternos.entidade?.media_indice_atrito,
            gestor_responsavel: dadosInternos.entidade?.gestor_responsavel,
            status_atividade: dadosInternos.entidade?.status_atividade,
          } : {}),
          
          // Específico de Sacado
          ...(dadosInternos.tipo === 'Sacado' ? {
            cedente_vinculado: dadosInternos.cedente?.nome,
            cedente_health: dadosInternos.cedente?.health_cedente,
            parcelas_total: dadosInternos.parcelas?.length || 0,
            parcelas_atrasadas: dadosInternos.parcelasAtrasadas?.length || 0,
            engajamento: dadosInternos.entidade?.engajamento,
            categoria_relacionamento: dadosInternos.entidade?.categoria_relacionamento,
          } : {}),
        } : {}),
        dados_externos: dadosExternos
      };

      // Gerar análise final
      await animarTexto("[ GERANDO VEREDITO... ]");
      const analise = await gerarAnalise(dadosParaAnalise, dadosExternos);

      setResultado({
        dadosInternos,
        dadosExternos,
        analise,
        timestamp: new Date().toISOString()
      });

      await animarTexto("[ ANÁLISE CONCLUÍDA ]");

    } catch (error) {
      console.error(error);
      setErro("Falha na consulta. Tente novamente.");
      await animarTexto("[ ERRO NA CONSULTA ]");
    }

    setConsultando(false);
  };

  const handleKeyPress = (e) => {
    if (e.key === 'Enter' && !consultando) {
      consultar();
    }
  };

  const getVereditoStyle = (veredito) => {
    switch (veredito) {
      case 'OPERAR':
        return 'text-green-400 border-green-500';
      case 'NÃO OPERAR':
        return 'text-red-500 border-red-500';
      case 'OPERAR COM CAUTELA':
        return 'text-yellow-400 border-yellow-500';
      default:
        return 'text-green-400 border-green-500';
    }
  };

  return (
    <div className="min-h-screen bg-black text-green-400 font-mono p-4 md:p-8">
      {/* Efeito de scan lines */}
      <div className="fixed inset-0 pointer-events-none opacity-10">
        <div className="h-full w-full" style={{
          backgroundImage: 'repeating-linear-gradient(0deg, transparent, transparent 2px, rgba(0,255,0,0.03) 2px, rgba(0,255,0,0.03) 4px)'
        }} />
      </div>

      <div className="relative z-10 max-w-4xl mx-auto">
        {/* Header minimalista */}
        <div className="text-center mb-16 mt-8">
          <h1 className="text-2xl tracking-[0.5em] text-green-500 mb-2">ORÁCULO</h1>
          <p className="text-xs text-green-700 tracking-wider">SISTEMA DE ANÁLISE DE CRÉDITO v1.0</p>
        </div>

        {/* Input área */}
        {!resultado && (
          <div className="flex flex-col items-center justify-center" style={{ minHeight: '50vh' }}>
            <div className="w-full max-w-lg">
              {/* Toggle de modo */}
              <div className="flex gap-4 mb-6 justify-center">
                <button
                  onClick={() => { setModoSelecao('lista'); setEntidadeSelecionada(null); setCnpj(''); }}
                  className={`text-xs tracking-wider px-4 py-2 border transition-all ${
                    modoSelecao === 'lista' 
                      ? 'border-green-500 text-green-400 bg-green-900/20' 
                      : 'border-green-900 text-green-700 hover:border-green-700'
                  }`}
                >
                  SELECIONAR DA BASE
                </button>
                <button
                  onClick={() => { setModoSelecao('manual'); setEntidadeSelecionada(null); }}
                  className={`text-xs tracking-wider px-4 py-2 border transition-all ${
                    modoSelecao === 'manual' 
                      ? 'border-green-500 text-green-400 bg-green-900/20' 
                      : 'border-green-900 text-green-700 hover:border-green-700'
                  }`}
                >
                  DIGITAR CNPJ
                </button>
              </div>

              {/* Modo Lista */}
              {modoSelecao === 'lista' && (
                <div className="relative">
                  <label className="block text-xs text-green-700 mb-2 tracking-wider">
                    {">"} SELECIONE CEDENTE OU SACADO
                  </label>
                  
                  <button
                    onClick={() => setMostrarLista(!mostrarLista)}
                    disabled={consultando}
                    className="w-full bg-transparent border border-green-900 text-left p-4 focus:outline-none focus:border-green-500 flex items-center justify-between"
                  >
                    <span className={entidadeSelecionada ? 'text-green-400' : 'text-green-900'}>
                      {entidadeSelecionada ? entidadeSelecionada.label : 'Clique para selecionar...'}
                    </span>
                    <ChevronDown className={`w-5 h-5 text-green-700 transition-transform ${mostrarLista ? 'rotate-180' : ''}`} />
                  </button>

                  {mostrarLista && (
                    <div className="absolute z-20 w-full mt-1 bg-black border border-green-900 max-h-80 overflow-hidden">
                      <input
                        type="text"
                        value={filtroLista}
                        onChange={(e) => setFiltroLista(e.target.value)}
                        placeholder="Filtrar por nome ou CNPJ..."
                        className="w-full bg-transparent border-b border-green-900 text-green-400 p-3 text-sm focus:outline-none placeholder-green-900"
                        autoFocus
                      />
                      <div className="max-h-60 overflow-y-auto">
                        {listaEntidades.length > 0 ? (
                          listaEntidades.map((ent) => (
                            <button
                              key={`${ent.tipo}-${ent.id}`}
                              onClick={() => {
                                setEntidadeSelecionada(ent);
                                setMostrarLista(false);
                                setFiltroLista('');
                              }}
                              className="w-full text-left p-3 hover:bg-green-900/30 border-b border-green-900/30 transition-all"
                            >
                              <p className="text-green-400 text-sm">{ent.nome}</p>
                              <p className="text-green-700 text-xs">
                                {ent.tipo} • {formatarCNPJ(ent.documento) || 'Sem documento'} 
                                {ent.tipo === 'Sacado' && ent.cedente_nome && ` • ${ent.cedente_nome}`}
                              </p>
                              <p className={`text-xs mt-1 ${
                                (ent.health_sacado || ent.health_cedente) === 'Crítico' ? 'text-red-500' :
                                (ent.health_sacado || ent.health_cedente) === 'Atenção' ? 'text-yellow-400' : 'text-green-600'
                              }`}>
                                Health: {ent.health_sacado || ent.health_cedente || 'Não calculado'}
                                {ent.bloqueado && ' • ⚠ BLOQUEADO'}
                              </p>
                            </button>
                          ))
                        ) : (
                          <p className="text-green-900 text-sm p-3">Nenhuma entidade encontrada</p>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* Modo Manual */}
              {modoSelecao === 'manual' && (
                <>
                  <label className="block text-xs text-green-700 mb-2 tracking-wider">
                    {">"} INSIRA O CNPJ
                  </label>
                  <div className="relative">
                    <input
                      type="text"
                      value={cnpj}
                      onChange={(e) => setCnpj(formatarCNPJ(e.target.value))}
                      onKeyPress={handleKeyPress}
                      placeholder="00.000.000/0000-00"
                      disabled={consultando}
                      className="w-full bg-transparent border border-green-900 text-green-400 p-4 text-lg tracking-wider focus:outline-none focus:border-green-500 placeholder-green-900"
                      maxLength={18}
                    />
                    {mostrarCursor && !cnpj && (
                      <span className="absolute left-4 top-1/2 -translate-y-1/2 text-green-500 animate-pulse">_</span>
                    )}
                  </div>
                </>
              )}
              
              {erro && (
                <p className="text-red-500 text-xs mt-2">{erro}</p>
              )}

              <button
                onClick={consultar}
                disabled={consultando || (modoSelecao === 'manual' && cnpj.length < 14) || (modoSelecao === 'lista' && !entidadeSelecionada)}
                className="w-full mt-4 border border-green-900 text-green-600 p-3 text-sm tracking-wider hover:bg-green-900/20 hover:border-green-500 transition-all disabled:opacity-30 disabled:cursor-not-allowed"
              >
                {consultando ? (
                  <span className="flex items-center justify-center gap-2">
                    <Loader2 className="w-4 h-4 animate-spin" />
                    PROCESSANDO
                  </span>
                ) : (
                  "CONSULTAR ORÁCULO"
                )}
              </button>

              {/* Info */}
              <p className="text-green-900 text-xs mt-4 text-center">
                {listaEntidades.length} entidades na base • Cedentes e Sacados
              </p>

              {/* Disclaimer */}
              <div className="mt-8 border border-green-900/50 p-4 bg-green-950/30">
                <p className="text-yellow-600 text-xs tracking-wider mb-2">⚠ AVISO IMPORTANTE</p>
                <p className="text-green-700 text-xs leading-relaxed">
                  O Oráculo é uma <span className="text-green-500">ferramenta de apoio à decisão de crédito</span>. 
                  A análise é baseada exclusivamente nos dados cadastrados no Synapse e em consultas públicas. 
                  <span className="text-yellow-500"> Nenhuma decisão deve ser tomada sem a análise formal do analista de crédito da mesa de operações.</span>
                </p>
              </div>
            </div>

            {/* Status da consulta */}
            {consultando && (
              <div className="mt-8 text-center">
                <p className="text-green-600 text-sm">{textoAnimado}{mostrarCursor ? '_' : ' '}</p>
              </div>
            )}
          </div>
        )}

        {/* Resultado */}
        {resultado && (
          <div className="space-y-6 animate-fadeIn">
            {/* Veredito Principal */}
            <div className={`border ${getVereditoStyle(resultado.analise.veredito)} p-6 text-center`}>
              <p className="text-xs text-green-700 mb-2">VEREDITO</p>
              <h2 className={`text-4xl font-bold tracking-wider ${getVereditoStyle(resultado.analise.veredito)}`}>
                {resultado.analise.veredito}
              </h2>
            </div>

            {/* Score de Risco */}
            <div className="border border-green-900 p-4">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs text-green-700">SCORE DE RISCO</span>
                <span className={`text-2xl font-bold ${
                  resultado.analise.score_risco > 70 ? 'text-red-500' :
                  resultado.analise.score_risco > 40 ? 'text-yellow-400' : 'text-green-400'
                }`}>
                  {resultado.analise.score_risco}/100
                </span>
              </div>
              <div className="h-2 bg-green-900/30 rounded">
                <div 
                  className={`h-full transition-all duration-1000 ${
                    resultado.analise.score_risco > 70 ? 'bg-red-500' :
                    resultado.analise.score_risco > 40 ? 'bg-yellow-400' : 'bg-green-500'
                  }`}
                  style={{ width: `${resultado.analise.score_risco}%` }}
                />
              </div>
            </div>

            {/* Síntese */}
            <div className="border border-green-900 p-4">
              <p className="text-xs text-green-700 mb-2">SÍNTESE</p>
              <p className="text-green-400 leading-relaxed">{resultado.analise.sintese}</p>
            </div>

            {/* Dados do Sistema */}
            {resultado.dadosInternos && (
              <div className="border border-green-900 p-4">
                <p className="text-xs text-green-700 mb-3">DADOS INTERNOS [{resultado.dadosInternos.tipo.toUpperCase()}]</p>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                  <div>
                    <p className="text-green-700 text-xs">NOME</p>
                    <p className="text-green-400">{resultado.dadosInternos.entidade?.nome || '-'}</p>
                  </div>
                  <div>
                    <p className="text-green-700 text-xs">HEALTH</p>
                    <p className={`${
                      (resultado.dadosInternos.entidade?.health_sacado || resultado.dadosInternos.entidade?.health_cedente) === 'Crítico' ? 'text-red-500' :
                      (resultado.dadosInternos.entidade?.health_sacado || resultado.dadosInternos.entidade?.health_cedente) === 'Atenção' ? 'text-yellow-400' : 'text-green-400'
                    }`}>
                      {resultado.dadosInternos.entidade?.health_sacado || resultado.dadosInternos.entidade?.health_cedente || '-'}
                    </p>
                  </div>
                  <div>
                    <p className="text-green-700 text-xs">TÍTULOS EM ATRASO</p>
                    <p className={resultado.dadosInternos.titulosEmAtraso?.length > 0 ? 'text-red-500' : 'text-green-400'}>
                      {resultado.dadosInternos.titulosEmAtraso?.length || 0} / {resultado.dadosInternos.titulos?.length || 0}
                    </p>
                  </div>
                  <div>
                    <p className="text-green-700 text-xs">VALOR EM ATRASO</p>
                    <p className={resultado.dadosInternos.valorEmAtraso > 0 ? 'text-red-500' : 'text-green-400'}>
                      {formatarValor(resultado.dadosInternos.valorEmAtraso || 0)}
                    </p>
                  </div>
                  {resultado.dadosInternos.entidade?.bloqueado && (
                    <div className="col-span-2">
                      <p className="text-red-500 text-xs">⚠ ENTIDADE BLOQUEADA</p>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Dados Externos */}
            {resultado.dadosExternos && !resultado.dadosExternos.erro && (
              <div className="border border-green-900 p-4">
                <p className="text-xs text-green-700 mb-3">DADOS EXTERNOS</p>
                <div className="grid grid-cols-2 gap-4 text-sm">
                  <div>
                    <p className="text-green-700 text-xs">RAZÃO SOCIAL</p>
                    <p className="text-green-400">{resultado.dadosExternos.razao_social || '-'}</p>
                  </div>
                  <div>
                    <p className="text-green-700 text-xs">SITUAÇÃO</p>
                    <p className={resultado.dadosExternos.situacao_cadastral?.toLowerCase().includes('ativa') ? 'text-green-400' : 'text-red-500'}>
                      {resultado.dadosExternos.situacao_cadastral || '-'}
                    </p>
                  </div>
                </div>
                {resultado.dadosExternos.alertas?.length > 0 && (
                  <div className="mt-3 pt-3 border-t border-green-900/50">
                    <p className="text-xs text-red-500 mb-2">ALERTAS EXTERNOS</p>
                    {resultado.dadosExternos.alertas.map((alerta, i) => (
                      <p key={i} className="text-red-400 text-sm">• {alerta}</p>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* Pontos Críticos */}
            {resultado.analise.pontos_criticos?.length > 0 && (
              <div className="border border-green-900 p-4">
                <p className="text-xs text-green-700 mb-3">PONTOS CRÍTICOS</p>
                <div className="space-y-2">
                  {resultado.analise.pontos_criticos.map((ponto, i) => (
                    <p key={i} className="text-green-400 text-sm flex items-start gap-2">
                      <span className="text-green-700">[{String(i + 1).padStart(2, '0')}]</span>
                      {ponto}
                    </p>
                  ))}
                </div>
              </div>
            )}

            {/* Histórico Relevante */}
            {resultado.analise.historico_relevante?.length > 0 && (
              <div className="border border-yellow-900 p-4">
                <p className="text-xs text-yellow-600 mb-3">HISTÓRICO RELEVANTE</p>
                <div className="space-y-2">
                  {resultado.analise.historico_relevante.map((evento, i) => (
                    <p key={i} className="text-yellow-400 text-sm flex items-start gap-2">
                      <span className="text-yellow-700">•</span>
                      {evento}
                    </p>
                  ))}
                </div>
              </div>
            )}

            {/* Opinião do Analista */}
            {resultado.analise.opiniao_analista && (
              <div className="border border-cyan-900 p-4 bg-cyan-900/10">
                <p className="text-xs text-cyan-600 mb-2">OPINIÃO DO ANALISTA</p>
                <p className="text-cyan-300 leading-relaxed italic">"{resultado.analise.opiniao_analista}"</p>
              </div>
            )}

            {/* Recomendação */}
            <div className="border border-green-500 p-4 bg-green-900/10">
              <p className="text-xs text-green-500 mb-2">RECOMENDAÇÃO</p>
              <p className="text-green-300 leading-relaxed">{resultado.analise.recomendacao}</p>
            </div>

            {/* Disclaimer do resultado */}
            <div className="border border-yellow-900/50 p-4 bg-yellow-950/20">
              <p className="text-yellow-600 text-xs tracking-wider mb-2">⚠ FERRAMENTA DE APOIO</p>
              <p className="text-yellow-700 text-xs leading-relaxed">
                Esta análise é baseada exclusivamente nos dados cadastrados no Synapse e consultas públicas. 
                <span className="text-yellow-500"> A decisão final deve ser validada pelo analista de crédito da mesa de operações.</span>
              </p>
            </div>

            {/* Nova consulta */}
            <button
              onClick={() => {
                setResultado(null);
                setCnpj("");
                setEntidadeSelecionada(null);
                setTextoAnimado("");
              }}
              className="w-full border border-green-900 text-green-600 p-3 text-sm tracking-wider hover:bg-green-900/20 hover:border-green-500 transition-all"
            >
              NOVA CONSULTA
            </button>

            {/* Timestamp */}
            <p className="text-center text-green-900 text-xs">
              Consulta realizada em {new Date(resultado.timestamp).toLocaleString('pt-BR')}
            </p>
          </div>
        )}
      </div>
    </div>
  );
}