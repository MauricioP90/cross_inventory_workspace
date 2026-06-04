// ====================================
// CÓDIGO: Code.gs
// Sistema de Inventario - Flota La Macarena
// ====================================

const SHEET_ID = '1r4iElpaEOZTRyAXl3pADLSnVYawxETEswJUF4997cnw';
const COMPANY_LOGO = 'https://i.postimg.cc/mkKxbGQt/inventario.png';
const COMPANY_NAME = 'Flota La Macarena';
const COMPANY_ADDRESS = 'Calle 127A 53a-45 torre 2 Oficina 201, Bogotá';
const COMPANY_PHONE = '421 2256 ext 7100';

// CONFIGURACIÓN DE DRIVE (Soportes de Movimiento)
// Si prefieres una carpeta específica, pega su ID aquí. Si está vacío, se creará una nueva.
const DRIVE_FOLDER_ID = ''; 

// NOTIFICACIONES ESPECIALES
// Correo para notificaciones de Gestión Ambiental (solo Baja de Activo)
const EMAIL_NOTIFICACION_AMBIENTAL = 'CORREO_AMBIENTAL_AQUI@EJEMPLO.COM'; // <--- Reemplazar con el correo real

// Función principal para servir la aplicación web
function doGet() {
  return HtmlService.createTemplateFromFile('Index')
    .evaluate()
    .setTitle('Sistema de Inventario - Flota La Macarena')
    .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
}

/**
 * Función helper para incluir archivos HTML dentro de otros archivos HTML (plantillas)
 * @param {string} filename Nombre del archivo sin extensión
 * @return {string} Contenido del archivo
 */
function include(filename) {
  return HtmlService.createHtmlOutputFromFile(filename)
    .getContent();
}

function initializeSheets() {
  try {
    const ss = SpreadsheetApp.openById(SHEET_ID);

    // ================= PRODUCTOS =================
    let productSheet = ss.getSheetByName('Productos');
    if (!productSheet) {
      productSheet = ss.insertSheet('Productos');
      
      const productHeaders = [
        'Placa',
        'Tipo',
        'Marca',
        'Modelo',
        'Serial',
        'Estado',
        'Ubicacion',
        'SIM 1',
        'SIM 2',
        'Fecha de Ingreso',
        'Archivo Factura'
      ];

      productSheet.getRange(1, 1, 1, productHeaders.length)
        .setValues([productHeaders])
        .setBackground('#2C3E50')
        .setFontColor('#FFFFFF')
        .setFontWeight('bold');

      productSheet.setFrozenRows(1);
    } else {
      // Verificar si falta 'SIM Asignada'
      const headers = productSheet.getRange(1, 1, 1, productSheet.getLastColumn()).getValues()[0];

      // ✅ Renombrar FechaAlta a Fecha de Ingreso si existe
      const colFechaAlta = headers.indexOf('FechaAlta');
      if (colFechaAlta !== -1) {
        productSheet.getRange(1, colFechaAlta + 1).setValue('Fecha de Ingreso');
      }

      const colSIM = headers.indexOf('SIM Asignada');
      if (colSIM !== -1) {
        productSheet.getRange(1, colSIM + 1).setValue('SIM 1');
      }

      const headersUpdated = productSheet.getRange(1, 1, 1, productSheet.getLastColumn()).getValues()[0];
      if (headersUpdated.indexOf('SIM 1') === -1) {
        const colFecha = headersUpdated.indexOf('Fecha de Ingreso');
        if (colFecha !== -1) {
          productSheet.insertColumnBefore(colFecha + 1);
          productSheet.getRange(1, colFecha + 1).setValue('SIM 1').setFontWeight('bold');
        } else {
          productSheet.getRange(1, productSheet.getLastColumn() + 1).setValue('SIM 1').setFontWeight('bold');
        }
      }

      const headersFinal = productSheet.getRange(1, 1, 1, productSheet.getLastColumn()).getValues()[0];
      if (headersFinal.indexOf('SIM 2') === -1) {
        const colSIM1 = headersFinal.indexOf('SIM 1');
        productSheet.insertColumnAfter(colSIM1 + 1);
        productSheet.getRange(1, colSIM1 + 2).setValue('SIM 2').setFontWeight('bold');
      }

      const headersFinal2 = productSheet.getRange(1, 1, 1, productSheet.getLastColumn()).getValues()[0];
      if (headersFinal2.indexOf('Archivo Factura') === -1) {
        productSheet.getRange(1, productSheet.getLastColumn() + 1).setValue('Archivo Factura').setFontWeight('bold');
      }
    }

    // ================= MOVIMIENTOS =================
    let movementSheet = ss.getSheetByName('movimientos');
    if (!movementSheet) {
      movementSheet = ss.insertSheet('movimientos');
      
      const movementHeaders = [
        'ID Movimiento',
        'Fecha',
        'Placa',
        'Tipo Movimiento',
        'UbicacionOrigen',
        'UbicacionDestino',
        'Usuario',
        'Observaciones',
        'ID_SIM',
        'Número SIM',
        'Operador',
        'Archivo Soporte', // NUEVA
        'Estado Envío',
        'Usuario Recibe',
        'Fecha Recepción'
      ];

      movementSheet.getRange(1, 1, 1, movementHeaders.length)
        .setValues([movementHeaders])
        .setBackground('#16A085')
        .setFontColor('#FFFFFF')
        .setFontWeight('bold');

      movementSheet.setFrozenRows(1);
    } else {
      // Verificar si falta 'Archivo Soporte' u otras columnas
      const headers = movementSheet.getRange(1, 1, 1, movementSheet.getLastColumn()).getValues()[0];
      if (headers.indexOf('Archivo Soporte') === -1) {
        movementSheet.getRange(1, movementSheet.getLastColumn() + 1).setValue('Archivo Soporte').setFontWeight('bold');
      }
      if (headers.indexOf('Estado Envío') === -1) {
        movementSheet.getRange(1, movementSheet.getLastColumn() + 1).setValue('Estado Envío').setFontWeight('bold');
      }
      if (headers.indexOf('Usuario Recibe') === -1) {
        movementSheet.getRange(1, movementSheet.getLastColumn() + 1).setValue('Usuario Recibe').setFontWeight('bold');
      }
      if (headers.indexOf('Fecha Recepción') === -1) {
        movementSheet.getRange(1, movementSheet.getLastColumn() + 1).setValue('Fecha Recepción').setFontWeight('bold');
      }
      if (headers.indexOf('Archivo Recepción') === -1) {
        movementSheet.getRange(1, movementSheet.getLastColumn() + 1).setValue('Archivo Recepción').setFontWeight('bold');
      }
    }

    // ================= SIMCARDS =================
    let simSheet = ss.getSheetByName('SIMCARDS');
    if (!simSheet) {
      simSheet = ss.insertSheet('SIMCARDS');
      
      const simHeaders = [
        'ID SIM',
        'ICCID',
        'Número',
        'Operador',
        'Estado',
        'Placa Equipo',
        'Ubicacion' // NUEVA
      ];

      simSheet.getRange(1, 1, 1, simHeaders.length)
        .setValues([simHeaders])
        .setBackground('#6C3483')
        .setFontColor('#FFFFFF')
        .setFontWeight('bold');

      simSheet.setFrozenRows(1);
    } else {
      // Verificar si falta 'Placa Equipo'
      const headers = simSheet.getRange(1, 1, 1, simSheet.getLastColumn()).getValues()[0];
      if (headers.indexOf('Placa Equipo') === -1) {
        simSheet.getRange(1, simSheet.getLastColumn() + 1).setValue('Placa Equipo').setFontWeight('bold');
      }
      if (headers.indexOf('Ubicacion') === -1) {
        simSheet.getRange(1, simSheet.getLastColumn() + 1).setValue('Ubicacion').setFontWeight('bold');
      }
    }

    // ================= USUARIOS =================
    let usuariosSheet = ss.getSheetByName('Usuarios');
    if (!usuariosSheet) {
      usuariosSheet = ss.insertSheet('Usuarios');
      
      const usuariosHeaders = [
        'Nombre Completo',
        'Cargo',
        'Área',
        'Estado',
        'Email',
        'Rol'
      ];

      usuariosSheet.getRange(1, 1, 1, usuariosHeaders.length)
        .setValues([usuariosHeaders])
        .setBackground('#E67E22')
        .setFontColor('#FFFFFF')
        .setFontWeight('bold');

      usuariosSheet.setFrozenRows(1);
      
      // Datos de ejemplo mejorados
      usuariosSheet.appendRow(['Administrador Sistema', 'Admin', 'Sistemas', 'Activo', Session.getActiveUser().getEmail(), 'ADMIN']);
    } else {
      // Verificar si faltan columnas Email o Rol
      const headers = usuariosSheet.getRange(1, 1, 1, usuariosSheet.getLastColumn()).getValues()[0];
      if (headers.indexOf('Email') === -1) {
        usuariosSheet.getRange(1, usuariosSheet.getLastColumn() + 1).setValue('Email').setFontWeight('bold');
      }
      if (headers.indexOf('Rol') === -1) {
        usuariosSheet.getRange(1, usuariosSheet.getLastColumn() + 1).setValue('Rol').setFontWeight('bold');
      }
    }

    // ================= UBICACIONES =================
    let ubicacionesSheet = ss.getSheetByName('Ubicaciones');
    if (!ubicacionesSheet) {
      ubicacionesSheet = ss.insertSheet('Ubicaciones');
      
      const ubicacionesHeaders = [
        'Codigo',
        'Nombre',
        'Activa'
      ];
      
      ubicacionesSheet.getRange(1, 1, 1, ubicacionesHeaders.length)
        .setValues([ubicacionesHeaders])
        .setBackground('#1F618D')
        .setFontColor('#FFFFFF')
        .setFontWeight('bold');

      ubicacionesSheet.setFrozenRows(1);
    } else {
      // ✅ Renombrar cabecera antigua 'Ubicacion' a 'Codigo' si existe
      const headers = ubicacionesSheet.getRange(1, 1, 1, ubicacionesSheet.getLastColumn()).getValues()[0];
      const colUbicacion = headers.indexOf('Ubicacion');
      if (colUbicacion !== -1) {
        ubicacionesSheet.getRange(1, colUbicacion + 1).setValue('Codigo');
      }
      // Asegurar columna ID_RESPONSABLE
      if (headers.indexOf('ID_RESPONSABLE') === -1) {
          ubicacionesSheet.getRange(1, ubicacionesSheet.getLastColumn() + 1).setValue('ID_RESPONSABLE').setFontWeight('bold');
      }
    }

    // ================= RESPONSABLES =================
    let responsablesSheet = ss.getSheetByName('Responsables');
    if (!responsablesSheet) {
      responsablesSheet = ss.insertSheet('Responsables');
      
      const responsablesHeaders = [
        'ID Responsable',
        'Nombre Completo',
        'Teléfono',
        'Email'
      ];
      
      responsablesSheet.getRange(1, 1, 1, responsablesHeaders.length)
        .setValues([responsablesHeaders])
        .setBackground('#8E44AD')
        .setFontColor('#FFFFFF')
        .setFontWeight('bold');

      responsablesSheet.setFrozenRows(1);
    }

    // ================= CONFIGURACIÓN CORREOS =================
    let configCorreosSheet = ss.getSheetByName('Configuracion_Correos');
    if (!configCorreosSheet) {
      configCorreosSheet = ss.insertSheet('Configuracion_Correos');
      const configHeaders = ['Nombre/Rol', 'Correo Electrónico', 'Recibe Notificaciones (SI/NO)', 'Es Administrador (SI/NO)'];
      
      configCorreosSheet.getRange(1, 1, 1, configHeaders.length)
        .setValues([configHeaders])
        .setBackground('#34495E')
        .setFontColor('#FFFFFF')
        .setFontWeight('bold');
      
      configCorreosSheet.setFrozenRows(1);
      
      // Correo inicial por defecto
      const currentUser = Session.getActiveUser().getEmail();
      configCorreosSheet.appendRow(['Administrador Principal', currentUser, 'SI', 'SI']);
    }

    // ================= CONFIGURACION TIPOS =================
    let tiposSheet = ss.getSheetByName('Configuracion_Tipos');
    if (!tiposSheet) {
      tiposSheet = ss.insertSheet('Configuracion_Tipos');
      const tiposHeaders = ['Tipo de Dispositivo', 'Estado'];
      tiposSheet.getRange(1, 1, 1, 2)
        .setValues([tiposHeaders])
        .setBackground('#E67E22')
        .setFontColor('#FFFFFF')
        .setFontWeight('bold');
      
      const defaultTipos = [
        ['LAPTOP', 'ACTIVO'],
        ['TABLET', 'ACTIVO'],
        ['CELULAR', 'ACTIVO'],
        ['GPS', 'ACTIVO'],
        ['SIMCARD', 'ACTIVO'],
        ['RADIO', 'ACTIVO'],
        ['MODEM', 'ACTIVO'],
        ['OTRO', 'ACTIVO']
      ];
      tiposSheet.getRange(2, 1, defaultTipos.length, 2).setValues(defaultTipos);
      tiposSheet.setFrozenRows(1);
    }
  } catch (error) {
    return { success: false, message: error.toString() };
  }
}

