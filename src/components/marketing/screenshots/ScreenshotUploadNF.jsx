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
                <p className="font-semibold text-slate-900">NF-e-35250123456789000190550010000458291234567890.xml</p>
                <p className="text-sm text-slate-500">124 KB • Pronto para processar</p>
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
                  <span className="font-semibold text-slate-900">KINT CO. COMERCIO DE VESTUARIOS LTDA</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-slate-600">CNPJ</span>
                  <span className="font-mono text-slate-900">47.276.333/0001-01</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-slate-600">Endereço</span>
                  <span className="text-slate-900">R. Coelho Neto, 15 - Campinas/SP</span>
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
                  <span className="text-slate-600">Nome</span>
                  <span className="font-semibold text-slate-900">Ingrid Renofio</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-slate-600">CPF</span>
                  <span className="font-mono text-slate-900">430.075.758-50</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-slate-600">Contato</span>
                  <span className="text-slate-900">contato@email.com</span>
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
                  <span className="font-semibold text-slate-900">000015</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-slate-600">Série</span>
                  <span className="text-slate-900">001</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-slate-600">Data Emissão</span>
                  <span className="text-slate-900">15/02/2024</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-slate-600">Valor Total</span>
                  <span className="font-bold text-purple-600 text-lg">R$ 241,20</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-slate-600">Chave de Acesso</span>
                  <span className="font-mono text-xs text-slate-900">35250123456789...567890</span>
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
                <div className="flex justify-between text-sm">
                  <span className="text-slate-700">Blusa Feminina Cotton</span>
                  <span className="font-semibold text-slate-900">R$ 89,90</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-slate-700">Calça Jeans Skinny</span>
                  <span className="font-semibold text-slate-900">R$ 129,90</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-slate-700">Casaco Moletom</span>
                  <span className="font-semibold text-slate-900">R$ 21,40</span>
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