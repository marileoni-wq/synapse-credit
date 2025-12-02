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

  const buscarDadosInternos = (documento) => {
    const docLimpo = limparCNPJ(documento);
    
    // Buscar como cedente
    const cedente = cedentes.find(c => limparCNPJ(c.documento) === docLimpo);
    if (cedente) {
      const titulosCedente = titulos.filter(t => t.cedente_id === cedente.id);
      const sacadosCedente = sacados.filter(s => s.cedente_id === cedente.id);
      const interacoesCedente = interacoes.filter(i => i.cedente_id === cedente.id);
      const serasaCedente = dadosSerasa.find(d => d.entidade_id === cedente.id && d.tipo_entidade === 'Cedente');
      
      const titulosEmAtraso = titulosCedente.filter(t => t.status === 'Em Atraso');
      const titulosPagos = titulosCedente.filter(t => t.status === 'Pago');
      const valorEmAtraso = titulosEmAtraso.reduce((sum, t) => sum + (t.valor_nominal || 0), 0);
      const valorTotal = titulosCedente.reduce((sum, t) => sum + (t.valor_nominal || 0), 0);
      
      const interacoesConflito = interacoesCedente.filter(i => 
        i.tipos_interacao?.some(t => t.includes('Conflito') || t.includes('Reclamação'))
      );

      return {
        tipo: 'Cedente',
        entidade: cedente,
        titulos: titulosCedente,
        titulosEmAtraso,
        titulosPagos,
        valorEmAtraso,
        valorTotal,
        sacados: sacadosCedente,
        sacadosCriticos: sacadosCedente.filter(s => s.health_sacado === 'Crítico'),
        interacoes: interacoesCedente,
        interacoesConflito,
        serasa: serasaCedente,
      };
    }

    // Buscar como sacado
    const sacado = sacados.find(s => limparCNPJ(s.documento) === docLimpo);
    if (sacado) {
      const titulosSacado = titulos.filter(t => t.sacado_id === sacado.id);
      const interacoesSacado = interacoes.filter(i => i.sacado_id === sacado.id);
      const serasaSacado = dadosSerasa.find(d => d.entidade_id === sacado.id && d.tipo_entidade === 'Sacado');
      const cedenteVinculado = cedentes.find(c => c.id === sacado.cedente_id);
      
      const titulosEmAtraso = titulosSacado.filter(t => t.status === 'Em Atraso');
      const titulosPagos = titulosSacado.filter(t => t.status === 'Pago');
      const valorEmAtraso = titulosEmAtraso.reduce((sum, t) => sum + (t.valor_nominal || 0), 0);
      
      const parcelasSacado = parcelas.filter(p => 
        titulosSacado.some(t => t.id === p.titulo_id)
      );
      const parcelasAtrasadas = parcelasSacado.filter(p => p.status === 'Em Atraso');

      return {
        tipo: 'Sacado',
        entidade: sacado,
        cedente: cedenteVinculado,
        titulos: titulosSacado,
        titulosEmAtraso,
        titulosPagos,
        valorEmAtraso,
        parcelas: parcelasSacado,
        parcelasAtrasadas,
        interacoes: interacoesSacado,
        serasa: serasaSacado,
      };
    }

    return null;
  };

  const gerarAnalise = async (dadosInternos, dadosExternos) => {
    const prompt = `Você é o ORÁCULO - um sistema de análise de crédito cirúrgico e direto.
Analise os dados abaixo e responda de forma OBJETIVA se devo ou não operar com esta entidade.

DADOS INTERNOS DO SISTEMA:
${JSON.stringify(dadosInternos, null, 2)}

DADOS EXTERNOS (CNPJ):
${JSON.stringify(dadosExternos, null, 2)}

Responda no seguinte formato EXATO (sem markdown, texto puro):

VEREDITO: [OPERAR / NÃO OPERAR / OPERAR COM CAUTELA]

SCORE DE RISCO: [0-100] (0 = sem risco, 100 = risco máximo)

SÍNTESE: [máximo 2 linhas explicando a decisão]

PONTOS CRÍTICOS:
- [liste apenas os pontos que realmente importam, máximo 5]

RECOMENDAÇÃO: [ação específica e direta]

Seja cirúrgico. Sem floreios. Apenas verdade.`;

    const response = await base44.integrations.Core.InvokeLLM({
      prompt,
      response_json_schema: {
        type: "object",
        properties: {
          veredito: { type: "string", enum: ["OPERAR", "NÃO OPERAR", "OPERAR COM CAUTELA"] },
          score_risco: { type: "number" },
          sintese: { type: "string" },
          pontos_criticos: { type: "array", items: { type: "string" } },
          recomendacao: { type: "string" }
        },
        required: ["veredito", "score_risco", "sintese", "pontos_criticos", "recomendacao"]
      }
    });

    return response;
  };

  const consultar = async () => {
    const docLimpo = limparCNPJ(cnpj);
    if (docLimpo.length < 11) {
      setErro("CNPJ/CPF inválido");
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
      const dadosInternos = buscarDadosInternos(docLimpo);

      // Buscar dados externos via LLM com internet
      await animarTexto("[ CONSULTANDO FONTES EXTERNAS... ]");
      let dadosExternos = {};
      try {
        dadosExternos = await base44.integrations.Core.InvokeLLM({
          prompt: `Busque informações sobre a empresa com CNPJ ${formatarCNPJ(docLimpo)}. 
          Retorne: situação cadastral, data de abertura, capital social, natureza jurídica, 
          se há notícias negativas recentes, protestos conhecidos, processos judiciais relevantes.`,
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

      // Preparar dados para análise
      await animarTexto("[ PROCESSANDO ANÁLISE... ]");
      
      const dadosParaAnalise = {
        encontrado_no_sistema: !!dadosInternos,
        ...(dadosInternos ? {
          tipo: dadosInternos.tipo,
          nome: dadosInternos.entidade?.nome,
          health: dadosInternos.entidade?.health_sacado || dadosInternos.entidade?.health_cedente,
          bloqueado: dadosInternos.entidade?.bloqueado || dadosInternos.entidade?.limite_bloqueado,
          total_titulos: dadosInternos.titulos?.length || 0,
          titulos_em_atraso: dadosInternos.titulosEmAtraso?.length || 0,
          valor_em_atraso: dadosInternos.valorEmAtraso || 0,
          percentual_atraso: dadosInternos.titulos?.length > 0 
            ? ((dadosInternos.titulosEmAtraso?.length || 0) / dadosInternos.titulos.length * 100).toFixed(1)
            : 0,
          total_interacoes: dadosInternos.interacoes?.length || 0,
          interacoes_conflito: dadosInternos.interacoesConflito?.length || 0,
          indice_atrito: dadosInternos.entidade?.indice_atrito || 0,
          serasa: dadosInternos.serasa ? {
            score: dadosInternos.serasa.score_serasa,
            protestos: dadosInternos.serasa.protestos,
            valor_protestos: dadosInternos.serasa.valor_protestos,
            pendencias: dadosInternos.serasa.pendencias_financeiras,
          } : null,
          ...(dadosInternos.tipo === 'Cedente' ? {
            sacados_total: dadosInternos.sacados?.length || 0,
            sacados_criticos: dadosInternos.sacadosCriticos?.length || 0,
            limite_credito: dadosInternos.entidade?.limite_credito,
            valor_em_aberto: dadosInternos.entidade?.valor_em_aberto,
          } : {}),
          ...(dadosInternos.tipo === 'Sacado' ? {
            cedente_vinculado: dadosInternos.cedente?.nome,
            parcelas_atrasadas: dadosInternos.parcelasAtrasadas?.length || 0,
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

        {/* Input único */}
        {!resultado && (
          <div className="flex flex-col items-center justify-center" style={{ minHeight: '50vh' }}>
            <div className="w-full max-w-md">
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
              
              {erro && (
                <p className="text-red-500 text-xs mt-2">{erro}</p>
              )}

              <button
                onClick={consultar}
                disabled={consultando || cnpj.length < 14}
                className="w-full mt-4 border border-green-900 text-green-600 p-3 text-sm tracking-wider hover:bg-green-900/20 hover:border-green-500 transition-all disabled:opacity-30 disabled:cursor-not-allowed"
              >
                {consultando ? (
                  <span className="flex items-center justify-center gap-2">
                    <Loader2 className="w-4 h-4 animate-spin" />
                    PROCESSANDO
                  </span>
                ) : (
                  "CONSULTAR"
                )}
              </button>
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

            {/* Recomendação */}
            <div className="border border-green-500 p-4 bg-green-900/10">
              <p className="text-xs text-green-500 mb-2">RECOMENDAÇÃO</p>
              <p className="text-green-300 leading-relaxed">{resultado.analise.recomendacao}</p>
            </div>

            {/* Nova consulta */}
            <button
              onClick={() => {
                setResultado(null);
                setCnpj("");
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