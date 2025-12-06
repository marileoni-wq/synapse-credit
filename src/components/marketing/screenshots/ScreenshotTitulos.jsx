import React from "react";
import { FileText, Search, Filter, Calendar } from "lucide-react";

export default function ScreenshotTitulos() {
  const titulos = [
    { numero: "NF-45829", cedente: "Distribuidora Alpha", sacado: "Varejo Sul LTDA", valor: "R$ 125.400", vencimento: "15/03/2025", status: "Aberto", dias: "15", cor: "blue" },
    { numero: "NF-45830", cedente: "Indústria Beta", sacado: "Comércio Norte S/A", valor: "R$ 89.200", vencimento: "10/03/2025", status: "Vencendo", dias: "5", cor: "amber" },
    { numero: "NF-45831", cedente: "Atacado Zeta", sacado: "Distribuidora Oeste", valor: "R$ 210.500", vencimento: "28/02/2025", status: "Pago", dias: "-", cor: "emerald" },
    { numero: "NF-45832", cedente: "Transportes Epsilon", sacado: "Logística Leste LTDA", valor: "R$ 156.800", vencimento: "01/02/2025", status: "Atrasado", dias: "-8", cor: "red" },
    { numero: "NF-45833", cedente: "Comércio Gamma", sacado: "Atacado Centro S/A", valor: "R$ 94.300", vencimento: "20/03/2025", status: "Aberto", dias: "20", cor: "blue" },
    { numero: "NF-45834", cedente: "Serviços Delta", sacado: "Indústria Sul LTDA", valor: "R$ 178.600", vencimento: "25/03/2025", status: "Aberto", dias: "25", cor: "blue" },
    { numero: "NF-45835", cedente: "Indústria Eta", sacado: "Comércio Norte LTDA", valor: "R$ 142.900", vencimento: "08/03/2025", status: "Vencendo", dias: "3", cor: "amber" },
    { numero: "NF-45836", cedente: "Comércio Theta", sacado: "Varejo Oeste S/A", valor: "R$ 67.500", vencimento: "01/03/2025", status: "Pago", dias: "-", cor: "emerald" },
    { numero: "NF-45837", cedente: "Distribuidora Alpha", sacado: "Atacado Leste LTDA", valor: "R$ 198.400", vencimento: "30/03/2025", status: "Aberto", dias: "30", cor: "blue" },
  ];

  return (
    <div className="bg-gradient-to-br from-slate-50 to-slate-100 p-8" style={{ width: '1400px', height: '900px' }}>
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-3xl font-bold text-slate-900">Títulos</h1>
          <p className="text-slate-600">Gestão completa de recebíveis e cobranças</p>
        </div>
        <button className="bg-gradient-to-r from-purple-600 to-purple-700 text-white px-6 py-3 rounded-lg font-semibold shadow-lg hover:shadow-xl transition-all">
          + Cadastrar Título
        </button>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-5 gap-4 mb-6">
        <div className="bg-white rounded-lg p-4 shadow border border-slate-200">
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm text-slate-600">Total Títulos</span>
            <FileText className="w-4 h-4 text-slate-500" />
          </div>
          <p className="text-2xl font-bold text-slate-900">1.847</p>
        </div>
        <div className="bg-blue-50 rounded-lg p-4 shadow border border-blue-200">
          <span className="text-sm text-blue-700">Em Aberto</span>
          <p className="text-2xl font-bold text-blue-700">1.124</p>
        </div>
        <div className="bg-amber-50 rounded-lg p-4 shadow border border-amber-200">
          <span className="text-sm text-amber-700">Vencendo</span>
          <p className="text-2xl font-bold text-amber-700">87</p>
        </div>
        <div className="bg-emerald-50 rounded-lg p-4 shadow border border-emerald-200">
          <span className="text-sm text-emerald-700">Pagos</span>
          <p className="text-2xl font-bold text-emerald-700">612</p>
        </div>
        <div className="bg-red-50 rounded-lg p-4 shadow border border-red-200">
          <span className="text-sm text-red-700">Atrasados</span>
          <p className="text-2xl font-bold text-red-700">24</p>
        </div>
      </div>

      {/* Search and Filters */}
      <div className="bg-white rounded-lg p-4 shadow mb-4 flex items-center gap-4">
        <div className="flex-1 flex items-center gap-2 bg-slate-50 rounded-lg px-4 py-2">
          <Search className="w-5 h-5 text-slate-400" />
          <input 
            type="text" 
            placeholder="Buscar por número, cedente ou sacado..." 
            className="bg-transparent flex-1 outline-none text-slate-700"
            defaultValue=""
          />
        </div>
        <button className="flex items-center gap-2 px-4 py-2 border border-slate-300 rounded-lg hover:bg-slate-50">
          <Filter className="w-4 h-4" />
          Filtros
        </button>
        <button className="flex items-center gap-2 px-4 py-2 border border-slate-300 rounded-lg hover:bg-slate-50">
          <Calendar className="w-4 h-4" />
          Período
        </button>
      </div>

      {/* Table */}
      <div className="bg-white rounded-lg shadow overflow-hidden">
        <table className="w-full">
          <thead className="bg-slate-50 border-b border-slate-200">
            <tr>
              <th className="text-left px-6 py-3 text-sm font-semibold text-slate-700">Número</th>
              <th className="text-left px-6 py-3 text-sm font-semibold text-slate-700">Cedente</th>
              <th className="text-left px-6 py-3 text-sm font-semibold text-slate-700">Sacado</th>
              <th className="text-right px-6 py-3 text-sm font-semibold text-slate-700">Valor</th>
              <th className="text-center px-6 py-3 text-sm font-semibold text-slate-700">Vencimento</th>
              <th className="text-center px-6 py-3 text-sm font-semibold text-slate-700">Status</th>
              <th className="text-center px-6 py-3 text-sm font-semibold text-slate-700">Dias</th>
            </tr>
          </thead>
          <tbody>
            {titulos.map((titulo, idx) => (
              <tr key={idx} className="border-b border-slate-100 hover:bg-slate-50 cursor-pointer">
                <td className="px-6 py-4">
                  <span className="font-semibold text-slate-900">{titulo.numero}</span>
                </td>
                <td className="px-6 py-4 text-slate-700">{titulo.cedente}</td>
                <td className="px-6 py-4 text-slate-700">{titulo.sacado}</td>
                <td className="px-6 py-4 text-right font-semibold text-slate-900">{titulo.valor}</td>
                <td className="px-6 py-4 text-center text-slate-600 text-sm">{titulo.vencimento}</td>
                <td className="px-6 py-4 text-center">
                  <span className={`inline-block px-3 py-1 rounded-full text-xs font-semibold ${
                    titulo.cor === 'emerald' ? 'bg-emerald-100 text-emerald-700' :
                    titulo.cor === 'blue' ? 'bg-blue-100 text-blue-700' :
                    titulo.cor === 'amber' ? 'bg-amber-100 text-amber-700' :
                    'bg-red-100 text-red-700'
                  }`}>
                    {titulo.status}
                  </span>
                </td>
                <td className="px-6 py-4 text-center">
                  <span className={`font-semibold ${
                    titulo.dias === '-' ? 'text-slate-400' :
                    parseInt(titulo.dias) < 0 ? 'text-red-600' :
                    parseInt(titulo.dias) <= 7 ? 'text-amber-600' :
                    'text-slate-600'
                  }`}>
                    {titulo.dias !== '-' ? `${titulo.dias} dias` : '-'}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}