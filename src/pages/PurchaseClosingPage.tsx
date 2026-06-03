import { useState, useEffect, useMemo } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
  LabelList,
  Cell,
  PieChart,
  Pie,
} from "recharts";
import { 
  Plus, 
  Search, 
  TrendingUp, 
  Users, 
  CheckCircle, 
  AlertCircle,
  X,
  Building2,
  BarChart3,
  UserCog,
  Trash2,
  LogOut,
} from "lucide-react";
import { toast } from "sonner";
import { ClosingUploadModal } from "@/components/ClosingUploadModal";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { UserManagementTab } from "@/components/UserManagementTab";

const COLORS = [
  "hsl(var(--primary))",
  "hsl(262, 83%, 58%)",
  "hsl(172, 66%, 50%)",
  "hsl(38, 92%, 50%)",
  "hsl(0, 84%, 60%)",
  "hsl(217, 91%, 60%)",
];

interface PurchaseClosing {
  id: string;
  cod: number | null;
  fornecedor: string | null;
  cadastro: number | null;
  total: number | null;
  comprador: string | null;
  status: string | null;
  mes: string | null;
  ano: number | null;
  created_at: string | null;
}

const MONTHS = ["JANEIRO", "FEVEREIRO", "MARCO", "ABRIL", "MAIO", "JUNHO", "JULHO", "AGOSTO", "SETEMBRO", "OUTUBRO", "NOVEMBRO", "DEZEMBRO"];

const normalizeName = (name: string | null | undefined): string => {
  if (!name) return "";
  return name
    .toString()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toUpperCase()
    .trim();
};

const getStandardBuyerName = (name: string | null | undefined, activeBuyersList: string[]): string => {
  if (!name) return "SEM COMPRADOR";
  let normalized = name
    .toString()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toUpperCase()
    .trim();

  // Mapeamentos específicos solicitados pelo usuário
  if (normalized === "JVIOTTI") {
    normalized = "JUSSARA";
  } else if (normalized === "G.OLIVEIRA" || normalized === "G. OLIVEIRA" || normalized === "G OLIVEIRA" || normalized === "G.OLIVAIRA") {
    normalized = "GEOVANA";
  } else if (normalized === "JEEH" || normalized === "JENNYVER" || normalized === "JENNYFER") {
    normalized = "JENNYFER";
  } else if (normalized === "KROCHA") {
    normalized = "KARINA";
  }

  // Pega apenas o primeiro nome
  let firstName = normalized.split(" ")[0];

  // Deixa o nome em conformidade com o primeiro nome do comprador ativo no banco
  if (activeBuyersList.length > 0) {
    const match = activeBuyersList.find(activeName => {
      const activeFirst = activeName.split(" ")[0];
      if (activeFirst === "JENNYFER" && firstName === "JENNYVER") return true;
      if (activeFirst === "JENNYVER" && firstName === "JENNYFER") return true;
      return activeFirst === firstName || activeName.includes(firstName) || firstName.includes(activeFirst);
    });

    if (match) {
      const matchedFirst = match.split(" ")[0];
      if (matchedFirst === "JENNYVER") return "JENNYFER";
      return matchedFirst;
    }
  }

  if (firstName === "JENNYVER") return "JENNYFER";
  return firstName;
};

const normalizeMonth = (m: string | null | undefined): string => {
  if (!m) return "";
  return m.toUpperCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").trim();
};

const formatCurrency = (value: number) =>
  new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(value);

