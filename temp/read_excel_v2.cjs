const XLSX = require('xlsx');
const fs = require('fs');

const filePath = 'C:\\Users\\REGIS\\Desktop\\regis\\PLANILHAS COMPRAS\\PLANILHA DE COMPRAS 2026 copia.xlsx';
const password = '14101978Gra#';

try {
  const data = fs.readFileSync(filePath);
  const workbook = XLSX.read(data, { type: 'buffer', password: password });
  console.log('Sheet Names:', workbook.SheetNames);
  
  const firstSheet = workbook.SheetNames[0];
  const sheetData = XLSX.utils.sheet_to_json(workbook.Sheets[firstSheet], { header: 1 });
  console.log('First 20 rows of first sheet:');
  console.log(JSON.stringify(sheetData.slice(0, 20), null, 2));
} catch (error) {
  console.error('Error:', error);
}
