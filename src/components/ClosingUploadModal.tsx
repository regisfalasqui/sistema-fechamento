import { useState } from "react";
import { useDropzone } from "react-dropzone";
import * as XLSX from "xlsx";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { Upload, FileSpreadsheet, Loader2, CheckCircle2, AlertCircle } from "lucide-react";

interface ClosingUploadModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onUploadSuccess: () => void;
}

export const ClosingUploadModal = ({
  open,
  onOpenChange,
  onUploadSuccess,
}: ClosingUploadModalProps) => {
  const { user } = useAuth();
  const { toast } = useToast();
  const [password, setPassword] = useState("14101978Gra#");
  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState<{
    current: number;
    total: number;
    sheet: string;
  } | null>(null);

  const onDrop = async (acceptedFiles: File[]) => {
    const file = acceptedFiles[0];
    if (!file || !user) return;

    setIsUploading(true);
    setUploadProgress(null);

    try {
      const reader = new FileReader();
      reader.onload = async (e) => {
        try {
          const data = new Uint8Array(e.target?.result as ArrayBuffer);
          const workbook = XLSX.read(data, { 
            type: "array", 
            password: password,
            cellDates: true,
            cellNF: false,
            cellText: false
          });

          const importId = crypto.randomUUID();
          let totalInserted = 0;

          // Identify sheets starting with "DADOS" or containing month names, or fallback to all sheets
          const months = ["JANEIRO", "FEVEREIRO", "MARCO", "MARÇO", "ABRIL", "MAIO", "JUNHO", "JULHO", "AGOSTO", "SETEMBRO", "OUTUBRO", "NOVEMBRO", "DEZEMBRO"];
          let dataSheets = workbook.SheetNames.filter(name => 
            name.toUpperCase().startsWith("DADOS") ||
            months.some(m => name.toUpperCase().includes(m))
          );

          // If no specific sheets found, try all sheets
          if (dataSheets.length === 0) {
            dataSheets = workbook.SheetNames;
          }

          if (dataSheets.length === 0) {
            throw new Error("O arquivo parece estar vazio.");
          }

          for (const sheetName of dataSheets) {
            const worksheet = workbook.Sheets[sheetName];
            const jsonData = XLSX.utils.sheet_to_json(worksheet, { header: 1 }) as any[][];
            if (jsonData.length === 0) continue;

            // Robust header detection: scan first 15 rows for column names
            let headerRowIndex = -1;
            let colMap = {
              cod: -1,
              fornecedor: -1,
              cadastro: -1,
              desc: -1,
              outras_desp: -1,
              total: -1,
              comprador: -1,
              status: -1,
            };

            const codNames = ["COD", "CÓDIGO", "PEDIDO", "Nº", "PED"];
            const fornecedorNames = ["FORNECEDOR", "NOME", "FORN", "EMP", "LOJA"];
            const cadastroNames = ["CADASTRO", "DATA", "EMISSÃO", "EMISSAO", "CAD"];
            const descNames = ["DESC", "DESCONTO"];
            const outrasNames = ["OUTRAS", "DESP"];
            const totalNames = ["TOTAL", "VALOR TOTAL", "VLR", "VALOR", "PREÇO"];
            const compradorNames = ["COMPRADOR", "COMPRA", "RESPONSAVEL", "USUARIO", "QUEM"];
            const statusNames = ["STATUS", "SITUAÇÃO", "SITUACAO", "SIT"];

            const findInRow = (row: any[], names: string[]) => {
              if (!row) return -1;
              return row.findIndex(cell => 
                names.some(name => String(cell || "").toUpperCase().trim().includes(name))
              );
            };

            for (let i = 0; i < Math.min(15, jsonData.length); i++) {
              const row = jsonData[i];
              const map = {
                cod: findInRow(row, codNames),
                fornecedor: findInRow(row, fornecedorNames),
                cadastro: findInRow(row, cadastroNames),
                desc: findInRow(row, descNames),
                outras_desp: findInRow(row, outrasNames),
                total: findInRow(row, totalNames),
                comprador: findInRow(row, compradorNames),
                status: findInRow(row, statusNames),
              };

              // If we found at least supplier and total, this is our header row
              if (map.fornecedor !== -1 && map.total !== -1) {
                headerRowIndex = i;
                colMap = map;
                break;
              }
            }

            if (headerRowIndex === -1) {
              console.warn(`Could not find headers in sheet ${sheetName}`);
              toast({
                title: "Cabeçalho não encontrado",
                description: `Não encontramos as colunas "Fornecedor" e "Total" na aba ${sheetName}.`,
                variant: "destructive",
              });
              continue;
            }

            const rows = jsonData.slice(headerRowIndex + 1);
            const months = ["JANEIRO", "FEVEREIRO", "MARCO", "ABRIL", "MAIO", "JUNHO", "JULHO", "AGOSTO", "SETEMBRO", "OUTUBRO", "NOVEMBRO", "DEZEMBRO"];
            
            let fallbackMes = "DESCONHECIDO";
            const upperSheetName = sheetName.toUpperCase();
            for (const m of months) {
              if (upperSheetName.includes(m)) {
                fallbackMes = m;
                break;
              }
            }

            const formattedRows = rows
              .map(row => {
                const fornecedor = colMap.fornecedor !== -1 ? String(row[colMap.fornecedor] || "").trim() : "";
                
                // Smart number parser: if Excel gives us a number, use it directly
                // If it's a string like "1.302,74" (Brazilian format), parse it
                const parseNumber = (val: any): number => {
                  if (val === null || val === undefined || val === "") return 0;
                  if (typeof val === 'number') return val; // Excel already parsed it
                  const str = String(val).trim();
                  // Brazilian format: 1.302,74 → remove dots, replace comma with period
                  const cleaned = str.replace(/[R$\s]/g, "").replace(/\./g, "").replace(",", ".");
                  return parseFloat(cleaned) || 0;
                };

                const totalVal = colMap.total !== -1 ? row[colMap.total] : 0;
                const total = parseNumber(totalVal);
                
                const status = colMap.status !== -1 ? String(row[colMap.status] || "").toUpperCase().trim() : "";
                
                if (!fornecedor && total === 0) return null; 
                if (["CANCELADO", "CANCELADA", "CANCEL", "CANCELADOS"].includes(status)) return null;

                let rowDate: Date | null = null;
                const rawDate = colMap.cadastro !== -1 ? row[colMap.cadastro] : null;
                
                if (rawDate instanceof Date) {
                  rowDate = rawDate;
                } else if (typeof rawDate === 'number' && rawDate > 40000) {
                  rowDate = new Date((rawDate - 25569) * 86400 * 1000);
                } else if (typeof rawDate === 'string' && rawDate.includes("/")) {
                  const parts = rawDate.split("/");
                  if (parts.length === 3) {
                    const day = parseInt(parts[0]);
                    const month = parseInt(parts[1]);
                    const year = parts[2].length === 2 ? 2000 + parseInt(parts[2]) : parseInt(parts[2]);
                    rowDate = new Date(year, month - 1, day);
                  }
                }

                let mesFinal = fallbackMes;
                let anoFinal = 2026;

                if (rowDate && !isNaN(rowDate.getTime())) {
                  mesFinal = months[rowDate.getMonth()];
                  anoFinal = rowDate.getFullYear();
                }

                const codValue = colMap.cod !== -1 ? parseInt(String(row[colMap.cod])) || null : null;

                return {
                  cod: codValue,
                  fornecedor: fornecedor,
                  cadastro: rowDate && !isNaN(rowDate.getTime()) ? rowDate.getTime() : (colMap.cadastro !== -1 ? parseInt(String(row[colMap.cadastro])) || null : null),
                  desconto: colMap.desc !== -1 ? parseNumber(row[colMap.desc]) : 0,
                  outras_desp: colMap.outras_desp !== -1 ? parseNumber(row[colMap.outras_desp]) : 0,
                  total: total,
                  comprador: colMap.comprador !== -1 ? String(row[colMap.comprador] || "") : "",
                  status: colMap.status !== -1 ? String(row[colMap.status] || "") : "",
                  mes: mesFinal,
                  ano: anoFinal,
                  import_id: importId,
                  user_id: user.id
                };
              })
              .filter(r => r !== null);

            // Deduplicate by COD to avoid double-counting the same order, but only if COD exists
            const uniqueRows = formattedRows.filter((item, index, self) => {
              if (!item?.cod) return true; 
              return self.findIndex(t => t?.cod === item.cod) === index;
            });

            if (uniqueRows.length > 0) {
              console.log(`Importando ${uniqueRows.length} linhas da aba ${sheetName}...`);
              setUploadProgress({ current: 0, total: uniqueRows.length, sheet: sheetName });
              
              // Insert in chunks of 500 for better stability with 28k+ rows
              const chunkSize = 500;
              for (let i = 0; i < uniqueRows.length; i += chunkSize) {
                const chunk = uniqueRows.slice(i, i + chunkSize);
                const { error } = await supabase
                  .from("purchase_closings")
                  .upsert(chunk, { 
                    onConflict: "cod,mes,ano",
                    ignoreDuplicates: false 
                  });
                
                if (error) {
                  console.error("Erro no chunk:", error);
                  throw error;
                }
                
                totalInserted += chunk.length;
                setUploadProgress({ 
                  current: totalInserted, 
                  total: uniqueRows.length, 
                  sheet: sheetName 
                });
              }
            }
          }

          toast({
            title: "Importação concluída!",
            description: `${totalInserted} registros importados com sucesso.`,
          });
          onUploadSuccess();
          onOpenChange(false);
        } catch (err) {
          const error = err as Error;
          console.error("Error parsing/uploading:", error);
          toast({
            title: "Erro no processamento",
            description: error.message || "Não foi possível ler a planilha. Verifique a senha.",
            variant: "destructive",
          });
        } finally {
          setIsUploading(false);
          setUploadProgress(null);
        }
      };
      reader.readAsArrayBuffer(file);
    } catch (err) {
      const error = err as Error;
      setIsUploading(false);
      toast({
        title: "Erro ao carregar arquivo",
        description: error.message,
        variant: "destructive",
      });
    }
  };

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: {
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet": [".xlsx"],
    },
    multiple: false,
    disabled: isUploading,
  });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <FileSpreadsheet className="h-5 w-5 text-primary" />
            Importar Fechamento de Compras
          </DialogTitle>
          <DialogDescription>
            Arraste a planilha de compras (.xlsx) para processar os dados mensais.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-4">
          <div className="space-y-2">
            <Label htmlFor="password">Senha da Planilha (se houver)</Label>
            <Input
              id="password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Digite a senha..."
              disabled={isUploading}
            />
          </div>

          <div
            {...getRootProps()}
            className={`
              border-2 border-dashed rounded-xl p-10 text-center transition-all cursor-pointer
              ${isDragActive ? "border-primary bg-primary/5 scale-[1.02]" : "border-muted-foreground/20 hover:border-primary/50 hover:bg-muted/30"}
              ${isUploading ? "opacity-50 cursor-not-allowed" : ""}
            `}
          >
            <input {...getInputProps()} />
            {isUploading ? (
              <div className="flex flex-col items-center gap-3">
                <Loader2 className="h-10 w-10 text-primary animate-spin" />
                <div className="space-y-1">
                  <p className="font-medium text-sm">Processando...</p>
                  {uploadProgress && (
                    <p className="text-xs text-muted-foreground">
                      Aba: {uploadProgress.sheet} ({uploadProgress.current}/{uploadProgress.total})
                    </p>
                  )}
                </div>
              </div>
            ) : (
              <div className="flex flex-col items-center gap-3">
                <div className="p-3 rounded-full bg-primary/10">
                  <Upload className="h-8 w-8 text-primary" />
                </div>
                <div>
                  <p className="font-medium">
                    {isDragActive ? "Solte o arquivo aqui" : "Clique ou arraste o arquivo"}
                  </p>
                  <p className="text-xs text-muted-foreground mt-1">
                    Apenas arquivos .xlsx são suportados
                  </p>
                </div>
              </div>
            )}
          </div>

          <div className="rounded-lg bg-muted/50 p-3 flex gap-3 items-start">
            <AlertCircle className="h-4 w-4 text-muted-foreground shrink-0 mt-0.5" />
            <div className="text-xs text-muted-foreground space-y-1">
              <p className="font-medium text-foreground">Dicas para importação:</p>
              <ul className="list-disc list-inside space-y-0.5">
                <li>O sistema procura abas que começam com "DADOS".</li>
                <li>Certifique-se que as colunas COD, TOTAL e COMPRADOR existem.</li>
                <li>Arquivos grandes podem levar alguns segundos.</li>
              </ul>
            </div>
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={isUploading}>
            Cancelar
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
