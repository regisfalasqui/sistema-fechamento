const XLSX = require('xlsx');
const fs = require('fs');
const path = require('path');

const filePath = 'C:\\Users\\REGIS\\Desktop\\regis\\PLANILHAS COMPRAS\\PLANILHA DE COMPRAS 2026 copia.xlsx';
const password = '14101978Gra#';

try {
  if (!fs.existsSync(filePath)) {
    console.error(`File not found: ${filePath}`);
    process.exit(1);
  }

  // xlsx library supports password in options
  const workbook = XLSX.readFile(filePath, { password: password });
  const sheetNames = workbook.SheetNames;

  console.log('Sheet Names:', sheetNames);

  sheetNames.forEach(name => {
    const sheet = workbook.Sheets[name];
    const data = XLSX.utils.sheet_to_json(sheet, { header: 1 });
    console.log(`\n--- Sheet: ${name} ---`);
    console.log('First 15 rows:');
    // Display more rows to see headers and data
    console.log(JSON.stringify(data.slice(0, 15), null, 2));
  });
} catch (error) {
  console.error('Error reading excel file:', error);
}