// ================= RESPONSABLES (CRUD) =================
function getResponsables() {
  try {
    const ss = SpreadsheetApp.openById(SHEET_ID);
    const sheet = ss.getSheetByName('Responsables');
    if (!sheet) return [];

    const data = sheet.getDataRange().getValues();
    if (data.length < 2) return [];

    const headers = data[0];
    const rows = data.slice(1);
    
    const colId = headers.indexOf('ID Responsable');
    const colNombre = headers.indexOf('Nombre Completo');
    const colTelefono = headers.indexOf('Teléfono');
    const colEmail = headers.indexOf('Email');

    if (colId === -1 || colNombre === -1) return [];

    return rows.map(r => ({
      id: r[colId],
      nombre: r[colNombre],
      telefono: colTelefono !== -1 ? r[colTelefono] : '',
      email: colEmail !== -1 ? r[colEmail] : ''
    })).filter(r => r.id && r.nombre);
  } catch (error) {
    Logger.log('Error en getResponsables: ' + error);
    return [];
  }
}

function addResponsable(responsable) {
  const lock = LockService.getScriptLock();
  try {
    lock.waitLock(30000);
    const ss = SpreadsheetApp.openById(SHEET_ID);
    const sheet = ss.getSheetByName('Responsables');
    
    if (!sheet) return { success: false, message: 'Hoja Responsables no encontrada.' };

    const data = sheet.getDataRange().getValues();
    const colNombre = data[0].indexOf('Nombre Completo');
    
    // Validar duplicados por nombre
    for(let i = 1; i < data.length; i++) {
        if (data[i][colNombre] && data[i][colNombre].toString().toLowerCase() === responsable.nombre.toLowerCase()) {
            return { success: false, message: 'El responsable ya existe.' };
        }
    }

    const idResp = 'RESP-' + Date.now();
    sheet.appendRow([
      idResp,
      responsable.nombre,
      responsable.telefono || '',
      responsable.email || ''
    ]);

    return { success: true, message: 'Responsable agregado correctamente.', id: idResp };
  } catch (error) {
    return { success: false, message: 'Error: ' + error.toString() };
  } finally {
    lock.releaseLock();
  }
}

function updateResponsable(idResponsable, newData) {
  const lock = LockService.getScriptLock();
  try {
    lock.waitLock(30000);
    const ss = SpreadsheetApp.openById(SHEET_ID);
    const sheet = ss.getSheetByName('Responsables');
    if (!sheet) return { success: false, message: 'Hoja Responsables no encontrada.' };

    const data = sheet.getDataRange().getValues();
    const headers = data[0];
    const colId = headers.indexOf('ID Responsable');
    const colNombre = headers.indexOf('Nombre Completo');
    const colTelefono = headers.indexOf('Teléfono');
    const colEmail = headers.indexOf('Email');

    for (let i = 1; i < data.length; i++) {
      if (data[i][colId] === idResponsable) {
        if (newData.nombre) sheet.getRange(i + 1, colNombre + 1).setValue(newData.nombre);
        if (newData.telefono !== undefined) sheet.getRange(i + 1, colTelefono + 1).setValue(newData.telefono);
        if (newData.email !== undefined) sheet.getRange(i + 1, colEmail + 1).setValue(newData.email);
        return { success: true, message: 'Responsable actualizado correctamente.' };
      }
    }
    return { success: false, message: 'Responsable no encontrado.' };
  } catch (err) {
    return { success: false, message: 'Error actualizando: ' + err.toString() };
  } finally {
    lock.releaseLock();
  }
}

