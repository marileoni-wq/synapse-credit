import React, { useState } from "react";
import { base44 } from "@/api/base44Client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { createPageUrl } from "@/utils";
import {
  Building2,
  Search,
  Plus,
  Upload,
  TrendingUp,
  AlertTriangle,
  Edit,
  Trash2,
} from "lucide-react";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import UploadCedentes from "../components/upload/UploadCedentes";
import EditarCedenteModal from "../components/cedentes/EditarCedenteModal";
import { toast } from "sonner";
import { recalcularHealthCedentes } from "@/components/utils/healthCalculator";
import { excluirCedenteComConsistencia } from "@/components/utils/consistenciaDados";
import { formatarValor } from "@/components/utils/formatters";

const healthColors: Record<string, string> = {
  Saudável: "bg-emerald-500 text-white shadow-emerald-500/20",
  Atenção: "bg-amber-500 text-white shadow-amber-500/20",
  Crítico: "bg-rose-500 text-white shadow-rose-500/20",
};

export default function Cedentes() {
  const queryClient = useQueryClient();
  const [searchTerm, setSearchTerm] = useState("");
  const [healthFilter, setHealthFilter] = useState("todos");
  const [arquetipoFilter, setArquetipoFilter] = useState("todos");
  const [showUpload, setShowUpload] = useState(false);
  const [cedenteEditando, setCedenteEditando] = useState<any | null>(null);
  const [cedenteExcluindo, setCedenteExcluindo] = useState<any | null>(null);

  const { data: cedentesRaw = [], isLoading } = useQuery({
    queryKey: ["cedentes"],
    queryFn: () => base44.entities.Cedente.list("-valor_em_aberto"),
  });

  const cedentes = React.useMemo(
    () => recalcularHealthCedentes(cedentesRaw),
    [cedentesRaw]
  );

  const { data: sacados = [] } = useQuery({
    queryKey: ["sacados"],
    queryFn: () => base44.entities.Sacado.list(),
  });

  // Mapa de sacados por cedente – base para métricas em tempo real
  const sacadosPorCedente = React.useMemo(() => {
    const mapa = new Map<string | number, any[]>();
    (sacados as any[]).forEach((s) => {
      if (!s.cedente_id) return;
      const lista = mapa.get(s.cedente_id) ?? [];
      lista.push(s);
      mapa.set(s.cedente_id, lista);
    });
    return mapa;
  }, [sacados]);

  const getStatsSacados = (cedenteId: string | number) => {
    const lista = sacadosPorCedente.get(cedenteId) ?? [];
    const total = lista.length;
    const criticos = lista.filter((s) => s.flag_critico).length;
    const percentual =
      total > 0 ? (criticos / total) * 100 : 0;
    return { total, percentual };
  };

  const excluirMutation = useMutation({
    mutationFn: async (id: string | number) => {
      await excluirCedenteComConsistencia(id);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["cedentes"] });
      queryClient.invalidateQueries({ queryKey: ["sacados"] });
      queryClient.invalidateQueries({ queryKey: ["titulos"] });
      queryClient.invalidateQueries({ queryKey: ["interacoes"] });
      queryClient.invalidateQueries({ queryKey: ["alertas"] });
      toast.success("Cedente e dados relacionados excluídos com sucesso!");
      setCedenteExcluindo(null);
    },
    onError: (error: any) => {
      toast.error(error.message || "Erro ao excluir cedente");
      setCedenteExcluindo(null);
    },
  });

  const cedentesFiltrados = cedentes.filter((c: any) => {
    const matchSearch = c.nome
      ?.toLowerCase()
      .includes(searchTerm.toLowerCase());
    const matchHealth =
      healthFilter === "todos" || c.health_cedente === healthFilter;
    const matchArquetipo =
      arquetipoFilter === "todos" ||
      c.arquetipo_sugerido === arquetipoFilter;
    return matchSearch && matchHealth && matchArquetipo;
  });

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50/30 to-slate-50">
      <div className="p-6 md:p-8">
        <div className="max-w-7xl mx-auto space-y-8">
          {/* Header */}
          <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
            <div className="flex items-center gap-4">
              <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-blue-600 to-blue-700 flex items-center justify-center shadow-xl shadow-blue-500/20">
                <Building2 className="w-7 h-7 text-white" />
              </div>
              <div>
                <h1 className="text-4xl font-bold text-slate-900 tracking-tight">
                  Cedentes
                </h1>
                <p className="text-slate-600 mt-1">
                  Gestão inteligente da carteira de cedentes
                </p>
              </div>
            </div>
            <div className="flex gap-3">
              <Button
                onClick={() => setShowUpload(true)}
                variant="outline"
                className="border-blue-300 hover:bg-blue-50"
              >
                <Upload className="w-4 h-4 mr-2" />
                Upload em Massa
              </Button>
              <Link to={createPageUrl("CadastrarCedente")}>
                <Button className="bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-700 hover:to-blue-800 shadow-lg shadow-blue-500/30">
                  <Plus className="w-4 h-4 mr-2" />
                  Novo Cedente
                </Button>
              </Link>
            </div>
          </div>

          {/* Cards de resumo */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
            <Card className="border-0 shadow-xl bg-white/80 backdrop-blur-sm overflow-hidden relative group hover:shadow-2xl transition-all duration-300">
              <div className="absolute top-0 right-0 w-24 h-24 bg-slate-100 rounded-full -mr-12 -mt-12 group-hover:scale-110 transition-transform" />
              <CardContent className="p-6 relative z-10">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-slate-600 font-medium">
                      Total
                    </p>
                    <p className="text-4xl font-bold text-slate-900 mt-1">
                      {cedentes.length}
                    </p>
                  </div>
                  <Building2 className="w-12 h-12 text-blue-500 opacity-20" />
                </div>
              </CardContent>
            </Card>

            <Card className="border-0 shadow-xl bg-gradient-to-br from-emerald-500 to-emerald-600 text-white overflow-hidden relative">
              <div className="absolute top-0 right-0 w-32 h-32 bg-white/10 rounded-full -mr-16 -mt-16" />
              <CardContent className="p-6 relative z-10">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-emerald-100 text-sm font-medium">
                      Saudáveis
                    </p>
                    <p className="text-4xl font-bold mt-1">
                      {
                        cedentes.filter(
                          (c: any) => c.health_cedente === "Saudável"
                        ).length
                      }
                    </p>
                  </div>
                  <TrendingUp className="w-12 h-12 text-white opac
