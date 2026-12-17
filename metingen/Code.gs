// Standalone Google Apps Script. Sheets v4 and the drive.file scope restrict
// spreadsheet access to files created or opened for this application.
const GRID = { columns: 208, rows: 120, version: 'balans-1' };
const ZONE = 'Europe/Amsterdam';

function doGet() {
  return ContentService.createTextOutput('Raad maar raak · In balans · ' + GRID.version);
}

function pointFromRequest(e, today) {
  if (!e || !e.postData || e.postData.contents.length > 160) return null;
  let p;
  try { p = JSON.parse(e.postData.contents); } catch (_) { return null; }
  if (!p || Object.keys(p).sort().join(',') !== 'day,version,x,y' || p.version !== GRID.version || p.day !== today) return null;
  if (!Number.isInteger(p.x) || p.x < 0 || p.x >= GRID.columns || !Number.isInteger(p.y) || p.y < 0 || p.y >= GRID.rows) return null;
  return p;
}

function doPost(e) {
  const today = Utilities.formatDate(new Date(), ZONE, 'yyyy-MM-dd');
  const p = pointFromRequest(e, today);
  if (!p) return ContentService.createTextOutput('Ongeldige meting');
  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    const id = daySheet(p.day);
    incrementCell(id, p.day, p.x, p.y);
  } finally { lock.releaseLock(); }
  return ContentService.createTextOutput('Geteld');
}

// A month's private workbook contains one normal sheet per played day.
// First row: format + day. From A2: counts, x from left, y from top.
function daySheet(day) {
  const props = PropertiesService.getScriptProperties();
  const month = day.slice(0, 7);
  let id = props.getProperty('month-' + month);
  const sheet = {title: day, sheetId: Number(day.slice(-2)), gridProperties: {rowCount: GRID.rows + 1, columnCount: GRID.columns}};
  if (!id) {
    const book = Sheets.Spreadsheets.create({properties: {title: 'Raad maar raak – In balans – ' + month, timeZone: ZONE}, sheets: [{properties: sheet}]});
    id = book.spreadsheetId;
    props.setProperty('month-' + month, id);
  }
  if (props.getProperty('ready-day') !== day) {
    const book = Sheets.Spreadsheets.get(id, {fields: 'sheets(properties(title))'});
    if (!book.sheets.some(tab => tab.properties.title === day)) {
      Sheets.Spreadsheets.batchUpdate({requests: [{addSheet: {properties: sheet}}]}, id);
    }
    Sheets.Spreadsheets.Values.update({values: [[GRID.version, day, GRID.columns, GRID.rows]]}, id, "'" + day + "'!A1:D1", {valueInputOption: 'RAW'});
    props.setProperty('ready-day', day);
  }
  return id;
}

function columnLabel(x) {
  let s = '';
  for (let n = x + 1; n; n = Math.floor((n - 1) / 26)) s = String.fromCharCode(65 + (n - 1) % 26) + s;
  return s;
}

function incrementCell(id, day, x, y) {
  const where = "'" + day + "'!" + columnLabel(x) + (y + 2);
  const current = Sheets.Spreadsheets.Values.get(id, where, {valueRenderOption: 'UNFORMATTED_VALUE'});
  const count = current.values ? current.values[0][0] : 0;
  if (!Number.isSafeInteger(count) || count < 0) throw new Error('Ongeldig rastervak');
  Sheets.Spreadsheets.Values.update({values: [[count + 1]]}, id, where, {valueInputOption: 'RAW'});
}

// Run once as owner to initialise and verify spreadsheet access without adding a guess.
function prepareWorkbook() {
  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    const id = daySheet(Utilities.formatDate(new Date(), ZONE, 'yyyy-MM-dd'));
    console.info('Eigen telbestand: https://docs.google.com/spreadsheets/d/' + id + '/edit');
  } finally { lock.releaseLock(); }
}