// ================= UBICACIONES =================
function getUbicacionesActivas() {
  try {
    const ss = SpreadsheetApp.openById(SHEET_ID);
    const sheet = ss.getSheetByName('Ubicaciones');
    if (!sheet) return [];

    const data = sheet.getDataRange().getValues();
    if (data.length < 2) return [];

    const headers = data[0];
    const rows = data.slice(1);
    const colCodigo = headers.indexOf('Codigo');
    const colNombre = headers.indexOf('Nombre');
    const colActiva = headers.indexOf('Activa');
    const colIdResp = headers.indexOf('ID_RESPONSABLE'); // Nuevo

    if (colCodigo === -1 || colNombre === -1 || colActiva === -1) return [];

    // Cargar Responsables para JOIN
    const respSheet = ss.getSheetByName('Responsables');
    const responsablesMap = {};
    if (respSheet) {
      const respData = respSheet.getDataRange().getValues();
      if (respData.length > 1) {
        const rHeaders = respData[0];
        const rColId = rHeaders.indexOf('ID Responsable');
        const rColNombre = rHeaders.indexOf('Nombre Completo');
        const rColTelefono = rHeaders.indexOf('Teléfono');
        
        if (rColId !== -1 && rColNombre !== -1) {
          for (let i = 1; i < respData.length; i++) {
            const rId = respData[i][rColId];
            if (rId) responsablesMap[rId] = {
              nombre: respData[i][rColNombre],
              telefono: rColTelefono !== -1 ? respData[i][rColTelefono] : ''
            };
          }
        }
      }
    }

    return rows
      .filter(r => {
        const val = (r[colActiva] || '').toString().toUpperCase();
        return val === 'SI' || val === 'SÍ' || val === 'TRUE';
      })
      .map(r => {
        const idResp = colIdResp !== -1 ? r[colIdResp] : '';
        const respInfo = responsablesMap[idResp] || null;
        return {
          id: r[colCodigo], // Se asume que en Frontend usamos 'display' u 'id' 
          codigo: r[colCodigo],
          nombre: r[colNombre],
          display: `${r[colCodigo]} ${r[colNombre]}`,
          idResponsable: idResp,
          responsableNombre: respInfo ? respInfo.nombre : '',
          responsableTelefono: respInfo ? respInfo.telefono : ''
        };
      });
  } catch (error) {
    Logger.log('Error en getUbicacionesActivas: ' + error);
    return [];
  }
}

// ================= ASIGNACIÓN DE RESPONSABLES =================
function assignResponsableToUbicacion(codigoUbicacion, idResponsable) {
  const lock = LockService.getScriptLock();
  try {
    lock.waitLock(30000);
    const ss = SpreadsheetApp.openById(SHEET_ID);
    const sheet = ss.getSheetByName('Ubicaciones');
    if (!sheet) return { success: false, message: 'Hoja Ubicaciones no encontrada.' };

    const data = sheet.getDataRange().getValues();
    const headers = data[0];
    const colCodigo = headers.indexOf('Codigo');
    const colIdResp = headers.indexOf('ID_RESPONSABLE');

    if (colCodigo === -1 || colIdResp === -1) return { success: false, message: 'Columnas necesarias no encontradas.' };

    for (let i = 1; i < data.length; i++) {
        // Asumiendo que codigoUbicacion enviado sea el 'Codigo' de la ubicación (no el display)
        // Por consistencia en el front podríamos enviar el 'display' o separar.
        // Soporta buscar tanto por 'Codigo' exacto como por el string compuesto 'display'
        const actCodigo = data[i][colCodigo];
        const actNombre = data[i][headers.indexOf('Nombre')];
        const actDisplay = `${actCodigo} ${actNombre}`;
        
        if (actCodigo.toString() === codigoUbicacion.toString() || actDisplay === codigoUbicacion) {
            sheet.getRange(i + 1, colIdResp + 1).setValue(idResponsable);
            return { success: true, message: 'Responsable asignado a la ubicación correctamente.' };
        }
    }
    return { success: false, message: 'Ubicación no encontrada.' };
  } catch (err) {
    return { success: false, message: 'Error asignando responsable: ' + err.toString() };
  } finally {
    lock.releaseLock();
  }
}

function getInventarioPorResponsable() {
  try {
    const ss = SpreadsheetApp.openById(SHEET_ID);
    
    // Obtener responsables y ubicaciones para match
    const responsablesSheet = ss.getSheetByName('Responsables');
    const ubicacionesSheet = ss.getSheetByName('Ubicaciones');
    const productSheet = ss.getSheetByName('Productos');
    const simSheet = ss.getSheetByName('SIMCARDS');
    
    if(!responsablesSheet || !ubicacionesSheet || !productSheet || !simSheet) {
      return { success: false, message: 'Alguna de las hojas necesarias no existe.' };
    }

    const respData = responsablesSheet.getDataRange().getValues();
    const ubiData = ubicacionesSheet.getDataRange().getValues();
    
    // Mapear Responsable ID -> Info Responsable
    const mapResponsables = {};
    const rH = respData[0];
    const rId = rH.indexOf('ID Responsable');
    const rNom = rH.indexOf('Nombre Completo');
    for(let i=1; i<respData.length; i++) {
      if(respData[i][rId]) {
        mapResponsables[respData[i][rId]] = respData[i][rNom];
      }
    }

    // Mapear "DISPLAY Ubicación" -> ID Responsable
    const ubiH = ubiData[0];
    const uCod = ubiH.indexOf('Codigo');
    const uNom = ubiH.indexOf('Nombre');
    const uIdR = ubiH.indexOf('ID_RESPONSABLE');
    
    const mapUbicacionResponsableId = {};
    for(let i=1; i<ubiData.length; i++) {
      const display = `${ubiData[i][uCod]} ${ubiData[i][uNom]}`;
      if (ubiData[i][uIdR]) {
        mapUbicacionResponsableId[display] = ubiData[i][uIdR];
      }
    }

    // Leer Productos asumiendo la ubicación guardada en la columna "Ubicacion"
    const prodData = productSheet.getDataRange().getValues();
    const pH = prodData[0];
    const pUbi = pH.indexOf('Ubicacion');
    const pPlaca = pH.indexOf('Placa');
    const pMod = pH.indexOf('Modelo');
    const pEst = pH.indexOf('Estado');

    // Leer SIMCARDS
    const simData = simSheet.getDataRange().getValues();
    const sH = simData[0];
    const sUbi = sH.indexOf('Ubicacion');
    const sNum = sH.indexOf('Número');
    const sOp = sH.indexOf('Operador');
    const sEst = sH.indexOf('Estado');

    // Construir reporte consolidado
    // Estructura: array de objetos { responsableId, responsableNombre, activos: [], ubicaciones: Set }
    const reporteMap = {};

    prodData.slice(1).forEach(row => {
      if(row[pEst] === 'baja_activo') return; // no incluir bajas
      const ubiDest = row[pUbi] || '';
      const respId = mapUbicacionResponsableId[ubiDest];
      
      if(respId && mapResponsables[respId]) {
        if(!reporteMap[respId]) {
          reporteMap[respId] = { nombre: mapResponsables[respId], activos() { return this._activos; }, _activos: [] };
        }
        reporteMap[respId]._activos.push({
          tipo: 'Dispositivo',
          detalle: `${row[pPlaca]} - ${row[pMod]}`,
          ubicacion: ubiDest
        });
      }
    });

    simData.slice(1).forEach(row => {
      if(row[sEst] === 'Baja') return; // no incluir bajas
      const ubiDest = row[sUbi] || '';
      const respId = mapUbicacionResponsableId[ubiDest];
      
      if(respId && mapResponsables[respId]) {
        if(!reporteMap[respId]) {
          reporteMap[respId] = { nombre: mapResponsables[respId], activos() { return this._activos; }, _activos: [] };
        }
        reporteMap[respId]._activos.push({
          tipo: 'SIM',
          detalle: `${row[sNum]} (${row[sOp]})`,
          ubicacion: ubiDest
        });
      }
    });

    // Convertir objeto a Array para facilitar uso frontend
    const resultados = [];
    for(const key in reporteMap) {
      resultados.push({
        idResponsable: key,
        nombre: reporteMap[key].nombre,
        activos: reporteMap[key]._activos
      });
    }

    return { success: true, data: resultados };
  } catch(error) {
    Logger.log('Error en getInventarioPorResponsable: ' + error);
    return { success: false, message: error.toString(), data: [] };
  }
}