const PurchaseClosingPage = () => {
  const { isAdmin, signOut, profile, user } = useAuth();
  const [data, setData] = useState<PurchaseClosing[]>([]);
  const [loading, setLoading] = useState(true);
  const [isUploadOpen, setIsUploadOpen] = useState(false);
  const [activeBuyers, setActiveBuyers] = useState<string[]>([]);

  const currentMonthName = useMemo(() => {
    return MONTHS[new Date().getMonth()];
  }, []);

  const currentYearString = useMemo(() => {
    return new Date().getFullYear().toString();
  }, []);

  // Filters (Defaulting to the current month/year)
  const [buyerFilter, setBuyerFilter] = useState("all");
  const [search, setSearch] = useState("");
  const [yearFilter, setYearFilter] = useState<string>(currentYearString);
  const [monthFilter, setMonthFilter] = useState<string>(currentMonthName);
  const [supplierViewMode, setSupplierViewMode] = useState<'details' | 'summary'>('details');
  const [supplierSortBy, setSupplierSortBy] = useState<'total' | 'count'>('total');

  // Auto-cleanup: delete records older than 2 years
  const cleanupOldData = async () => {
    const cutoffYear = new Date().getFullYear() - 2;
    try {
      // Ensure we don't delete 2025 data (fixed base year)
      const { error } = await supabase
        .from("purchase_closings")
        .delete()
        .lt("ano", 2025);
      if (!error) {
        console.log(`Limpeza automática: registros anteriores a 2025 removidos.`);
      }
    } catch (e) {
      console.warn("Falha na limpeza automática:", e);
    }
  };

  const fetchData = async () => {
    try {
      setLoading(true);
      await cleanupOldData();

      // Supabase returns max 1000 rows per query, so we paginate
      const allRecords: PurchaseClosing[] = [];
      const pageSize = 1000;
      let page = 0;
      let hasMore = true;

      while (hasMore) {
        const from = page * pageSize;
        const to = from + pageSize - 1;
        
        const { data: result, error } = await supabase
          .from("purchase_closings")
          .select("*")
          .order("cadastro", { ascending: false, nullsFirst: false })
          .range(from, to);

        if (error) {
          console.error("Erro ao buscar dados (página " + page + "):", error);
          hasMore = false;
        } else {
          const batch = (result as unknown as PurchaseClosing[]) || [];
          allRecords.push(...batch);
          
          // If we got fewer than pageSize, we've reached the end
          if (batch.length < pageSize) {
            hasMore = false;
          } else {
            page++;
          }
        }
      }

      setData(allRecords);

      // DEBUG
      console.log("=== TOTAL REGISTROS CARREGADOS:", allRecords.length);
      if (allRecords.length > 0) {
        console.log("=== AMOSTRA (5 primeiros):");
        allRecords.slice(0, 5).forEach((r, i) => {
          console.log(`  [${i}] cod=${r.cod} forn=${r.fornecedor} ano=${r.ano} mes=${r.mes} cadastro=${r.cadastro} status=${r.status}`);
        });
        const yearDist: Record<string, number> = {};
        allRecords.forEach(r => { yearDist[String(r.ano ?? "NULL")] = (yearDist[String(r.ano ?? "NULL")] || 0) + 1; });
        console.log("=== POR ANO:", yearDist);
      }

      // Fetch active buyers
      try {
        console.log("Buscando perfis para identificar compradores ativos...");
        const { data: profiles, error: profileError } = await supabase
          .from("profiles")
          .select("full_name, permissions");
        
        if (profileError) {
          console.error("Erro ao buscar perfis:", profileError);
        } else if (profiles) {
          const names = profiles
            .filter(p => {
              const perms = p.permissions as any;
              return perms?.is_comprador === true || perms?.is_comprador === 'true';
            })
            .map(p => normalizeName(p.full_name))
            .filter(Boolean) as string[];
          
          console.log("Compradores ativos identificados (normalizados):", names);
          setActiveBuyers(names);
          
          if (names.length === 0) {
            console.warn("AVISO: Nenhum perfil com permissão 'is_comprador' foi encontrado no banco.");
          }
        }
      } catch (e) {
        console.warn("Erro ao buscar compradores:", e);
      }
    } finally {
      setLoading(false);
    }
  };


  useEffect(() => { fetchData(); }, []);

  // === DERIVED DATA ===

  const yearsList = useMemo(() => {
    const s = new Set<string>();
    data.forEach(d => { if (d.ano) s.add(d.ano.toString()); });
    s.add(new Date().getFullYear().toString());
    return Array.from(s).sort((a, b) => b.localeCompare(a));
  }, [data]);

  const uniqueBuyers = useMemo(() => {
    const mappedBuyers = data
      .map(d => getStandardBuyerName(d.comprador, activeBuyers))
      .filter(Boolean);
    
    const uniqueNormalized = Array.from(new Set(mappedBuyers)).sort();
    
    // Only show buyers marked as "Comprador Ativo" in the system
    if (activeBuyers.length > 0) {
      return uniqueNormalized.filter(name => 
        activeBuyers.some(activeName => {
          const activeFirst = activeName.split(" ")[0];
          return activeFirst === name || (activeFirst === "JENNYFER" && name === "JENNYVER") || (activeFirst === "JENNYVER" && name === "JENNYFER");
        })
      );
    }
    
    return uniqueNormalized;
  }, [data, activeBuyers]);

  // === FILTER ===

  const filteredData = useMemo(() => {
    return data.filter(item => {
      // Year
      if (yearFilter !== "all" && String(item.ano) !== yearFilter) return false;
      // Month
      if (monthFilter !== "all" && normalizeMonth(item.mes) !== monthFilter) return false;
      // Buyer
      if (buyerFilter !== "all" && getStandardBuyerName(item.comprador, activeBuyers) !== buyerFilter) return false;
      // Search
      if (search) {
        const q = search.toLowerCase();
        if (!(item.fornecedor || "").toLowerCase().includes(q) && !(item.cod?.toString() || "").includes(q)) return false;
      }
      // Exclude cancelled
      const st = (item.status || "").toUpperCase().trim();
      if (["CANCELADO", "CANCELADA", "CANCEL"].includes(st)) return false;
      return true;
    });
  }, [data, yearFilter, monthFilter, buyerFilter, search, activeBuyers]);

  // === CHART DATA ===

  const buyerData = useMemo(() => {
    const grouped: Record<string, { total: number, count: number }> = {};
    filteredData.forEach(d => {
      const standardName = getStandardBuyerName(d.comprador, activeBuyers);
      
      // Only include if matches an active buyer
      const isActive = activeBuyers.length === 0 || activeBuyers.some(activeName => {
        const activeFirst = activeName.split(" ")[0];
        return activeFirst === standardName || (activeFirst === "JENNYFER" && standardName === "JENNYVER") || (activeFirst === "JENNYVER" && standardName === "JENNYFER");
      });
      
      if (!isActive) return;
      
      if (!grouped[standardName]) grouped[standardName] = { total: 0, count: 0 };
      grouped[standardName].total += (d.total || 0);
      grouped[standardName].count += 1;
    });

    return Object.entries(grouped)
      .map(([name, stats]) => ({ name, value: stats.total, count: stats.count }))
      .sort((a, b) => b.value - a.value);
  }, [filteredData, activeBuyers]);

  const buyerCountData = useMemo(() => {
    return [...buyerData].sort((a, b) => b.count - a.count);
  }, [buyerData]);

  const totalSpendingBuyers = useMemo(() => {
    return buyerData.reduce((acc, curr) => acc + curr.value, 0);
  }, [buyerData]);

  const totalOrdersBuyers = useMemo(() => {
    return buyerCountData.reduce((acc, curr) => acc + curr.count, 0);
  }, [buyerCountData]);

  const monthlyEvolutionData = useMemo(() => {
    const results: Record<string, any> = {};
    MONTHS.forEach(m => { results[m] = { name: m }; });

    data.forEach(d => {
      // Exclude cancelled records even in "show all" view
      const st = (d.status || "").toUpperCase().trim();
      if (["CANCELADO", "CANCELADA", "CANCEL"].includes(st)) return;

      const m = normalizeMonth(d.mes);
      const year = String(d.ano || "");
      
      if (year && m && results[m]) {
        results[m][year] = (results[m][year] || 0) + (d.total || 0);
      }
    });

    return MONTHS.map(m => results[m]).filter(m => Object.keys(m).length > 1);
  }, [data]);

  const supplierSummary = useMemo(() => {
    const grouped: Record<string, { total: number, count: number }> = {};
    
    // Define the period: last 3 months from today
    const now = new Date();
    const threeMonthsAgo = new Date();
    threeMonthsAgo.setMonth(now.getMonth() - 3);

    data.forEach(d => {
      // Exclude cancelled records
      const st = (d.status || "").toUpperCase().trim();
      if (["CANCELADO", "CANCELADA", "CANCEL"].includes(st)) return;

      // Use the registration date (cadastro) to filter the period
      const recordDate = d.cadastro ? new Date(Number(d.cadastro)) : null;
      
      if (recordDate && recordDate >= threeMonthsAgo) {
        const supplier = d.fornecedor || "Sem fornecedor";
        if (!grouped[supplier]) grouped[supplier] = { total: 0, count: 0 };
        grouped[supplier].total += (d.total || 0);
        grouped[supplier].count += 1;
      }
    });

    return Object.entries(grouped)
      .map(([name, stats]) => ({ 
        name, 
        total: stats.total, 
        count: stats.count,
        average: stats.total / 3
      }))
      .sort((a, b) => supplierSortBy === 'total' ? b.total - a.total : b.count - a.count);
  }, [data, supplierSortBy]);

  const stats = useMemo(() => {
    const total = filteredData.reduce((a, c) => a + (c.total || 0), 0);
    const count = filteredData.length;
    const okCount = filteredData.filter(d => (d.status || "").toUpperCase().includes("OK")).length;
    return { total, count, okCount, pendingCount: count - okCount };
  }, [filteredData]);

  // === RENDER ===

  return (
    <div className="min-h-screen bg-muted/30 pb-10">
      {/* Header with Logout */}
      <header className="bg-white border-b sticky top-0 z-50 px-4 py-3 shadow-sm">
        <div className="max-w-7xl mx-auto flex justify-between items-center">
          <div className="flex items-center gap-3">
            <img src="https://comercial2001.com.br/wp-content/uploads/2023/08/Logo-Suprimentos-Corporativos-Site-300x154.jpg" alt="Logo Comercial 2001" className="h-10 object-contain mix-blend-multiply" onError={(e) => e.currentTarget.style.display = 'none'} />
            <div className="flex flex-col">
              <h1 className="text-xl font-bold tracking-tight">Sistema Fechamento</h1>
              <p className="text-[10px] text-muted-foreground uppercase font-semibold">Painel de Compras</p>
            </div>
          </div>
          
          <div className="flex items-center gap-4">
            <div className="hidden md:flex flex-col items-end mr-2 text-right">
              <span className="text-sm font-semibold">{profile?.full_name || user?.email}</span>
              <span className="text-[10px] text-muted-foreground uppercase">{isAdmin ? 'Administrador' : 'Usuário'}</span>
            </div>
            <Button variant="ghost" size="sm" onClick={() => signOut()} className="text-muted-foreground hover:text-destructive transition-colors">
              <LogOut className="h-4 w-4 mr-2" />
              Sair
            </Button>
          </div>
        </div>
      </header>

      <main className="container mx-auto py-8 space-y-6 animate-fade-in">
        <Tabs defaultValue="graphic" className="w-full space-y-6">
          {/* Dashboard Header Section */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <h2 className="text-2xl font-bold tracking-tight text-primary">Resumo Geral</h2>
            </div>
            <div className="flex gap-2">
              {isAdmin && (
                <Button onClick={() => setIsUploadOpen(true)} className="gap-2" size="sm">
                  <Plus className="h-4 w-4" /> Importar Planilha
                </Button>
              )}
              <Button variant="outline" size="sm" onClick={() => window.location.reload()} className="gap-2">
                 Atualizar
              </Button>
            </div>
          </div>

        {/* Tabs */}
        <TabsList className={`grid w-full ${isAdmin ? 'max-w-md grid-cols-3' : 'max-w-xs grid-cols-2'}`}>
          <TabsTrigger value="graphic" className="gap-2"><BarChart3 className="h-4 w-4" /> Gráfico</TabsTrigger>
          <TabsTrigger value="suppliers" className="gap-2"><Building2 className="h-4 w-4" /> Fornecedores</TabsTrigger>
          {isAdmin && <TabsTrigger value="users" className="gap-2"><UserCog className="h-4 w-4" /> Cadastro</TabsTrigger>}
        </TabsList>


        {/* Filters */}
        <Card>
          <CardContent className="py-4 space-y-3">
            <div className="flex flex-wrap items-center gap-3">
              <div className="flex-1 min-w-[200px]">
                <div className="relative">
                  <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                  <Input placeholder="Buscar fornecedor ou código..." className="pl-9 h-9" value={search} onChange={(e) => setSearch(e.target.value)} />
                </div>
              </div>

              <Select value={yearFilter} onValueChange={setYearFilter}>
                <SelectTrigger className="w-[130px] h-9 text-xs"><SelectValue placeholder="Ano" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Todos os Anos</SelectItem>
                  {yearsList.map(y => <SelectItem key={y} value={y}>{y}</SelectItem>)}
                </SelectContent>
              </Select>

              <Select value={monthFilter} onValueChange={setMonthFilter}>
                <SelectTrigger className="w-[150px] h-9 text-xs"><SelectValue placeholder="Mês" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Todos os Meses</SelectItem>
                  {MONTHS.map(m => <SelectItem key={m} value={m}>{m}</SelectItem>)}
                </SelectContent>
              </Select>

              <Select value={buyerFilter} onValueChange={setBuyerFilter}>
                <SelectTrigger className="w-[170px] h-9 text-xs">
                  <Users className="h-3 w-3 mr-1" /><SelectValue placeholder="Comprador" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Todos</SelectItem>
                  {uniqueBuyers.map(b => <SelectItem key={b} value={b}>{b}</SelectItem>)}
                </SelectContent>
              </Select>

              {(yearFilter !== "all" || monthFilter !== "all" || buyerFilter !== "all" || search) && (
                <Button variant="ghost" size="sm" onClick={() => { setYearFilter("all"); setMonthFilter("all"); setBuyerFilter("all"); setSearch(""); }}>
                  <X className="h-3 w-3 mr-1" /> Limpar Filtros
                </Button>
              )}
            </div>

            <div className="text-[10px] text-muted-foreground">
              Exibindo <strong>{filteredData.length.toLocaleString()}</strong> de {data.length.toLocaleString()} registros
              {yearsList.length > 0 && <> · Anos: {yearsList.join(", ")}</>}
            </div>
          </CardContent>
        </Card>

        {/* Charts Tab */}
        <TabsContent value="graphic" className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <Card>
              <CardHeader>
                <CardTitle className="text-base flex items-center justify-between">
                  <div className="flex flex-col">
                    <span>Gastos por Comprador</span>
                    <span className="text-[10px] text-muted-foreground font-semibold">Total: {formatCurrency(totalSpendingBuyers)}</span>
                  </div>
                  <Badge variant="secondary" className="text-[9px] uppercase font-bold bg-primary/5 text-primary border-primary/10">
                    {yearFilter === "all" ? "Anual" : yearFilter} • {monthFilter === "all" ? "Mensal" : monthFilter}
                  </Badge>
                </CardTitle>
              </CardHeader>
              <CardContent>
                {buyerData.length > 0 ? (
                  <div style={{ height: `300px`, minHeight: "300px" }}>
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={buyerData} layout="vertical" margin={{ left: 5, right: 80, top: 10, bottom: 10 }}>
                        <XAxis type="number" hide />
                        <YAxis 
                          dataKey="name" 
                          type="category" 
                          width={100} 
                          tick={{ fontSize: 11, fontWeight: 500 }} 
                          axisLine={false}
                          tickLine={false}
                        />
                        <Bar 
                          dataKey="value" 
                          radius={[0, 10, 10, 0]} 
                          barSize={18}
                          background={{ fill: 'hsl(var(--muted)/0.5)', radius: 10 }}
                        >
                          {buyerData.map((entry, index) => {
                            const colorIndex = uniqueBuyers.indexOf(entry.name);
                            const fill = COLORS[colorIndex >= 0 ? colorIndex % COLORS.length : index % COLORS.length];
                            return <Cell key={`cell-${index}`} fill={fill} />;
                          })}
                          <LabelList 
                            dataKey="value" 
                            position="right" 
                            offset={10}
                            formatter={(val: any) => formatCurrency(Number(val || 0))}
                            style={{ fill: "hsl(var(--muted-foreground))", fontSize: "10px", fontWeight: "600" }}
                          />
                        </Bar>
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                ) : (
                  <div className="h-[300px] flex flex-col items-center justify-center text-center p-6 border-2 border-dashed rounded-lg bg-muted/20">
                    <Users className="h-10 w-10 text-muted-foreground mb-2 opacity-20" />
                    <p className="text-sm font-medium text-muted-foreground">Nenhum dado encontrado</p>
                  </div>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-base flex items-center justify-between">
                  <div className="flex flex-col">
                    <span>Quantidade de Pedidos</span>
                    <span className="text-[10px] text-muted-foreground font-semibold">Total: {totalOrdersBuyers} pedidos</span>
                  </div>
                  <Badge variant="secondary" className="text-[9px] uppercase font-bold bg-blue-500/5 text-blue-600 border-blue-500/10">
                    {yearFilter === "all" ? "Anual" : yearFilter} • {monthFilter === "all" ? "Mensal" : monthFilter}
                  </Badge>
                </CardTitle>
              </CardHeader>
              <CardContent>
                {buyerCountData.length > 0 ? (
                  <div style={{ height: `300px`, minHeight: "300px" }}>
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={buyerCountData} layout="vertical" margin={{ left: 5, right: 50, top: 10, bottom: 10 }}>
                        <XAxis type="number" hide />
                        <YAxis 
                          dataKey="name" 
                          type="category" 
                          width={100} 
                          tick={{ fontSize: 11, fontWeight: 500 }} 
                          axisLine={false}
                          tickLine={false}
                        />
                        <Bar 
                          dataKey="count" 
                          radius={[0, 10, 10, 0]} 
                          barSize={18}
                          background={{ fill: 'hsl(var(--muted)/0.5)', radius: 10 }}
                        >
                          {buyerCountData.map((entry, index) => {
                            const colorIndex = uniqueBuyers.indexOf(entry.name);
                            const fill = COLORS[colorIndex >= 0 ? colorIndex % COLORS.length : index % COLORS.length];
                            return <Cell key={`cell-${index}`} fill={fill} />;
                          })}
                          <LabelList 
                            dataKey="count" 
                            position="right" 
                            offset={10}
                            formatter={(val: any) => `${val} ped.`}
                            style={{ fill: "hsl(var(--muted-foreground))", fontSize: "10px", fontWeight: "600" }}
                          />
                        </Bar>
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                ) : (
                  <div className="h-[300px] flex flex-col items-center justify-center text-center p-6 border-2 border-dashed rounded-lg bg-muted/20">
                    <BarChart3 className="h-10 w-10 text-muted-foreground mb-2 opacity-20" />
                    <p className="text-sm font-medium text-muted-foreground">Sem dados para exibir</p>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>

          <div className="grid grid-cols-1 gap-6">
            <Card>
              <CardHeader>
                <CardTitle className="text-base">Evolução Mensal</CardTitle>
              </CardHeader>
              <CardContent>
                {monthlyEvolutionData.length > 0 ? (
                  <div className="h-[400px]">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={monthlyEvolutionData} margin={{ top: 20, right: 30, left: 20, bottom: 5 }}>
                        <CartesianGrid strokeDasharray="3 3" vertical={false} />
                        <XAxis dataKey="name" tick={{ fontSize: 10 }} />
                        <YAxis tick={{ fontSize: 10 }} tickFormatter={(val) => `R$ ${val}`} />
                        <Legend iconType="circle" wrapperStyle={{ fontSize: '12px', paddingTop: '10px' }} />
                        {yearsList.slice().reverse().map((year, index) => (
                          <Bar key={year} dataKey={year} fill={COLORS[index % COLORS.length]} radius={[4, 4, 0, 0]}>
                            <LabelList 
                              dataKey={year} 
                              position="top" 
                              offset={10}
                              formatter={(val: any) => {
                                if (!val || val <= 0) return "";
                                if (val >= 1000000) return `R$ ${(val / 1000000).toFixed(1)}M`;
                                if (val >= 1000) return `R$ ${(val / 1000).toFixed(1)}k`;
                                return `R$ ${Number(val).toFixed(0)}`;
                              }}
                              style={{ fontSize: '10px', fontWeight: '600', fill: 'hsl(var(--muted-foreground))' }}
                            />
                            <LabelList 
                              dataKey={year}
                              content={(props: any) => {
                                const { x, y, width, height } = props;
                                if (!height || height < 30) return null;
                                return (
                                  <text 
                                    x={x + width / 2} 
                                    y={y + height / 2} 
                                    fill="#fff" 
                                    textAnchor="middle" 
                                    dominantBaseline="middle"
                                    style={{ fontSize: '10px', fontWeight: 'bold', pointerEvents: 'none' }}
                                  >
                                    {year}
                                  </text>
                                );
                              }}
                            />
                          </Bar>
                        ))}
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                ) : (
                  <div className="h-[300px] flex flex-col items-center justify-center text-center p-6 border-2 border-dashed rounded-lg bg-muted/20">
                    <BarChart3 className="h-10 w-10 text-muted-foreground mb-2 opacity-20" />
                    <p className="text-sm font-medium text-muted-foreground">Sem dados mensais para exibir</p>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        {/* Suppliers Tab */}
        <TabsContent value="suppliers" className="space-y-4 mt-0">
          <div className="flex flex-col sm:flex-row justify-between items-end sm:items-center gap-2">
            {supplierViewMode === 'summary' && (
              <div className="flex items-center gap-2 bg-muted p-1 rounded-lg">
                <span className="text-[10px] font-bold px-2 text-muted-foreground uppercase">Ordenar por:</span>
                <Button 
                  variant={supplierSortBy === 'total' ? "secondary" : "ghost"} 
                  size="sm" 
                  className="h-7 text-[10px] uppercase font-bold"
                  onClick={() => setSupplierSortBy('total')}
                >
                  Valor
                </Button>
                <Button 
                  variant={supplierSortBy === 'count' ? "secondary" : "ghost"} 
                  size="sm" 
                  className="h-7 text-[10px] uppercase font-bold"
                  onClick={() => setSupplierSortBy('count')}
                >
                  Pedidos
                </Button>
              </div>
            )}
            <div className="flex bg-muted p-1 rounded-lg ml-auto">
              <Button 
                variant={supplierViewMode === 'details' ? "default" : "ghost"} 
                size="sm" 
                className="h-8 text-xs"
                onClick={() => setSupplierViewMode('details')}
              >
                Detalhes
              </Button>
              <Button 
                variant={supplierViewMode === 'summary' ? "default" : "ghost"} 
                size="sm" 
                className="h-8 text-xs"
                onClick={() => setSupplierViewMode('summary')}
              >
                Resumo por Fornecedor
              </Button>
            </div>
          </div>

          <Card className="overflow-hidden">
            <div className="overflow-x-auto">
              {supplierViewMode === 'summary' ? (
                <Table>
                  <TableHeader className="bg-muted/50">
                    <TableRow>
                      <TableHead>Fornecedor (Últimos 3 Meses)</TableHead>
                      <TableHead>Pedidos</TableHead>
                      <TableHead className="text-right">Média Mensal</TableHead>
                      <TableHead className="text-right">Total Comprado</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {supplierSummary.length === 0 ? (
                      <TableRow>
                        <TableCell colSpan={3} className="h-32 text-center text-muted-foreground italic">
                          Nenhum dado para o período selecionado.
                        </TableCell>
                      </TableRow>
                    ) : (
                      supplierSummary.map((item, idx) => (
                        <TableRow key={idx} className="group hover:bg-muted/20">
                          <TableCell className="font-medium">{item.name}</TableCell>
                          <TableCell className="text-xs text-muted-foreground">{item.count} ped.</TableCell>
                          <TableCell className="text-right font-mono text-xs">
                            {formatCurrency(item.average)}
                          </TableCell>
                          <TableCell className="text-right font-bold text-primary">
                            {formatCurrency(item.total)}
                          </TableCell>
                        </TableRow>
                      ))
                    )}
                  </TableBody>
                </Table>
              ) : (
                <Table>
                  <TableHeader className="bg-muted/50">
                    <TableRow>
                      <TableHead className="w-[100px]">Pedido</TableHead>
                      <TableHead>Fornecedor</TableHead>
                      <TableHead>Comprador</TableHead>
                      <TableHead>Total</TableHead>
                      <TableHead>Data</TableHead>
                      <TableHead>Status</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {loading ? (
                      <TableRow>
                        <TableCell colSpan={6} className="h-32 text-center text-muted-foreground italic">
                          Carregando dados...
                        </TableCell>
                      </TableRow>
                    ) : filteredData.length === 0 ? (
                      <TableRow>
                        <TableCell colSpan={6} className="h-32 text-center text-muted-foreground italic">
                          Nenhum registro encontrado.
                        </TableCell>
                      </TableRow>
                    ) : (
                      filteredData.slice(0, 500).map((item) => (
                        <TableRow key={item.id} className="group hover:bg-muted/20">
                          <TableCell className="font-mono text-xs">{item.cod || "—"}</TableCell>
                          <TableCell className="font-medium">{item.fornecedor}</TableCell>
                          <TableCell>{getStandardBuyerName(item.comprador, activeBuyers)}</TableCell>
                          <TableCell className="font-semibold">{formatCurrency(item.total || 0)}</TableCell>
                          <TableCell>
                            <Badge variant="outline" className="bg-primary/5 text-primary border-primary/20 text-[10px]">
                              {item.cadastro ? new Date(Number(item.cadastro)).toLocaleDateString('pt-BR') : (item.mes || "—")}
                            </Badge>
                          </TableCell>
                          <TableCell>
                            <Badge 
                              variant="secondary" 
                              className={
                                (item.status || "").toUpperCase().includes("OK")
                                  ? "bg-green-500/10 text-green-600 border-green-500/20" 
                                  : "bg-orange-500/10 text-orange-600 border-orange-500/20"
                              }
                            >
                              {item.status || "PENDENTE"}
                            </Badge>
                          </TableCell>
                        </TableRow>
                      ))
                    )}
                  </TableBody>
                </Table>
              )}
              {supplierViewMode === 'details' && filteredData.length > 500 && (
                <div className="p-3 text-center border-t bg-muted/30">
                  <p className="text-[11px] text-muted-foreground italic">
                    Mostrando os primeiros 500 de {filteredData.length.toLocaleString()} registros. Use os filtros para refinar.
                  </p>
                </div>
              )}
            </div>
          </Card>
        </TabsContent>

        {/* Users Tab */}
        <TabsContent value="users" className="space-y-6 mt-0">
          <UserManagementTab />
        </TabsContent>
      </Tabs>

      <ClosingUploadModal 
        open={isUploadOpen} 
        onOpenChange={setIsUploadOpen} 
        onUploadSuccess={fetchData} 
      />
      </main>
    </div>
  );
};

export default PurchaseClosingPage;
