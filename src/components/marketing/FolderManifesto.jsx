import React from "react";
import { AlertTriangle, TrendingDown, Users, FileSpreadsheet, Clock, Brain, Eye, Heart, Target, ArrowRight, CheckCircle, Zap, Shield } from "lucide-react";

export default function FolderManifesto() {
  return (
    <div className="flex flex-col">
      {/* ================================================== */}
      {/* PÁGINA 1 - CAPA (FRENTE) */}
      {/* ================================================== */}
      <div className="bg-white shadow-2xl overflow-hidden" style={{ width: '800px', height: '1131px' }}>
        {/* Imagem de fundo simulada com overlay */}
        <div className="relative h-full bg-gradient-to-br from-slate-900 via-slate-800 to-blue-950">
          {/* Overlay pattern */}
          <div className="absolute inset-0 opacity-10">
            <div className="absolute top-20 left-10 w-32 h-32 border border-white/30 rounded-lg transform rotate-12" />
            <div className="absolute top-40 right-20 w-24 h-24 border border-white/20 rounded-lg transform -rotate-6" />
            <div className="absolute bottom-40 left-1/4 w-40 h-40 border border-white/20 rounded-lg transform rotate-3" />
            <div className="absolute top-1/3 right-1/4 w-28 h-28 border border-red-500/30 rounded-lg" />
          </div>
          
          {/* [IMAGEM 1 AQUI] - Escritório à noite, pessoas cansadas olhando telas com gráficos vermelhos */}
          <div className="absolute inset-0 flex items-center justify-center opacity-20">
            <div className="text-center text-white/50 border-2 border-dashed border-white/30 p-8 rounded-xl">
              <p className="text-sm">[IMAGEM 1 - CAPA]</p>
              <p className="text-xs mt-2">Escritório à noite, tensão silenciosa</p>
            </div>
          </div>

          {/* Conteúdo da Capa */}
          <div className="relative z-10 h-full flex flex-col justify-between p-12">
            {/* Topo - Alerta */}
            <div>
              <div className="inline-flex items-center gap-2 bg-amber-500/20 border border-amber-500/40 text-amber-400 px-4 py-2 rounded-full text-sm font-medium mb-8">
                <AlertTriangle className="w-4 h-4" />
                Manifesto pelo Crédito Estruturado
              </div>
            </div>

            {/* Centro - Título Principal */}
            <div className="flex-1 flex flex-col justify-center">
              <h1 className="text-6xl font-black text-white leading-tight mb-6">
                A Crise<br />
                <span className="text-amber-400">Silenciosa</span><br />
                das Securitizadoras<br />
                no Brasil
              </h1>
              
              <p className="text-xl text-slate-300 max-w-lg leading-relaxed mb-8">
                Você confiaria bilhões em crédito <span className="text-amber-400 font-semibold">voando às cegas</span>? 
                A assimetria de informação esconde riscos que afetam toda a cadeia — 
                de investidores a PMEs que dependem desse crédito para sobreviver.
              </p>

              <div className="flex items-center gap-4">
                <div className="w-16 h-1 bg-amber-500" />
                <p className="text-slate-400 text-sm uppercase tracking-wider">
                  Um chamado à consciência do mercado
                </p>
              </div>
            </div>

            {/* Rodapé */}
            <div className="flex items-end justify-between">
              <div className="text-slate-500 text-sm">
                <p>Securitizadoras • FIDCs • Fundos de Crédito</p>
              </div>
              <div className="text-right">
                <p className="text-slate-400 text-sm">Dados são o novo lastro.</p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Separador de página */}
      <div className="h-8 bg-slate-200 flex items-center justify-center">
        <span className="text-slate-500 text-xs">— Página 2: Interna Esquerda —</span>
      </div>

      {/* ================================================== */}
      {/* PÁGINA 2 - INTERNA 1 (PROBLEMA) */}
      {/* ================================================== */}
      <div className="bg-white shadow-2xl overflow-hidden" style={{ width: '800px', height: '1131px' }}>
        <div className="h-full flex flex-col">
          {/* Header */}
          <div className="bg-slate-900 text-white p-8">
            <p className="text-amber-400 text-sm font-semibold uppercase tracking-wider mb-2">A verdade que ninguém conta</p>
            <h2 className="text-4xl font-black">O que ninguém fala sobre as securitizadoras</h2>
          </div>

          {/* Imagem área */}
          {/* [IMAGEM 2 AQUI] - Sala de reunião com laptops, gráficos desconexos, desorganização */}
          <div className="bg-slate-100 p-4 flex items-center justify-center" style={{ height: '200px' }}>
            <div className="text-center text-slate-400 border-2 border-dashed border-slate-300 p-6 rounded-xl">
              <p className="text-sm font-medium">[IMAGEM 2 - APAGÃO DE DADOS]</p>
              <p className="text-xs mt-1">Sala de reunião, múltiplas telas desconectadas, confusão informacional</p>
            </div>
          </div>

          {/* Conteúdo */}
          <div className="flex-1 p-8">
            <p className="text-slate-700 text-lg leading-relaxed mb-6">
              O discurso oficial é que está "tudo sob controle". A realidade? 
              <span className="font-semibold text-slate-900"> Milhões em recebíveis sendo geridos com ferramentas 
              que não conversam entre si, processos manuais que dependem da memória de quem os criou, 
              e riscos que só aparecem quando já é tarde demais.</span>
            </p>

            <h3 className="text-xl font-bold text-slate-900 mb-4 flex items-center gap-2">
              <AlertTriangle className="w-5 h-5 text-amber-500" />
              Os problemas que ninguém quer admitir:
            </h3>

            <div className="space-y-4 mb-8">
              {[
                {
                  icon: FileSpreadsheet,
                  titulo: "Planilhas como sistema operacional",
                  desc: "Carteiras de milhões controladas em Excel, com versões conflitantes, fórmulas quebradas e zero rastreabilidade. Uma célula errada pode esconder um rombo."
                },
                {
                  icon: Clock,
                  titulo: "Cegueira em tempo real",
                  desc: "Demora dias (ou semanas) para enxergar que um cedente mudou de perfil, que a inadimplência subiu ou que a concentração de risco ultrapassou o aceitável."
                },
                {
                  icon: TrendingDown,
                  titulo: "Dados fragmentados em silos",
                  desc: "NFe num lugar, cobrança em outro, bureau em planilha separada, e-mails com alertas que ninguém lê. A visão integrada simplesmente não existe."
                },
                {
                  icon: AlertTriangle,
                  titulo: "Gestão de bombeiro",
                  desc: "Só age quando explode: quebra de cedente, aumento abrupto de atrasos, perda de lastro. O modo é sempre reativo, nunca preventivo."
                },
                {
                  icon: Users,
                  titulo: "Conhecimento nas pessoas, não nos sistemas",
                  desc: "Se o analista sênior sai, metade da inteligência da carteira vai embora. Nenhuma securitizadora deveria depender da memória de um funcionário."
                },
              ].map((item, idx) => (
                <div key={idx} className="flex gap-4 p-4 bg-slate-50 rounded-xl border-l-4 border-amber-500">
                  <item.icon className="w-6 h-6 text-amber-600 flex-shrink-0 mt-1" />
                  <div>
                    <p className="font-bold text-slate-900">{item.titulo}</p>
                    <p className="text-slate-600 text-sm">{item.desc}</p>
                  </div>
                </div>
              ))}
            </div>

            {/* Box de destaque */}
            <div className="bg-slate-900 text-white p-6 rounded-xl">
              <p className="text-lg font-medium leading-relaxed">
                "Cada planilha mal atualizada esconde uma história que pode quebrar."
              </p>
              <p className="text-slate-400 text-sm mt-3">
                Estudos estimam que <span className="text-amber-400 font-semibold">até 30% das decisões de crédito</span> são 
                tomadas com informações desatualizadas ou incompletas. O custo? Maior inadimplência, 
                spreads mais altos e investidores cada vez mais desconfiados.
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Separador de página */}
      <div className="h-8 bg-slate-200 flex items-center justify-center">
        <span className="text-slate-500 text-xs">— Página 3: Interna Direita —</span>
      </div>

      {/* ================================================== */}
      {/* PÁGINA 3 - INTERNA 2 (CONSEQUÊNCIAS HUMANAS) */}
      {/* ================================================== */}
      <div className="bg-white shadow-2xl overflow-hidden" style={{ width: '800px', height: '1131px' }}>
        <div className="h-full flex flex-col">
          {/* Header */}
          <div className="bg-gradient-to-r from-blue-900 to-slate-900 text-white p-8">
            <p className="text-cyan-400 text-sm font-semibold uppercase tracking-wider mb-2">O impacto real</p>
            <h2 className="text-4xl font-black">Não é só sobre números</h2>
          </div>

          {/* Grid de imagens */}
          <div className="grid grid-cols-2 gap-0">
            {/* [IMAGEM 3 AQUI] - Pequeno empresário preocupado */}
            <div className="bg-slate-100 p-4 flex items-center justify-center" style={{ height: '180px' }}>
              <div className="text-center text-slate-400 border-2 border-dashed border-slate-300 p-4 rounded-lg">
                <p className="text-xs font-medium">[IMAGEM 3]</p>
                <p className="text-xs">PME preocupada</p>
              </div>
            </div>
            {/* [IMAGEM 4 AQUI] - Time sobrecarregado */}
            <div className="bg-slate-200 p-4 flex items-center justify-center" style={{ height: '180px' }}>
              <div className="text-center text-slate-400 border-2 border-dashed border-slate-300 p-4 rounded-lg">
                <p className="text-xs font-medium">[IMAGEM 4]</p>
                <p className="text-xs">Time sobrecarregado</p>
              </div>
            </div>
          </div>

          {/* Conteúdo */}
          <div className="flex-1 p-8">
            <p className="text-slate-700 text-lg leading-relaxed mb-6">
              Por trás de cada ponto percentual de inadimplência, há histórias reais. 
              <span className="font-semibold text-slate-900"> A má gestão de risco não fica contida nos balanços — 
              ela transborda para toda a cadeia econômica.</span>
            </p>

            <div className="grid grid-cols-2 gap-6 mb-8">
              <div className="space-y-4">
                <h3 className="font-bold text-slate-900 flex items-center gap-2">
                  <Heart className="w-5 h-5 text-red-500" />
                  O lado humano
                </h3>
                
                <div className="space-y-3">
                  <div className="p-3 bg-red-50 rounded-lg border-l-3 border-red-400">
                    <p className="text-sm text-slate-700">
                      <span className="font-semibold">PMEs sufocadas:</span> Empresas que não conseguem alongar dívida 
                      a tempo porque a securitizadora demorou a perceber a oportunidade — ou o risco.
                    </p>
                  </div>
                  <div className="p-3 bg-red-50 rounded-lg border-l-3 border-red-400">
                    <p className="text-sm text-slate-700">
                      <span className="font-semibold">Efeito dominó:</span> Quando um cedente colapsa sem aviso, 
                      cadeias inteiras de fornecedores são arrastadas junto.
                    </p>
                  </div>
                  <div className="p-3 bg-red-50 rounded-lg border-l-3 border-red-400">
                    <p className="text-sm text-slate-700">
                      <span className="font-semibold">Times esgotados:</span> Analistas vivendo em ciclos infinitos 
                      de "apagar incêndio", adoecendo física e mentalmente.
                    </p>
                  </div>
                </div>
              </div>

              <div className="space-y-4">
                <h3 className="font-bold text-slate-900 flex items-center gap-2">
                  <Target className="w-5 h-5 text-blue-500" />
                  O custo sistêmico
                </h3>
                
                <div className="space-y-3">
                  <div className="p-3 bg-blue-50 rounded-lg border-l-3 border-blue-400">
                    <p className="text-sm text-slate-700">
                      <span className="font-semibold">Custo de captação:</span> Investidores exigem spreads maiores 
                      quando não confiam na gestão de risco.
                    </p>
                  </div>
                  <div className="p-3 bg-blue-50 rounded-lg border-l-3 border-blue-400">
                    <p className="text-sm text-slate-700">
                      <span className="font-semibold">Reputação:</span> Uma crise de crédito mal gerida 
                      pode destruir décadas de relacionamento com o mercado.
                    </p>
                  </div>
                  <div className="p-3 bg-blue-50 rounded-lg border-l-3 border-blue-400">
                    <p className="text-sm text-slate-700">
                      <span className="font-semibold">Economia real:</span> Crédito mais caro e escasso 
                      significa menos empresas crescendo, menos empregos, menos desenvolvimento.
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {/* Manifesto */}
            <div className="bg-gradient-to-r from-slate-900 to-blue-900 text-white p-6 rounded-xl mb-6">
              <h3 className="text-xl font-bold mb-4 text-cyan-400">A causa que nos move</h3>
              <p className="text-lg leading-relaxed mb-4">
                Securitizadora não é — ou não deveria ser — apenas uma "máquina de empacotar recebíveis". 
                É um <span className="text-amber-400 font-semibold">ponto de equilíbrio entre mercado de capitais e economia real</span>.
              </p>
              <p className="text-slate-300">
                Acreditamos em um crédito estruturado mais justo, responsável e baseado em dados. 
                Onde a inteligência de risco não seja privilégio de poucos, mas ferramenta de todos 
                que querem fazer a coisa certa.
              </p>
            </div>

            {/* Frases de impacto */}
            <div className="grid grid-cols-2 gap-4">
              <div className="p-4 bg-amber-50 rounded-xl border border-amber-200">
                <p className="text-amber-900 font-semibold text-sm italic">
                  "Quando uma securitizadora decide enxergar melhor, toda uma cadeia de empresas respira junto."
                </p>
              </div>
              <div className="p-4 bg-slate-100 rounded-xl border border-slate-200">
                <p className="text-slate-700 font-semibold text-sm italic">
                  "Governança de dados é responsabilidade social, não só compliance."
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Separador de página */}
      <div className="h-8 bg-slate-200 flex items-center justify-center">
        <span className="text-slate-500 text-xs">— Página 4: Verso —</span>
      </div>

      {/* ================================================== */}
      {/* PÁGINA 4 - VERSO (CHAMADO À AÇÃO) */}
      {/* ================================================== */}
      <div className="bg-white shadow-2xl overflow-hidden" style={{ width: '800px', height: '1131px' }}>
        <div className="h-full flex flex-col">
          {/* Header com imagem */}
          {/* [IMAGEM 5 AQUI] - Sala de monitoramento moderna, dashboards organizados */}
          <div className="relative bg-gradient-to-br from-cyan-900 to-slate-900" style={{ height: '280px' }}>
            <div className="absolute inset-0 flex items-center justify-center">
              <div className="text-center text-white/50 border-2 border-dashed border-white/30 p-6 rounded-xl">
                <p className="text-sm">[IMAGEM 5 - VISÃO DE FUTURO]</p>
                <p className="text-xs mt-1">Sala de monitoramento moderna, dashboards claros, equipe tranquila</p>
              </div>
            </div>
            <div className="absolute inset-0 bg-gradient-to-t from-slate-900/90 to-transparent" />
            <div className="absolute bottom-0 left-0 p-8">
              <p className="text-cyan-400 text-sm font-semibold uppercase tracking-wider mb-2">O caminho à frente</p>
              <h2 className="text-4xl font-black text-white">E agora?</h2>
            </div>
          </div>

          {/* Conteúdo */}
          <div className="flex-1 p-8 bg-slate-50">
            <p className="text-slate-700 text-lg leading-relaxed mb-8">
              Não se trata de comprar mais um sistema ou contratar mais gente. 
              <span className="font-semibold text-slate-900"> Trata-se de uma mudança de mentalidade.</span> 
              Um compromisso com a verdade dos dados e com a responsabilidade de quem movimenta 
              bilhões em crédito para a economia brasileira.
            </p>

            <h3 className="text-xl font-bold text-slate-900 mb-6 flex items-center gap-2">
              <Brain className="w-6 h-6 text-cyan-600" />
              Cinco mudanças que precisam acontecer:
            </h3>

            <div className="space-y-4 mb-8">
              {[
                {
                  numero: "01",
                  titulo: "Do reativo ao preditivo",
                  desc: "Parar de correr atrás do prejuízo. Antecipar riscos antes que eles virem crise."
                },
                {
                  numero: "02",
                  titulo: "Dados como ativo estratégico",
                  desc: "Tratar informação da carteira como vantagem competitiva, não obrigação regulatória."
                },
                {
                  numero: "03",
                  titulo: "Visão integrada, tempo real",
                  desc: "Cedentes + sacados + operações + cobranças + bureaus. Tudo junto. Atualizado. Sempre."
                },
                {
                  numero: "04",
                  titulo: "Saúde contínua, não pontual",
                  desc: "Medir a carteira todo dia, não só no comitê mensal quando já é tarde."
                },
                {
                  numero: "05",
                  titulo: "Democratizar a inteligência",
                  desc: "Não só os grandes merecem boa gestão. Toda securitizadora pode — e deve — operar com excelência."
                },
              ].map((item, idx) => (
                <div key={idx} className="flex gap-4 items-start">
                  <span className="text-3xl font-black text-cyan-600">{item.numero}</span>
                  <div className="flex-1 p-4 bg-white rounded-xl shadow-sm">
                    <p className="font-bold text-slate-900">{item.titulo}</p>
                    <p className="text-slate-600 text-sm">{item.desc}</p>
                  </div>
                </div>
              ))}
            </div>

            {/* Box manifesto final */}
            <div className="bg-gradient-to-r from-slate-900 to-cyan-900 text-white p-6 rounded-xl mb-6">
              <p className="text-xl font-bold leading-relaxed text-center">
                "Securitizadoras não podem mais operar no escuro.<br />
                <span className="text-amber-400">Dados são o novo lastro.</span>"
              </p>
            </div>

            {/* Contato */}
            <div className="flex items-center justify-between p-6 bg-white rounded-xl border border-slate-200">
              <div>
                <p className="font-bold text-slate-900 mb-1">Quer fazer parte dessa mudança?</p>
                <p className="text-slate-600 text-sm">Conheça iniciativas e ferramentas para um crédito estruturado mais inteligente.</p>
              </div>
              <div className="text-right">
                <div className="flex items-center gap-4">
                  <div className="w-16 h-16 bg-slate-100 rounded-xl flex items-center justify-center border-2 border-dashed border-slate-300">
                    <p className="text-xs text-slate-400">QR Code</p>
                  </div>
                  <div className="text-sm text-slate-600">
                    <p className="font-semibold text-slate-900">synapsecredit.com.br</p>
                    <p>contato@synapsecredit.com.br</p>
                    <p>(11) 99999-9999</p>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Footer */}
          <div className="bg-slate-900 text-white px-8 py-4 flex items-center justify-between">
            <p className="text-slate-400 text-sm">
              Este é um manifesto. Não uma propaganda. Compartilhe se você acredita em um crédito melhor.
            </p>
            <p className="text-amber-400 text-sm font-semibold">#CréditoComConsciência</p>
          </div>
        </div>
      </div>
    </div>
  );
}