// Validar si una ubicación existe y está activa en el maestro
function isValidLocation(displayName) {
  try {
    const ss = SpreadsheetApp.openById(SHEET_ID);
    const sheet = ss.getSheetByName('Ubicaciones');
    if (!sheet) return false;

    const data = sheet.getDataRange().getValues();
    if (data.length < 2) return false;

    const headers = data[0];
    const colCodigo = headers.indexOf('Codigo');
    const colNombre = headers.indexOf('Nombre');
    const colActiva = headers.indexOf('Activa');

    if (colCodigo === -1 || colNombre === -1 || colActiva === -1) return false;

    return data.slice(1).some(r => {
      const display = `${r[colCodigo]} ${r[colNombre]}`;
      const activaVal = (r[colActiva] || '').toString().toUpperCase();
      const isActiva = activaVal === 'SI' || activaVal === 'SÍ' || activaVal === 'TRUE';
      return display === displayName && isActiva;
    });
  } catch (e) {
    Logger.log('Error en isValidLocation: ' + e);
    return false;
  }
}

// ================= PRODUCTOS =================
function getProductosParaMovimientos() {
  try {
    const ss = SpreadsheetApp.openById(SHEET_ID);
    const sheet = ss.getSheetByName('Productos');
    if (!sheet) {
      Logger.log('⚠ Hoja "Productos" no encontrada');
      return [];
    }
    
    const values = sheet.getDataRange().getValues();
    if (values.length < 2) return [];

    const headers = values[0];
    const rows = values.slice(1);

    const col = name => headers.indexOf(name);
    const colFecha = col('Fecha de Ingreso') !== -1 ? col('Fecha de Ingreso') : col('FechaAlta');

    return rows
      .filter(r => r.some(c => c !== '' && c !== null))
      .map(r => ({
        placa: r[col('Placa')],
        tipo: r[col('Tipo')],
        marca: r[col('Marca')],
        modelo: r[col('Modelo')],
        serial: r[col('Serial')],
        estado: r[col('Estado')],
        ubicacion: r[col('Ubicacion')],
        sim1: r[col('SIM 1')] ? r[col('SIM 1')].toString() : '',
        sim2: r[col('SIM 2')] ? r[col('SIM 2')].toString() : '',
        fechaAlta: (colFecha !== -1 && r[colFecha]) ? 
          (r[colFecha] instanceof Date ? r[colFecha].toISOString() : r[colFecha]) : null,
        archivoFacturaUrl: r[col('Archivo Factura')] || ''
      }));
  } catch (error) {
    Logger.log('🔴 Error en getProductosParaMovimientos: ' + error.toString());
    return []; // Retornar array vacío en lugar de null
  }
}

// ================= SIMCARDS =================
function getSimCards() {
  try {
    const ss = SpreadsheetApp.openById(SHEET_ID);
    const sheet = ss.getSheetByName('SIMCARDS');
    if (!sheet) return [];

    const data = sheet.getDataRange().getValues();
    if (data.length < 2) return [];

    const headers = data[0];
    const rows = data.slice(1);
    const col = name => headers.indexOf(name);

    return rows.map(r => ({
      idSim: r[col('ID SIM')],
      iccid: r[col('ICCID')],
      numero: r[col('Número')],
      operador: r[col('Operador')],
      estado: r[col('Estado')] || 'Bodega',
      placaEquipo: r[col('Placa Equipo')] || '',
      ubicacion: r[col('Ubicacion')] || ''
    }));
  } catch (error) {
    Logger.log('Error en getSimCards: ' + error);
    return [];
  }
}

// Agregar nueva SIM card
function addSimCard(sim) {
  const lock = LockService.getScriptLock();
  try {
    lock.waitLock(30000);
    const ss = SpreadsheetApp.openById(SHEET_ID);
    const sheet = ss.getSheetByName('SIMCARDS');

    // Validación de duplicados por ICCID y Número
    const data = sheet.getDataRange().getValues();
    const headers = data[0];
    const colICCID = headers.indexOf('ICCID');
    const colNumero = headers.indexOf('Número');
    
    for (let i = 1; i < data.length; i++) {
      if (data[i][colICCID] && data[i][colICCID].toString() === sim.iccid) {
        return { success: false, message: `❌ Error: El ICCID "${sim.iccid}" ya está registrado.` };
      }
      if (data[i][colNumero] && data[i][colNumero].toString() === sim.numero.toString()) {
        return { success: false, message: `❌ Error: El número telefónico "${sim.numero}" ya existe en el sistema.` };
      }
    }

    const idSim = 'SIM-' + Date.now();
    sheet.appendRow([
      idSim,
      sim.iccid,
      sim.numero,
      sim.operador,
      'Bodega', // Estado inicial
      '', // Sin placa asignada
      sim.ubicacion || 'BODEGA TI' // Ubicación inicial
    ]);

    // ✅ REGISTRO DE MOVIMIENTO INICIAL (Ingreso de SIM)
    const movementSheet = ss.getSheetByName('movimientos');
    if (movementSheet) {
      movementSheet.appendRow([
        'MOV-' + Date.now(),
        new Date(),
        '', // Sin placa de equipo
        'Ingreso de SIM',
        'PROVEEDOR',
        sim.ubicacion || 'BODEGA TI',
        'Sistema',
        'Ingreso inicial de SIM Card',
        idSim,
        sim.numero,
        sim.operador,
        '', // Archivo Soporte
        'Recibido', // Estado Envío
        'Sistema', // Usuario Recibe
        new Date() // Fecha Recepción
      ]);
    }

    return { success: true, message: 'SIM Card registrada correctamente con su ubicación inicial' };
  } catch (error) {
    return { success: false, message: error.toString() };
  } finally {
    lock.releaseLock();
  }
}

// Obtener usuarios activos para dropdowns
function getUsuariosActivos() {
  try {
    const ss = SpreadsheetApp.openById(SHEET_ID);
    const sheet = ss.getSheetByName('Usuarios');
    
    if (!sheet) return [];
    
    const data = sheet.getDataRange().getValues();
    
    if (data.length < 2) return []; // Solo header
    
    return data.slice(1) // Saltar header
      .filter(row => row[3] === 'Activo') // Solo activos (columna Estado)
      .map(row => ({
        nombre: row[0],
        cargo: row[1],
        area: row[2]
      }));
  } catch (error) {
    Logger.log('Error en getUsuariosActivos: ' + error);
    return [];
  }
}

