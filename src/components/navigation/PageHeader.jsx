import React from "react";
import BotaoVoltar from "./BotaoVoltar";
import Breadcrumbs from "./Breadcrumbs";

export default function PageHeader({ 
  titulo, 
  subtitulo, 
  icon: Icon, 
  breadcrumbs, 
  voltarPara,
  voltarLabel,
  acoes 
}) {
  return (
    <div className="mb-6 space-y-4">
      {breadcrumbs && <Breadcrumbs items={breadcrumbs} />}
      
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          {voltarPara && (
            <BotaoVoltar para={voltarPara} label={voltarLabel} />
          )}
          
          {Icon && (
            <div className="w-12 h-12 md:w-14 md:h-14 rounded-2xl bg-gradient-to-br from-slate-100 to-slate-200 flex items-center justify-center shadow-sm">
              <Icon className="w-6 h-6 md:w-7 md:h-7 text-slate-700" />
            </div>
          )}
          
          <div>
            <h1 className="text-2xl md:text-4xl font-bold text-slate-900 tracking-tight">
              {titulo}
            </h1>
            {subtitulo && (
              <p className="text-slate-600 mt-1 text-sm md:text-base">{subtitulo}</p>
            )}
          </div>
        </div>
        
        {acoes && (
          <div className="flex gap-3 flex-wrap">
            {acoes}
          </div>
        )}
      </div>
    </div>
  );
}