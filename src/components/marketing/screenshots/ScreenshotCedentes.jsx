import React from "react";
import { Search, Filter, Building2, TrendingUp } from "lucide-react";

export default function ScreenshotCedentes() {
  const cedentes = [
    { nome: "Distribuidora Alpha Comércio LTDA", cnpj: "12.345.678/0001-90", health: "Saudável", valor: "R$ 4.280.500", limite: "R$ 5.000.000", sacados: 24, cor: "emerald" },
    { nome: "Indústria Beta Manufatura S/A", cnpj: "23.456.789/0001-01", health: "Saudável", valor: "R$ 6.520.300", limite: "R$ 8.000.000", sacados: 31, cor: "emerald" },
    { nome: "Comércio Gamma Distribuição", cnpj: "34.567.890/0001-12", health: "Atenção", valor: "R$ 2.850.000", limite: "R$ 3.000.000", sacados: 18, cor: "amber" },
    { nome: "Serviços Delta Logística LTDA", cnpj: "45.678.901/0001-23", health: "Saudável", valor: "R$ 3.150.800", limite: "R$ 4.500.000", sacados: 22, cor: "emerald" },
    { nome: "Transportes Epsilon Rodoviário", cnpj: "56.789.012/0001-34", health: "Crítico", valor: "R$ 1.920.400", limite: "R$ 2.000.000", sacados: 12, cor: "red" },
    { nome: "Atacado Zeta Alimentos LTDA", cnpj: "67.890.123/0001-45", health: "Saudável", valor: "R$ 5.680.200", limite: "R$ 7.000.000", sacados: 28, cor: "emerald" },
    { nome: "Indústria Eta Metalúrgica S/A", cnpj: "78.901.234/0001-56", health: "Atenção", valor: "R$ 4.150.600", limite: "R$ 5.000.000", sacados: 19, cor: "amber" },
    { nome: "Comércio Theta Equipamentos", cnpj: "89.012.345/0001-67", health: "Saudável", valor: "R$ 2.340.900", limite: "R$ 3.500.000", sacados: 15, cor: "emerald" },
  ];

  return (
    <div className="bg-gradient-to-br from-slate-50 to-slate-100 p-8" style={{ width: '1400px', height: '900px' }}>
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-3xl font-bold text-slate-900">Cedentes</h1>
          <p className="text-slate-600">Gestão completa da carteira de cedentes</p>
        </div>
        <button className="bg-gradient-to-r from-blue-600 to-blue-700 text-white px-6 py-3 rounded-lg font-semibold shadow-lg hover:shadow-xl transition-all">
          + Novo Cedente
        </button>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-4 gap-4 mb-6">
        <div className="bg-white rounded-lg p-4 shadow border border-slate-200">
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm text-slate-600">Total Cedentes</span>
            <Building2 className="w-4 h-4 text-blue-500" />
          </div>
          <p className="text-2xl font-bold text-slate-900">127</p>
        </div>
        <div className="bg-emerald-50 rounded-lg p-4 shadow border border-emerald-200">
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm text-emerald-700">Saudáveis</span>
            <TrendingUp className="w-4 h-4 text-emerald-600" />
          </div>
          <p className="text-2xl font-bold text-emerald-700">108 (85%)</p>
        </div>
        <div className="bg-amber-50 rounded-lg p-4 shadow border border-amber-200">
          <span className="text-sm text-amber-700">Em Atenção</span>
          <p className="text-2xl font-bold text-amber-700">14 (11%)</p>
        </div>
        <div className="bg-red-50 rounded-lg p-4 shadow border border-red-200">
          <span className="text-sm text-red-700">Críticos</span>
          <p className="text-2xl font-bold text-red-700">5 (4%)</p>
        </div>
      </div>

      {/* Search and Filters */}
      <div className="bg-white rounded-lg p-4 shadow mb-4 flex items-center gap-4">
        <div className="flex-1 flex items-center gap-2 bg-slate-50 rounded-lg px-4 py-2">
          <Search className="w-5 h-5 text-slate-400" />
          <input 
            type="text" 
            placeholder="Buscar por nome, CNPJ ou documento..." 
            className="bg-transparent flex-1 outline-none text-slate-700"
            defaultValue=""
          />
        </div>
        <button className="flex items-center gap-2 px-4 py-2 border border-slate-300 rounded-lg hover:bg-slate-50">
          <Filter className="w-4 h-4" />
          Filtros
        </button>
      </div>

      {/* Table */}
      <div className="bg-white rounded-lg shadow overflow-hidden">
        <table className="w-full">
          <thead className="bg-slate-50 border-b border-slate-200">
            <tr>
              <th className="text-left px-6 py-3 text-sm font-semibold text-slate-700">Cedente</th>
              <th className="text-left px-6 py-3 text-sm font-semibold text-slate-700">CNPJ</th>
              <th className="text-center px-6 py-3 text-sm font-semibold text-slate-700">Health</th>
              <th className="text-right px-6 py-3 text-sm font-semibold text-slate-700">Em Aberto</th>
              <th className="text-right px-6 py-3 text-sm font-semibold text-slate-700">Limite</th>
              <th className="text-center px-6 py-3 text-sm font-semibold text-slate-700">Sacados</th>
            </tr>
          </thead>
          <tbody>
            {cedentes.map((cedente, idx) => (
              <tr key={idx} className="border-b border-slate-100 hover:bg-slate-50 cursor-pointer">
                <td className="px-6 py-4">
                  <span className="font-semibold text-slate-900">{cedente.nome}</span>
                </td>
                <td className="px-6 py-4 text-slate-600 text-sm">{cedente.cnpj}</td>
                <td className="px-6 py-4 text-center">
                  <span className={`inline-block px-3 py-1 rounded-full text-xs font-semibold ${
                    cedente.cor === 'emerald' ? 'bg-emerald-100 text-emerald-700' :
                    cedente.cor === 'amber' ? 'bg-amber-100 text-amber-700' :
                    'bg-red-100 text-red-700'
                  }`}>
                    {cedente.health}
                  </span>
                </td>
                <td className="px-6 py-4 text-right font-semibold text-slate-900">{cedente.valor}</td>
                <td className="px-6 py-4 text-right text-slate-600">{cedente.limite}</td>
                <td className="px-6 py-4 text-center text-slate-700">{cedente.sacados}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}