// Agregar nuevo producto
function addProduct(product) {
  Logger.log('🟢 Iniciando addProduct: ' + JSON.stringify(product));
  const lock = LockService.getScriptLock();
  try {
    lock.waitLock(30000);
    const ss = SpreadsheetApp.openById(SHEET_ID);
    
    // Asegurar que las hojas están actualizadas (especialmente columnas nuevas)
    initializeSheets();
    
    let sheet = ss.getSheetByName('Productos');
    if (!sheet) {
      return { success: false, message: '❌ No se pudo encontrar o crear la hoja de Productos.' };
    }

    // ✅ VALIDACIÓN DE PLACAS DUPLICADAS
    const placa = product.placa.trim().toUpperCase();
    const data = sheet.getDataRange().getValues();
    
    for (let i = 1; i < data.length; i++) {
      if (data[i][0] && data[i][0].toString().toUpperCase() === placa) {
        return {
          success: false,
          message: `❌ La placa "${placa}" ya está registrada en el sistema.`
        };
      }
    }

    // ✅ VALIDACIÓN DE UBICACIÓN MAESTRA
    if (product.ubicacion && !isValidLocation(product.ubicacion)) {
      return {
        success: false,
        message: `❌ La ubicación "${product.ubicacion}" no es válida o no está activa.`
      };
    }

    const fechaAlta = new Date();

    // ✅ BUG FIX: appendRow ahora incluye las 10 columnas correctas (SIM 1, SIM 2, Fecha de Ingreso)
    sheet.appendRow([
      placa,
      product.tipo,
      '', // Marca se eliminó de la UI para simplificar
      product.modelo,
      product.serial,
      'disponible', // ✅ Estado automático
      product.ubicacion || '',
      '', // SIM 1 (vacía al inicio)
      '', // SIM 2 (vacía al inicio)
      fechaAlta,
      product.archivoFacturaUrl || ''
    ]);

    // ✅ REGISTRO AUTOMÁTICO DE MOVIMIENTO INICIAL
    const movementSheet = ss.getSheetByName('movimientos');
    const idMovimiento = 'MOV-' + Date.now();
    if (movementSheet) {
      movementSheet.appendRow([
        idMovimiento,
        fechaAlta,
        placa,
        'Ingreso por Compra',
        'PROVEEDOR',
        product.ubicacion || '',
        product.usuario || 'Sistema',
        'Registro inicial del activo',
        '', // ID_SIM
        '', // Número SIM
        '', // Operador
        product.archivoFacturaUrl || '', // Archivo Soporte
        'Recibido', // Estado Envío
        product.usuario || 'Sistema', // Usuario Recibe
        fechaAlta // Fecha Recepción
      ]);
    }

    // ✅ ENVIAR CORREO DE NOTIFICACIÓN
    try {
      const movementInfo = {
        tipoMovimiento: 'Ingreso por Compra',
        placa: placa,
        ubicacionDestino: product.ubicacion || '',
        usuario: product.usuario || 'Sistema',
        observaciones: 'Registro inicial del activo',
        serial: product.serial || '',
        archivoSoporteUrl: product.archivoFacturaUrl || '' // ✅ Incluir documento en correo
      };
      const productName = `${product.tipo} ${product.modelo}`;
      sendMovementEmail(idMovimiento, movementInfo, productName, fechaAlta);
    } catch (e) {
      Logger.log('Error enviando correo inicial: ' + e.toString());
    }

    return {
      success: true,
      message: 'Producto agregado correctamente con su registro inicial',
      placa: placa
    };

  } catch (error) {
    return {
      success: false,
      message: error.toString()
    };
  } finally {
    lock.releaseLock();
  }
}


// Obtener todos los movimientos
function getMovements() {
  try {
    const ss = SpreadsheetApp.openById(SHEET_ID);
    const movementSheet = ss.getSheetByName('movimientos');
    const productSheet = ss.getSheetByName('Productos');
    
    if (!movementSheet) return [];
    
    const lastRow = movementSheet.getLastRow();
    if (lastRow <= 1) return [];

    const moveData = movementSheet.getRange(2, 1, lastRow - 1, movementSheet.getLastColumn()).getValues();
    
    // ✅ BUG FIX: Verificar que productSheet exista antes de acceder a sus datos
    const modelMap = {};
    if (productSheet) {
      const productData = productSheet.getDataRange().getValues();
      if (productData.length > 1) {
        const pHeaders = productData[0];
        const colPlaca = pHeaders.indexOf('Placa');
        const colModelo = pHeaders.indexOf('Modelo');
        
        productData.slice(1).forEach(row => {
          if (row[colPlaca]) {
            modelMap[row[colPlaca].toString()] = row[colModelo];
          }
        });
      }
    }

    return moveData
      .filter(row => row[0] !== '') // Filtrar filas vacías si el ID es vacío
      .reverse()
      .map(row => ({
        idMovimiento: row[0],
        fecha: row[1] ? new Date(row[1]).toISOString() : null,
        placa: row[2],
        tipoMovimiento: row[3],
        ubicacionOrigen: row[4],
        ubicacionDestino: row[5], // Ojo: index 5 es destino, 4 es origen
        usuario: row[6],
        observaciones: row[7],
        modelo: modelMap[row[2]] || 'N/A', // Enriquecer con modelo
        archivoSoporteUrl: row[11] || '', // NUEVA COLUMNA
        estadoEnvio: row[12] || 'Recibido',
        usuarioRecibe: row[13] || '',
        fechaRecepcion: row[14] ? new Date(row[14]).toISOString() : null,
        archivoRecepcionUrl: row[15] || '' 
      }));
  } catch (error) {
    Logger.log('Error en getMovements: ' + error.toString());
    throw new Error('Error al obtener movimientos: ' + error.toString());
  }
}

