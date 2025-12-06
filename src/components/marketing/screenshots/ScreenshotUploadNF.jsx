import React from "react";
import { Upload, FileText, CheckCircle, Sparkles, Zap } from "lucide-react";

export default function ScreenshotUploadNF() {
  return (
    <div className="bg-gradient-to-br from-slate-50 to-purple-50 p-8" style={{ width: '1400px', height: '900px' }}>
      {/* Header */}
      <div className="mb-6">
        <div className="flex items-center gap-3 mb-2">
          <Sparkles className="w-8 h-8 text-purple-600" />
          <h1 className="text-3xl font-bold text-slate-900">Upload Inteligente de Nota Fiscal</h1>
        </div>
        <p className="text-slate-600">IA extrai automaticamente todos os dados da NF-e em segundos</p>
      </div>

      {/* Process Steps */}
      <div className="flex items-center justify-center gap-4 mb-8">
        <div className="flex items-center gap-2">
          <div className="w-10 h-10 rounded-full bg-purple-600 text-white flex items-center justify-center font-bold">1</div>
          <span className="text-sm font-semibold text-slate-900">Upload do XML</span>
        </div>
        <div className="w-16 h-1 bg-purple-200"></div>
        <div className="flex items-center gap-2">
          <div className="w-10 h-10 rounded-full bg-purple-600 text-white flex items-center justify-center font-bold">2</div>
          <span className="text-sm font-semibold text-slate-900">IA Processa</span>
        </div>
        <div className="w-16 h-1 bg-purple-200"></div>
        <div className="flex items-center gap-2">
          <div className="w-10 h-10 rounded-full bg-purple-600 text-white flex items-center justify-center font-bold">3</div>
          <span className="text-sm font-semibold text-slate-900">Dados Extraídos</span>
        </div>
      </div>

      {/* Main Content - Two Columns */}
      <div className="grid grid-cols-2 gap-6">
        {/* Left: Upload Area */}
        <div className="space-y-4">
          <div className="bg-white rounded-xl p-8 shadow-lg border-2 border-dashed border-purple-300 hover:border-purple-500 transition-colors">
            <div className="text-center">
              <div className="w-20 h-20 bg-purple-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <Upload className="w-10 h-10 text-purple-600" />
              </div>
              <h3 className="text-lg font-bold text-slate-900 mb-2">Arraste o XML da NF-e aqui</h3>
              <p className="text-sm text-slate-600 mb-4">ou clique para selecionar o arquivo</p>
              <button className="bg-gradient-to-r from-purple-600 to-purple-700 text-white px-6 py-3 rounded-lg font-semibold shadow-lg hover:shadow-xl transition-all">
                Selecionar Arquivo
              </button>
            </div>
          </div>

          {/* Example File */}
          <div className="bg-white rounded-xl p-4 shadow border border-slate-200">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 bg-emerald-100 rounded-lg flex items-center justify-center">
                <FileText className="w-6 h-6 text-emerald-600" />
              </div>
              <div className="flex-1">
                <p className="font-semibold text-slate-900">35240247276333000101550010001287651789234567.xml</p>
                <p className="text-sm text-slate-500">142 KB • Processamento concluído ✓</p>
              </div>
              <CheckCircle className="w-6 h-6 text-emerald-500" />
            </div>
          </div>

          {/* Features */}
          <div className="bg-gradient-to-br from-purple-50 to-indigo-50 rounded-xl p-6 border border-purple-200">
            <div className="flex items-center gap-2 mb-4">
              <Zap className="w-5 h-5 text-purple-600" />
              <h4 className="font-bold text-slate-900">Recursos da IA</h4>
            </div>
            <div className="space-y-3">
              <div className="flex items-start gap-2">
                <CheckCircle className="w-5 h-5 text-purple-600 flex-shrink-0 mt-0.5" />
                <span className="text-sm text-slate-700">Extração automática de todos os campos</span>
              </div>
              <div className="flex items-start gap-2">
                <CheckCircle className="w-5 h-5 text-purple-600 flex-shrink-0 mt-0.5" />
                <span className="text-sm text-slate-700">Identificação de emitente e destinatário</span>
              </div>
              <div className="flex items-start gap-2">
                <CheckCircle className="w-5 h-5 text-purple-600 flex-shrink-0 mt-0.5" />
                <span className="text-sm text-slate-700">Validação de CNPJ e dados fiscais</span>
              </div>
              <div className="flex items-start gap-2">
                <CheckCircle className="w-5 h-5 text-purple-600 flex-shrink-0 mt-0.5" />
                <span className="text-sm text-slate-700">Criação automática de título no sistema</span>
              </div>
              <div className="flex items-start gap-2">
                <CheckCircle className="w-5 h-5 text-purple-600 flex-shrink-0 mt-0.5" />
                <span className="text-sm text-slate-700">Vinculação com cedentes e sacados existentes</span>
              </div>
            </div>
          </div>
        </div>

        {/* Right: Extracted Data Preview */}
        <div className="bg-white rounded-xl p-6 shadow-lg border border-slate-200">
          <div className="flex items-center justify-between mb-6">
            <h3 className="text-lg font-bold text-slate-900">Dados Extraídos</h3>
            <span className="text-xs bg-purple-100 text-purple-700 px-3 py-1 rounded-full font-semibold">
              ✨ Processado por IA
            </span>
          </div>

          <div className="space-y-6">
            {/* Emitente */}
            <div>
              <h4 className="text-sm font-semibold text-slate-700 mb-3 flex items-center gap-2">
                <div className="w-2 h-2 bg-blue-500 rounded-full"></div>
                Emitente (Cedente)
              </h4>
              <div className="bg-slate-50 rounded-lg p-4 space-y-2">
                <div className="flex justify-between text-sm">
                  <span className="text-slate-600">Razão Social</span>
                  <span className="font-semibold text-slate-900">DISTRIBUIDORA ALPHA COMERCIO LTDA</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-slate-600">CNPJ</span>
                  <span className="font-mono text-slate-900">12.345.678/0001-90</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-slate-600">Endereço</span>
                  <span className="text-slate-900">Av. Paulista, 1500 - São Paulo/SP</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-slate-600">IE</span>
                  <span className="font-mono text-slate-900">123.456.789.012</span>
                </div>
              </div>
            </div>

            {/* Destinatário */}
            <div>
              <h4 className="text-sm font-semibold text-slate-700 mb-3 flex items-center gap-2">
                <div className="w-2 h-2 bg-emerald-500 rounded-full"></div>
                Destinatário (Sacado)
              </h4>
              <div className="bg-slate-50 rounded-lg p-4 space-y-2">
                <div className="flex justify-between text-sm">
                  <span className="text-slate-600">Razão Social</span>
                  <span className="font-semibold text-slate-900">VAREJO SUL COMERCIO LTDA</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-slate-600">CNPJ</span>
                  <span className="font-mono text-slate-900">98.765.432/0001-10</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-slate-600">Endereço</span>
                  <span className="text-slate-900">R. das Flores, 850 - Porto Alegre/RS</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-slate-600">IE</span>
                  <span className="font-mono text-slate-900">987.654.321.098</span>
                </div>
              </div>
            </div>

            {/* Dados da NF */}
            <div>
              <h4 className="text-sm font-semibold text-slate-700 mb-3 flex items-center gap-2">
                <div className="w-2 h-2 bg-purple-500 rounded-full"></div>
                Informações da NF-e
              </h4>
              <div className="bg-slate-50 rounded-lg p-4 space-y-2">
                <div className="flex justify-between text-sm">
                  <span className="text-slate-600">Número NF-e</span>
                  <span className="font-semibold text-slate-900">012876</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-slate-600">Série</span>
                  <span className="text-slate-900">001</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-slate-600">Data Emissão</span>
                  <span className="text-slate-900">28/11/2024</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-slate-600">Data Vencimento</span>
                  <span className="text-slate-900">28/02/2025</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-slate-600">Valor Total</span>
                  <span className="font-bold text-purple-600 text-lg">R$ 87.450,80</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-slate-600">Chave de Acesso</span>
                  <span className="font-mono text-xs text-slate-900">35241247276333000101550010001287651789234567</span>
                </div>
              </div>
            </div>

            {/* Itens */}
            <div>
              <h4 className="text-sm font-semibold text-slate-700 mb-3 flex items-center gap-2">
                <div className="w-2 h-2 bg-amber-500 rounded-full"></div>
                Principais Itens (3)
              </h4>
              <div className="bg-slate-50 rounded-lg p-4 space-y-2">
                <div className="flex justify-between items-center text-sm border-b border-slate-200 pb-2">
                  <div>
                    <p className="text-slate-700 font-medium">Produto A - Peça Industrial Ref. 4582</p>
                    <p className="text-xs text-slate-500">Qtd: 150 un • Unit: R$ 185,60</p>
                  </div>
                  <span className="font-semibold text-slate-900">R$ 27.840,00</span>
                </div>
                <div className="flex justify-between items-center text-sm border-b border-slate-200 pb-2">
                  <div>
                    <p className="text-slate-700 font-medium">Produto B - Componente Eletrônico X-500</p>
                    <p className="text-xs text-slate-500">Qtd: 320 un • Unit: R$ 124,80</p>
                  </div>
                  <span className="font-semibold text-slate-900">R$ 39.936,00</span>
                </div>
                <div className="flex justify-between items-center text-sm border-b border-slate-200 pb-2">
                  <div>
                    <p className="text-slate-700 font-medium">Produto C - Embalagem Especial Kit 12</p>
                    <p className="text-xs text-slate-500">Qtd: 85 un • Unit: R$ 98,40</p>
                  </div>
                  <span className="font-semibold text-slate-900">R$ 8.364,00</span>
                </div>
                <div className="flex justify-between items-center text-sm pt-2">
                  <div>
                    <p className="text-slate-700 font-medium">Produto D - Acessório Premium Model Z</p>
                    <p className="text-xs text-slate-500">Qtd: 240 un • Unit: R$ 47,10</p>
                  </div>
                  <span className="font-semibold text-slate-900">R$ 11.304,00</span>
                </div>
                <div className="flex justify-between items-center text-sm pt-2 border-t-2 border-purple-200 mt-2">
                  <span className="text-slate-700 font-bold">Subtotal de 795 itens</span>
                  <span className="font-bold text-slate-900">R$ 87.444,00</span>
                </div>
                <div className="flex justify-between items-center text-xs text-slate-500">
                  <span>+ Frete: R$ 6,80</span>
                </div>
              </div>
            </div>
          </div>

          {/* Action Button */}
          <button className="w-full mt-6 bg-gradient-to-r from-purple-600 to-indigo-600 text-white py-3 rounded-lg font-semibold shadow-lg hover:shadow-xl transition-all">
            Confirmar e Criar Título
          </button>
        </div>
      </div>
    </div>
  );
}