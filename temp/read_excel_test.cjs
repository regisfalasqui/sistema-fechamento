const XLSX = require('xlsx');
const fs = require('fs');
const path = require('path');

const filePath = 'C:\\Users\\REGIS\\Desktop\\regis\\PLANILHAS COMPRAS\\teste compras.xlsx';

try {
  if (!fs.existsSync(filePath)) {
    console.error(`File not found: ${filePath}`);
    process.exit(1);
  }

  const workbook = XLSX.readFile(filePath);
  const sheetNames = workbook.SheetNames;

  console.log('Sheet Names:', sheetNames);

  sheetNames.forEach(name => {
    const sheet = workbook.Sheets[name];
    const data = XLSX.utils.sheet_to_json(sheet, { header: 1 });
    console.log(`\n--- Sheet: ${name} ---`);
    console.log('First 10 rows:');
    console.log(JSON.stringify(data.slice(0, 10), null, 2));
  });
} catch (error) {
  console.error('Error reading excel file:', error);
}