// Registrar movimiento
function addMovement(movement) {
  const lock = LockService.getScriptLock();
  try {
    lock.waitLock(30000); // Esperar hasta 30 segundos

    // ✅ Excluir retiros de SIM de la validación de ubicación maestra del equipo,
    // ya que la SIM puede ir a cualquier ubicación (incluso diferente al equipo).
    const tiposExentosValidacion = ['retiro_sim', 'retiro_total_sim'];
    if (movement.ubicacionDestino && !tiposExentosValidacion.includes(movement.tipoMovimiento) && !isValidLocation(movement.ubicacionDestino)) {
      return {
        success: false,
        message: `❌ La ubicación de destino "${movement.ubicacionDestino}" no es válida.`
      };
    }

    const ss = SpreadsheetApp.openById(SHEET_ID);
    let movementSheet = ss.getSheetByName('movimientos');
    let productSheet = ss.getSheetByName('Productos');

    if (!movementSheet || !productSheet) {
      initializeSheets();
      movementSheet = ss.getSheetByName('movimientos');
      productSheet = ss.getSheetByName('Productos');
    }

    const idMovimiento = 'MOV-' + Date.now();
    const fecha = new Date();

    // Leer datos del producto para validaciones previas al registro
    const data = productSheet.getDataRange().getValues();
    const headers = data[0];
    const colPlaca = headers.indexOf('Placa');
    const colUbicacion = headers.indexOf('Ubicacion');
    const colEstado = headers.indexOf('Estado');
    const colSIM1 = headers.indexOf('SIM 1');
    const colSIM2 = headers.indexOf('SIM 2');

    let productoFila = -1;
    let sim1Actual = '';
    let sim2Actual = '';

    for (let i = 1; i < data.length; i++) {
      if (data[i][colPlaca] === movement.placa) {
        productoFila = i;
        sim1Actual = data[i][colSIM1] ? data[i][colSIM1].toString() : '';
        sim2Actual = data[i][colSIM2] ? data[i][colSIM2].toString() : '';
        break;
      }
    }

    // ============================================================
    // REGLA DE NEGOCIO: baja_activo requiere que el equipo no
    // tenga SIMs activas. El proceso es cerrado y obligatorio:
    // primero se retiran las SIMs, luego se da de baja el activo.
    // ============================================================
    if (movement.tipoMovimiento === 'baja_activo') {
      if (sim1Actual || sim2Actual) {
        const simsActivas = [sim1Actual, sim2Actual].filter(s => s).join(', ');
        return {
          success: false,
          message: `❌ No se puede dar de baja el activo. El equipo tiene SIM(s) activa(s): ${simsActivas}. Debe retirarlas primero usando "Retiro de SIM" o "Retiro Total de SIMs" antes de proceder con la baja.`
        };
      }
    }

    const esTrasladoSolo = (movement.tipoMovimiento === 'traslado_sim_solo');
    const placaFinal = esTrasladoSolo ? '' : movement.placa;

    // Registrar el movimiento en la hoja de movimientos
    // Un movimiento siempre entra "En Tránsito" a menos que sea un retiro de baja o no requiera confirmación
    let estadoEnvio = 'En Tránsito';
    if (['baja_activo', 'retiro_sim', 'retiro_total_sim'].includes(movement.tipoMovimiento)) {
       estadoEnvio = 'Recibido'; 
    }

    movementSheet.appendRow([
      idMovimiento,
      fecha,
      placaFinal,
      movement.tipoMovimiento,
      movement.ubicacionOrigen,
      movement.ubicacionDestino,
      movement.usuario,
      movement.observaciones || '',
      movement.idSim || '',
      movement.numeroSim || '',
      movement.operador || '',
      movement.archivoSoporteUrl || '',
      estadoEnvio,
      '', // Usuario Recibe
      ''  // Fecha Recepción
    ]);

    let productName = 'Desconocido';

    // Si es un traslado de SIM sola, el equipo no es relevante para el estado
    if (movement.tipoMovimiento === 'traslado_sim_solo') {
      if (movement.iccidSim) {
        updateSimStatus(movement.iccidSim, 'Bodega', '', movement.ubicacionDestino);
        productName = `SIM: ${movement.numeroSim}`;
      }
    }

    if (productoFila !== -1) {
      const tipo = movement.tipoMovimiento;

      // ============================================================
      // ESTADO DEL DISPOSITIVO
      // El estado del dispositivo es INDEPENDIENTE de si tiene SIMs.
      // Un equipo puede estar "asignado" sin SIM (ej: impresora, teléfono WiFi).
      // retiro_sim y retiro_total_sim NO cambian el estado del dispositivo.
      // ============================================================
      const estadosAsignados = ['traslado_regional', 'asignacion_oficina', 'prestamo', 'asignacion_sim', 'cambio_sim'];
      const estadosDisponibles = ['ingreso_compra', 'retorno_soporte', 'reingreso_proveedor', 'devolucion'];
      // retiro_sim y retiro_total_sim se omiten intencionalmente: no cambian el estado del equipo.

      let nuevoEstadoEquipo = null;
      if (estadosAsignados.includes(tipo)) nuevoEstadoEquipo = 'asignado';
      else if (estadosDisponibles.includes(tipo)) nuevoEstadoEquipo = 'disponible';
      else if (tipo === 'baja_activo') nuevoEstadoEquipo = 'baja_activo';
      else if (tipo === 'envio_garantia') nuevoEstadoEquipo = 'reparacion';

      if (nuevoEstadoEquipo) {
        productSheet.getRange(productoFila + 1, colEstado + 1).setValue(nuevoEstadoEquipo);
      }

      // Actualizar ubicación del dispositivo (solo si no es retiro de SIM, retiro total, traslado solo, cambio de SIM, ni asignación de SIM — el equipo es el ancla)
      const tiposAncla = ['retiro_sim', 'retiro_total_sim', 'traslado_sim_solo', 'cambio_sim', 'asignacion_sim'];
      if (!tiposAncla.includes(tipo)) {
        productSheet.getRange(productoFila + 1, colUbicacion + 1).setValue(movement.ubicacionDestino);
      }

      // ============================================================
      // LÓGICA DE SIM CARDS
      // Estado y ubicación de la SIM los elige el usuario explícitamente.
      // La ubicación de la SIM puede ser diferente a la del equipo.
      // Estados válidos de SIM: 'Activa', 'Bodega', 'Baja'
      // ============================================================

      if (tipo === 'asignacion_sim' || tipo === 'cambio_sim') {
        if (movement.iccidSim) {

          if (tipo === 'asignacion_sim') {
            // ============================================================
            // ASIGNACION DE SIM: agregar una SIM nueva al equipo
            // ============================================================
            if (sim1Actual && sim2Actual) {
              return { success: false, message: '\u274c El equipo ya tiene el m\u00e1ximo de 2 SIMs asignadas. Use "Cambio de SIM" si desea reemplazar una.' };
            }
            // La SIM asignada hereda la ubicación ACTUAL del equipo (Herencia molecule de Origen)
            updateSimStatus(movement.iccidSim, 'Activa', movement.placa, movement.ubicacionOrigen);
            // Colocar en el primer slot libre
            if (!sim1Actual) {
              productSheet.getRange(productoFila + 1, colSIM1 + 1).setValue(movement.numeroSim);
            } else {
              productSheet.getRange(productoFila + 1, colSIM2 + 1).setValue(movement.numeroSim);
            }

          } else {
            // ============================================================
            // CAMBIO DE SIM: reemplazar una SIM espec\u00edfica del equipo
            // - movement.simAReemplazar: n\u00famero de la SIM que sale
            // - La SIM saliente queda en Bodega (disponible para reasignar)
            // - La nueva SIM ocupa el mismo slot que la saliente
            // ============================================================
            const simAReemplazar = movement.simAReemplazar ? movement.simAReemplazar.toString() : '';
            if (!simAReemplazar) {
              return { success: false, message: '\u274c Debe indicar cu\u00e1l SIM del equipo desea reemplazar.' };
            }
            if (sim1Actual.toString() !== simAReemplazar && sim2Actual.toString() !== simAReemplazar) {
              return { success: false, message: `\u274c La SIM ${simAReemplazar} no est\u00e1 asignada a este equipo.` };
            }
            // Liberar la SIM saliente -> pasa a la ubicación de destino (Bodega especificada)
            updateSimStatusByNumero(simAReemplazar, 'Bodega', '', movement.ubicacionDestino);
            // Activar la nueva SIM en la ubicación ACTUAL del equipo (Herencia molecule de Origen)
            updateSimStatus(movement.iccidSim, 'Activa', movement.placa, movement.ubicacionOrigen);
            // Colocar la nueva SIM en el mismo slot que ocupaba la saliente
            if (sim1Actual.toString() === simAReemplazar) {
              productSheet.getRange(productoFila + 1, colSIM1 + 1).setValue(movement.numeroSim);
            } else {
              productSheet.getRange(productoFila + 1, colSIM2 + 1).setValue(movement.numeroSim);
            }
          }
        }

      } else if (tipo === 'retiro_sim') {
        // ============================================================
        // RETIRO DE UNA SIM INDIVIDUAL
        // - El usuario elige la ubicación destino de la SIM (puede ser
        //   diferente a la del equipo: otra bodega, otra oficina, etc.)
        // - El usuario elige el nuevo estado de la SIM (Bodega o Baja)
        // - El estado del equipo NO cambia (puede seguir asignado sin SIM)
        // Campos esperados del frontend: movement.nuevoEstadoSim, movement.ubicacionSim
        // ============================================================
        const numeroARetirar = movement.numeroSim;
        const nuevoEstadoSim = movement.nuevoEstadoSim || 'Bodega';
        const ubicacionSim = movement.ubicacionSim || movement.ubicacionDestino;

        if (numeroARetirar) {
          updateSimStatusByNumero(numeroARetirar, nuevoEstadoSim, '', ubicacionSim);
          if (sim1Actual === numeroARetirar.toString()) {
            productSheet.getRange(productoFila + 1, colSIM1 + 1).setValue('');
          } else if (sim2Actual === numeroARetirar.toString()) {
            productSheet.getRange(productoFila + 1, colSIM2 + 1).setValue('');
          }
        }

      } else if (tipo === 'retiro_total_sim') {
        // ============================================================
        // RETIRO DE TODAS LAS SIMs
        // - Cada SIM puede ir a una ubicación y estado diferente.
        // - El estado del equipo NO cambia automáticamente.
        // Campos esperados del frontend:
        //   movement.sim1NuevoEstado, movement.sim1UbicacionDestino
        //   movement.sim2NuevoEstado, movement.sim2UbicacionDestino
        // ============================================================
        const nuevoEstadoSim1 = movement.sim1NuevoEstado || 'Bodega';
        const ubicacionSim1 = movement.sim1UbicacionDestino || movement.ubicacionDestino;
        const nuevoEstadoSim2 = movement.sim2NuevoEstado || 'Bodega';
        const ubicacionSim2 = movement.sim2UbicacionDestino || movement.ubicacionDestino;

        if (sim1Actual) updateSimStatusByNumero(sim1Actual, nuevoEstadoSim1, '', ubicacionSim1);
        if (sim2Actual) updateSimStatusByNumero(sim2Actual, nuevoEstadoSim2, '', ubicacionSim2);
        productSheet.getRange(productoFila + 1, colSIM1 + 1, 1, 2).setValues([['', '']]);

      } else {
        // Para cualquier otro movimiento del equipo (traslado, etc.),
        // las SIMs activas heredan la nueva ubicación del equipo.
        if (sim1Actual) updateSimStatusByNumero(sim1Actual, 'Activa', movement.placa, movement.ubicacionDestino);
        if (sim2Actual) updateSimStatusByNumero(sim2Actual, 'Activa', movement.placa, movement.ubicacionDestino);
      }

      productName = `${data[productoFila][headers.indexOf('Tipo')]} ${data[productoFila][headers.indexOf('Modelo')]}`;
    }

    // Enviar correo
    sendMovementEmail(idMovimiento, movement, productName, fecha);

    return { success: true, message: 'Movimiento registrado correctamente' };
  } catch (error) {
    return { success: false, message: error.toString() };
  } finally {
    lock.releaseLock();
  }
}

