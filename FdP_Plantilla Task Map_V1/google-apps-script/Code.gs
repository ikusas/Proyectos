/**
 * Receptor de la plantilla Task Map · Fábricas de Productividad (IKU Innovation)
 *
 * Qué hace: cada vez que una empresa pulsa «Enviar a IKU», guarda sus respuestas
 * en esta hoja de Google Sheets.
 *   - Pestaña «Respuestas»: una fila por envío (datos de la empresa y tarea prioritaria).
 *   - Pestaña «Tareas»: una fila por cada tarea que escribió la empresa.
 * Las dos pestañas se crean solas la primera vez, con sus encabezados.
 * El «ID envío» une las dos pestañas. Si una empresa envía dos veces,
 * quedan dos filas con el mismo ID: la más reciente es la válida.
 */

const HOJA_RESPUESTAS = 'Respuestas';
const HOJA_TAREAS = 'Tareas';

const COLUMNAS_RESPUESTAS = [
  'Recibido', 'ID envío', 'Empresa', 'Sector', 'Personas', 'Responsable', 'Correo',
  'Fecha del ejercicio', 'Horas por semana', 'Horas mecánicas al mes', 'Tareas en cuadrante 2',
  'Tarea prioritaria', 'Señal (persona)', 'Ruido (IA)', 'Contexto que necesita', 'Quién valida',
  'Freno de mano', 'Autonomía', 'Reunión con el equipo', 'Primer paso'
];
const COLUMNAS_TAREAS = [
  'Recibido', 'ID envío', 'Empresa', '#', 'Tarea', 'Quién la hace',
  'Horas por semana', 'Valor estratégico (1-5)', '% ruido', 'Cuadrante'
];

/** Recibe el envío de la página. */
function doPost(e) {
  const candado = LockService.getScriptLock();
  candado.waitLock(15000); // evita que dos envíos simultáneos se crucen
  try {
    const d = JSON.parse(e.postData.contents);
    if (!d || !texto_(d.empresa)) throw new Error('Falta el nombre de la empresa');

    const libro = SpreadsheetApp.getActiveSpreadsheet();
    const ahora = new Date();

    hoja_(libro, HOJA_RESPUESTAS, COLUMNAS_RESPUESTAS).appendRow([
      ahora, d.id, d.empresa, d.sector, d.personas, d.responsable, d.correo,
      d.fecha, d.horasSemana, d.horasMecanicasMes, d.tareasQ2,
      d.prioritaria, d.senal, d.ruido, d.contexto, d.validador,
      d.freno, d.autonomia, d.reunion, d.primerPaso
    ].map(limpiar_));

    const tareas = Array.isArray(d.tareas) ? d.tareas.slice(0, 6) : [];
    if (tareas.length) {
      const hojaT = hoja_(libro, HOJA_TAREAS, COLUMNAS_TAREAS);
      const filas = tareas.map(t => [
        ahora, d.id, d.empresa, t.n, t.nombre, t.rol, t.horas, t.valor, t.ruido, t.cuadrante
      ].map(limpiar_));
      hojaT.getRange(hojaT.getLastRow() + 1, 1, filas.length, COLUMNAS_TAREAS.length).setValues(filas);
    }

    return json_({ ok: true });
  } catch (err) {
    return json_({ ok: false, error: String(err && err.message || err) });
  } finally {
    candado.releaseLock();
  }
}

/** Permite comprobar en el navegador que la aplicación está publicada. */
function doGet() {
  return json_({ ok: true, servicio: 'Task Map · Fábricas de Productividad' });
}

/* ---------- Utilidades ---------- */

/** Devuelve la pestaña; si no existe, la crea con encabezados en negrita. */
function hoja_(libro, nombre, columnas) {
  let h = libro.getSheetByName(nombre);
  if (!h) {
    h = libro.insertSheet(nombre);
    h.getRange(1, 1, 1, columnas.length).setValues([columnas]).setFontWeight('bold').setBackground('#e4e1f1');
    h.setFrozenRows(1);
  }
  return h;
}

function texto_(v) { return v == null ? '' : String(v).trim(); }

/** Recorta textos largos y evita que un texto se interprete como fórmula. */
function limpiar_(v) {
  if (v == null) return '';
  if (typeof v === 'number' || v instanceof Date) return v;
  let s = String(v).slice(0, 5000);
  if (/^[=+\-@]/.test(s)) s = "'" + s;
  return s;
}

function json_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}
