import React from "react";
import { base44 } from "@/api/base44Client";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Clock, LogOut } from "lucide-react";

export default function AguardandoAprovacao() {
  const [user, setUser] = React.useState(null);

  React.useEffect(() => {
    base44.auth.me().then(setUser).catch(() => {});
  }, []);

  const handleLogout = () => {
    base44.auth.logout();
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-blue-950 to-slate-900 flex items-center justify-center p-6">
      <Card className="max-w-md w-full bg-white/95 backdrop-blur-sm border-0 shadow-2xl">
        <CardContent className="p-8 text-center space-y-6">
          <div className="w-20 h-20 bg-amber-100 rounded-full flex items-center justify-center mx-auto">
            <Clock className="w-10 h-10 text-amber-600" />
          </div>
          
          <div className="space-y-3">
            <h1 className="text-2xl font-bold text-slate-900">
              Aguardando Aprovação
            </h1>
            <p className="text-slate-600 leading-relaxed">
              Olá, <strong>{user?.full_name || 'Usuário'}</strong>!
            </p>
            <p className="text-slate-600 leading-relaxed">
              Seu cadastro foi realizado com sucesso e está aguardando aprovação de um administrador.
            </p>
            <p className="text-sm text-slate-500">
              Você receberá um e-mail assim que sua conta for aprovada.
            </p>
          </div>

          <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
            <p className="text-sm text-blue-800">
              <strong>Setor selecionado:</strong> {user?.setor || 'Não informado'}
            </p>
          </div>

          <Button
            onClick={handleLogout}
            variant="outline"
            className="w-full mt-4"
          >
            <LogOut className="w-4 h-4 mr-2" />
            Sair
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}