// Enviar correo con PDF del movimiento
function sendMovementEmail(idMovimiento, movement, productName, fecha) {
  try {
    const userEmail = Session.getActiveUser().getEmail();
    
    const htmlBody = `
      <!DOCTYPE html>
      <html>
      <head>
        <style>
          body { font-family: Arial, sans-serif; margin: 0; padding: 20px; background-color: #f4f4f4; }
          .container { max-width: 600px; margin: 0 auto; background: white; padding: 30px; border-radius: 10px; }
          .header { text-align: center; border-bottom: 3px solid #16A085; padding-bottom: 20px; margin-bottom: 30px; }
          .logo { max-width: 150px; margin-bottom: 15px; }
          .company-name { color: #2C3E50; font-size: 24px; font-weight: bold; margin: 10px 0; }
          .info-section { margin: 20px 0; }
          .info-label { color: #16A085; font-weight: bold; margin-top: 15px; }
          .info-value { color: #2C3E50; margin: 5px 0; padding: 10px; background: #ECF0F1; border-radius: 5px; }
          .footer { margin-top: 30px; padding-top: 20px; border-top: 2px solid #ECF0F1; text-align: center; color: #7F8C8D; font-size: 12px; }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="header">
            <img src="${COMPANY_LOGO}" alt="Logo" class="logo">
            <div class="company-name">${COMPANY_NAME}</div>
            <div>${COMPANY_ADDRESS}</div>
            <div>Tel: ${COMPANY_PHONE}</div>
          </div>
          
          <h2 style="color: #16A085; text-align: center;">Registro de Movimiento de Inventario</h2>
          
          <div class="info-section">
            <div class="info-label">ID Movimiento:</div>
            <div class="info-value">${idMovimiento}</div>
            
            <div class="info-label">Fecha y Hora:</div>
            <div class="info-value">${Utilities.formatDate(fecha, Session.getScriptTimeZone(), 'dd/MM/yyyy HH:mm:ss')}</div>
            
            <div class="info-label">Tipo de Movimiento:</div>
            <div class="info-value">${movement.tipoMovimiento}</div>
            
            <div class="info-label">Placa de Inventario:</div>
            <div class="info-value">${movement.placa}</div>
            
            <div class="info-label">Producto:</div>
            <div class="info-value">${productName}</div>
            
            <div class="info-label">Serial:</div>
            <div class="info-value">${movement.serial || 'N/A'}</div>
            
            <div class="info-label">Ubicación Destino:</div>
            <div class="info-value">${movement.ubicacionDestino}</div>

            <div class="info-label">Usuario Responsable:</div>
            <div class="info-value">${movement.usuario}</div>
            
            <div class="info-label">Observaciones:</div>
            <div class="info-value">${movement.observaciones || 'N/A'}</div>

            ${movement.archivoSoporteUrl ? `
            <div class="info-label">📎 Documento Soporte:</div>
            <div class="info-value">
              <a href="${movement.archivoSoporteUrl}" target="_blank" style="color: #16A085; text-decoration: none; font-weight: bold;">
                Ver Documento Adjunto
              </a>
            </div>` : ''}
          </div>
          
          <div class="footer">
            <p>Este es un correo automático del Sistema de Inventario</p>
            <p>${COMPANY_NAME} - ${COMPANY_ADDRESS}</p>
            <p>Tel: ${COMPANY_PHONE}</p>
          </div>
        </div>
      </body>
      </html>
    `;
    
    // Crear PDF
    const pdfBlob = Utilities.newBlob(htmlBody, 'text/html', 'movimiento.html')
      .getAs('application/pdf')
      .setName(`Movimiento_${idMovimiento}.pdf`);
    
    // Enviar a los destinatarios configurados
    const notificationEmails = getNotificationEmails();
    
    // ✅ NOTIFICACIÓN ESPECIAL: Baja de Activo
    if (movement.tipoMovimiento === 'baja_activo' && EMAIL_NOTIFICACION_AMBIENTAL && EMAIL_NOTIFICACION_AMBIENTAL.includes('@')) {
      notificationEmails.push(EMAIL_NOTIFICACION_AMBIENTAL);
    }

    // Si no hay correos configurados, enviar al menos al usuario activo
    if (notificationEmails.length === 0) notificationEmails.push(userEmail);
    const recipients = notificationEmails.join(',');
    
    MailApp.sendEmail({
      to: recipients,
      subject: `Movimiento de Inventario - ${idMovimiento}`,
      htmlBody: htmlBody,
      attachments: [pdfBlob]
    });
    
    return true;
  } catch (error) {
    Logger.log('Error al enviar correo: ' + error.toString());
    return false;
  }
}

// ================= ACUSE DE RECIBO =================
function confirmarRecepcion(idMovimiento, usuarioActual, urlSoporte) {
  const lock = LockService.getScriptLock();
  try {
    lock.waitLock(30000); // Bloqueo anti-colisión
    const ss = SpreadsheetApp.openById(SHEET_ID);
    const sheet = ss.getSheetByName('movimientos');
    if (!sheet) return { success: false, message: 'Hoja de movimientos no encontrada.' };

    const data = sheet.getDataRange().getValues();
    // Buscar la fila por el ID del movimiento (Columna A)
    for (let i = 1; i < data.length; i++) {
       if (data[i][0] === idMovimiento) {
          const colEstadoEnvio = 13;   // Columna M
          const colUsuarioRecibe = 14; // Columna N
          const colFechaRecepción = 15; // Columna O
          const colArchivoRecepcion = 16; // Columna P
          
          sheet.getRange(i + 1, colEstadoEnvio).setValue('Recibido');
          sheet.getRange(i + 1, colUsuarioRecibe).setValue(usuarioActual);
          sheet.getRange(i + 1, colFechaRecepción).setValue(new Date());
          
          if (urlSoporte) {
             sheet.getRange(i + 1, colArchivoRecepcion).setValue(urlSoporte);
          }
          
          return { success: true, message: 'Acuse de recibo registrado exitosamente.' };
       }
    }
    return { success: false, message: 'Movimiento no encontrado para el acuse de recibo.' };
  } catch (error) {
    return { success: false, message: 'Error confirmando recepción: ' + error.toString() };
  } finally {
    lock.releaseLock();
  }
}

// ================= HELPERS SIM =================

// Actualizar estado de una SIM por ICCID
function updateSimStatus(iccid, nuevoEstado, placa, nuevaUbicacion) {
  const lock = LockService.getScriptLock();
  try {
    lock.waitLock(30000);
    const ss = SpreadsheetApp.openById(SHEET_ID);
    const sheet = ss.getSheetByName('SIMCARDS');
    if (!sheet) return false;

    const data = sheet.getRange(1, 1, sheet.getLastRow(), sheet.getLastColumn()).getValues();
    const headers = data[0];
    const colICCID = headers.indexOf('ICCID');
    const colEstado = headers.indexOf('Estado');
    const colPlaca = headers.indexOf('Placa Equipo');
    const colUbicacion = headers.indexOf('Ubicacion');

    if (colICCID === -1 || colEstado === -1 || colPlaca === -1) return false;

    for (let i = 1; i < data.length; i++) {
      if (data[i][colICCID] && data[i][colICCID].toString() === iccid.toString()) {
        sheet.getRange(i + 1, colEstado + 1).setValue(nuevoEstado);
        sheet.getRange(i + 1, colPlaca + 1).setValue(placa || '');
        if (colUbicacion !== -1 && nuevaUbicacion) {
          sheet.getRange(i + 1, colUbicacion + 1).setValue(nuevaUbicacion);
        }
        return true;
      }
    }
    return false;
  } catch (e) {
    Logger.log('Error en updateSimStatus: ' + e);
    return false;
  } finally {
    lock.releaseLock();
  }
}

/**
 * Función de utilidad para limpiar fechas que se hayan guardado accidentalmente
 * en las columnas SIM 1 o SIM 2 de la hoja Productos.
 * ✅ BUG FIX: Actualizada para usar los nombres de columna actuales ('SIM 1', 'SIM 2')
 * en lugar del nombre obsoleto 'SIM Asignada'.
 */
function cleanupSIMData() {
  try {
    const ss = SpreadsheetApp.openById(SHEET_ID);
    const sheet = ss.getSheetByName('Productos');
    if (!sheet) return "Error: Hoja Productos no encontrada";
    
    const data = sheet.getDataRange().getValues();
    const headers = data[0];
    const colSIM1 = headers.indexOf('SIM 1');
    const colSIM2 = headers.indexOf('SIM 2');
    
    if (colSIM1 === -1 && colSIM2 === -1) return "Error: Columnas SIM 1 / SIM 2 no encontradas";
    
    let fixes = 0;
    for (let i = 1; i < data.length; i++) {
      if (colSIM1 !== -1 && data[i][colSIM1] instanceof Date) {
        sheet.getRange(i + 1, colSIM1 + 1).setValue('');
        fixes++;
      }
      if (colSIM2 !== -1 && data[i][colSIM2] instanceof Date) {
        sheet.getRange(i + 1, colSIM2 + 1).setValue('');
        fixes++;
      }
    }
    return `Limpieza completada. Se corrigieron ${fixes} celdas.`;
  } catch (e) {
    return "Error: " + e.toString();
  }
}

/**
 * Obtiene la lista de correos que deben recibir notificaciones
 */
function getNotificationEmails() {
  try {
    const ss = SpreadsheetApp.openById(SHEET_ID);
    const sheet = ss.getSheetByName('Configuracion_Correos');
    if (!sheet) return [];
    
    const data = sheet.getDataRange().getValues();
    if (data.length < 2) return [];
    
    return data.slice(1)
      .filter(row => row[2] === 'SI' || row[2] === 'SÍ')
      .map(row => row[1])
      .filter(email => email && email.includes('@'));
  } catch (e) {
    Logger.log('Error en getNotificationEmails: ' + e);
    return [];
  }
}

/**
 * Obtiene los correos de los administradores
 */
function getAdminEmails() {
  try {
    const ss = SpreadsheetApp.openById(SHEET_ID);
    const sheet = ss.getSheetByName('Configuracion_Correos');
    if (!sheet) return [];
    
    const data = sheet.getDataRange().getValues();
    if (data.length < 2) return [];
    
    return data.slice(1)
      .filter(row => row[3] === 'SI' || row[3] === 'SÍ')
      .map(row => row[1])
      .filter(email => email && email.includes('@'));
  } catch (e) {
    Logger.log('Error en getAdminEmails: ' + e);
    return [];
  }
}

// ================= INTEGRACIÓN DRIVE =================

/**
 * Gestiona la carpeta de soportes (busca la configurada o crea una nueva)
 */
function getOrCreateFolder() {
  if (DRIVE_FOLDER_ID) {
    try {
      return DriveApp.getFolderById(DRIVE_FOLDER_ID);
    } catch (e) {
      Logger.log('Carpeta por ID no encontrada, creando una nueva...');
    }
  }
  
  const folderName = 'Soportes_Inventario';
  const folders = DriveApp.getFoldersByName(folderName);
  
  if (folders.hasNext()) {
    return folders.next();
  } else {
    return DriveApp.createFolder(folderName);
  }
}

/**
 * Sube un archivo en base64 a Drive
 */
function uploadFileToDrive(base64Data, fileName) {
  try {
    const folder = getOrCreateFolder();
    const contentType = base64Data.substring(base64Data.indexOf(":") + 1, base64Data.indexOf(";"));
    const bytes = Utilities.base64Decode(base64Data.split(",")[1]);
    const blob = Utilities.newBlob(bytes, contentType, fileName);
    
    const file = folder.createFile(blob);
    file.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
    
    return {
      success: true,
      url: file.getUrl(),
      id: file.getId()
    };
  } catch (e) {
    return { success: false, message: e.toString() };
  }
}

/**
 * Obtiene la lista de tipos de dispositivos activos
 */
function getTiposDispositivos() {
  try {
    const ss = SpreadsheetApp.openById(SHEET_ID);
    const sheet = ss.getSheetByName('Configuracion_Tipos');
    if (!sheet) return ['LAPTOP', 'TABLET', 'CELULAR', 'GPS', 'SIMCARD', 'RADIO', 'MODEM', 'OTRO'];
    
    const data = sheet.getDataRange().getValues();
    return data.slice(1)
      .filter(r => r[1] === 'ACTIVO')
      .map(r => r[0].toString().toUpperCase());
  } catch (e) {
    return ['LAPTOP', 'TABLET', 'CELULAR', 'GPS', 'SIMCARD', 'RADIO', 'MODEM', 'OTRO'];
  }
}

// Helper para actualizar por Número (usado en retiro)
function updateSimStatusByNumero(numero, nuevoEstado, placa, nuevaUbicacion) {
  const lock = LockService.getScriptLock();
  try {
    lock.waitLock(30000);
    const ss = SpreadsheetApp.openById(SHEET_ID);
    const sheet = ss.getSheetByName('SIMCARDS');
    if (!sheet) return false;

    const data = sheet.getRange(1, 1, sheet.getLastRow(), sheet.getLastColumn()).getValues();
    const headers = data[0];
    const colNumero = headers.indexOf('Número');
    const colEstado = headers.indexOf('Estado');
    const colPlaca = headers.indexOf('Placa Equipo');
    const colUbicacion = headers.indexOf('Ubicacion');

    if (colNumero === -1 || colEstado === -1 || colPlaca === -1) return false;

    for (let i = 1; i < data.length; i++) {
      if (data[i][colNumero] && data[i][colNumero].toString() === numero.toString()) {
        sheet.getRange(i + 1, colEstado + 1).setValue(nuevoEstado);
        sheet.getRange(i + 1, colPlaca + 1).setValue(placa || '');
        if (colUbicacion !== -1 && nuevaUbicacion) {
          sheet.getRange(i + 1, colUbicacion + 1).setValue(nuevaUbicacion);
        }
        return true;
      }
    }
    return false;
  } catch (e) {
    Logger.log('Error en updateSimStatusByNumero: ' + e);
    return false;
  } finally {
    lock.releaseLock();
  }
}

/**
 * Función principal de seguridad: Valida si el usuario actual de Google tiene permiso en la app
 * @return {Object} Resultado con flag de acceso y datos del usuario/rol
 */
function checkUserAccess() {
  try {
    const userEmail = Session.getActiveUser().getEmail();
    if (!userEmail) return { access: false, message: 'No se pudo identificar la cuenta de Google. Asegúrate de estar logueado.' };

    const ss = SpreadsheetApp.openById(SHEET_ID);
    const sheet = ss.getSheetByName('Usuarios');
    if (!sheet) {
      // Si no existe, la creamos con el usuario actual como Admin por seguridad inicial
      initializeSheets();
      // Pequeña espera para asegurar que la hoja se creó
      Utilities.sleep(500);
      return checkUserAccess(); 
    }

    const data = sheet.getDataRange().getValues();
    const headers = data[0];
    const colEmail = headers.indexOf('Email');
    const colEstado = headers.indexOf('Estado');
    const colRol = headers.indexOf('Rol');
    const colNombre = headers.indexOf('Nombre Completo');

    if (colEmail === -1 || colRol === -1) {
      return { access: false, message: 'Error de configuración: Columnas de seguridad (Email/Rol) no encontradas en Usuarios.' };
    }

    const userEmailLower = userEmail.toLowerCase().trim();

    for (let i = 1; i < data.length; i++) {
      const email = (data[i][colEmail] || '').toString().toLowerCase().trim();
      const estado = (data[i][colEstado] || '').toString().toLowerCase().trim();
      
      if (email === userEmailLower && estado === 'activo') {
        const userRole = (data[i][colRol] || 'CONSULTA').toString().toUpperCase();
        return {
          access: true,
          email: userEmail,
          nombre: data[i][colNombre] || userEmail,
          rol: userRole
        };
      }
    }

    return { 
      access: false, 
      message: `🚫 Acceso Denegado: Tu correo (${userEmail}) no está registrado o se encuentra inactivo. Por favor, contacta al administrador.` 
    };
  } catch (error) {
    Logger.log('Error en checkUserAccess: ' + error.toString());
    return { access: false, message: 'Error crítico en autenticación: ' + error.toString() };
  }
}