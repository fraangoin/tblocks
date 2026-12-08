import { app, BrowserWindow, dialog } from 'electron';
import { dirname, join } from 'path';
import { fileURLToPath } from 'url';
import isDev from 'electron-is-dev';
import { exec, spawn } from 'child_process';
import { ipcMain } from 'electron';
import { writeFileSync, unlinkSync, readFileSync, promises as fs, existsSync, mkdirSync, readdirSync, cpSync, rmSync } from 'fs';
import { transformScript } from './src/utils/CodeTransformer.js';
import os from 'os';
import { execSync } from 'child_process';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
let mainWindow;

function checkNodeInstalled() {
  try {
    const version = execSync('node --version', { encoding: 'utf8' }).trim();
    return { installed: true, version };
  } catch (error) {
    console.error('✗ Node.js NOT found');
    return { installed: false };
  }
}

// Función para traducir errores de WebDriverIO
function parseError(errorStr, errorLine, lines) {
  // Limpiar el error
  let errorMsg = errorStr
    .replace(/\[.*?\]/g, '')          // Prefijos
    .replace(/\x1B\[[\d;]*m/g, '')    // ANSI
    .trim();

  // Detectar y traducir errores específicos
  if (errorMsg.includes('to be displayed')) {
    const codeLine = lines[errorLine - 1];
    if (codeLine && codeLine.includes('.not.toBeDisplayed()')) {
      return 'Error: Elemento visible (se esperaba oculto)';
    }
    return 'Error: Elemento no visible';
  }

  if (errorMsg.includes('to have url')) {
    return 'Error: URL incorrecta';
  }

  if (errorMsg.includes('to exist')) {
    return 'Error: Elemento no existe';
  }

  if (errorMsg.includes('element not interactable')) {
    return 'Error: Elemento no interactuable';
  }

  // Timeout de Mocha: el caso de prueba superó mochaOpts.timeout (wdio.conf.js)
  if (/Timeout after \d+ms in/.test(errorMsg)) {
    return 'Error: El test superó el tiempo máximo de ejecución';
  }

  if (errorMsg.includes('timeout')) {
    return 'Error: Tiempo de espera excedido';
  }

  // Default para errores no reconocidos
  return 'Error no esperado';
}

function ejecutarTest(rutaArchivo, cantNavegadores, capturas) {
  return new Promise(async (resolve, reject) => {
    const basePath = app.isPackaged 
      ? join(process.resourcesPath, 'app')
      : __dirname;
    
    const wdioConfigPath = join(basePath, 'wdio.conf.js');
    const wdioCliPath = app.isPackaged
      ? join(basePath, 'node_modules', '@wdio', 'cli', 'bin', 'wdio.js')
      : join(__dirname, 'node_modules', '@wdio', 'cli', 'bin', 'wdio.js');

    try {
      // Usar 'node' del sistema
      const child = spawn('node', [wdioCliPath, wdioConfigPath, '--spec', rutaArchivo], {
        shell: true,
        cwd: basePath,
        env: { 
          ...process.env,
          NODE_PATH: join(basePath, 'node_modules'),
          PBLOCKS_CANT_NAVEGADORES: cantNavegadores.toString(),
          PBLOCKS_CAPTURAS: capturas ? 'true' : 'false'
        }
      });
    
      let stdout = '';
      let stderr = '';
      let hasOutput = false;
      
      child.stdout.on('data', (data) => {
        hasOutput = true;
        const output = data.toString();
        stdout += output;
      });
      
      child.stderr.on('data', (data) => {
        hasOutput = true;
        const error = data.toString();
        stderr += error;
      });

      child.on('close', (code) => {
        resolve({
          stdout: stdout || 'NO_STDOUT', 
          stderr: stderr || 'NO_STDERR', 
          exitCode: code,
          failed: code !== 0
        });
      });
      
      child.on('error', (error) => {
        console.error('[WDIO] Spawn error:', error);

        // Si el error es que no encuentra 'node', informar al usuario
        if (error.message.includes('ENOENT') || error.code === 'ENOENT') {
          dialog.showErrorBoxSync(
            'Node.js no encontrado',
            'Esta aplicación requiere Node.js instalado.\n\n' +
            'Por favor descargá e instalá Node.js desde:\n' +
            'https://nodejs.org\n\n' +
            'Versión recomendada: LTS (v20 o superior)'
          );
        }
        
        reject(error);
      });
      
    } catch (error) {
      console.error('[TEST] Error in ejecutarTest:', error);
      reject(error);
    }
  });
}

function parseTestResults(testFilePath, result) {
  const testContent = readFileSync(testFilePath, 'utf-8');
  const lines = testContent.split('\n');
  
  // Extraer todos los it() con sus líneas
  const testCases = [];
  lines.forEach((line, index) => {
    if (line.trim().startsWith('it(')) {
      // Extraer nombre: it("test case 1", async () => {
      const match = line.match(/it\("(.+?)",/);
      testCases.push({
        name: match ? match[1] : 'Test',
        startLine: index + 1,
        endLine: null,
        blocks: []
      });
    }
  });
  
  // Calcular endLine de cada testCase (hasta el próximo it() o final)
  testCases.forEach((tc, i) => {
    if (i < testCases.length - 1) {
      tc.endLine = testCases[i + 1].startLine - 1;
    } else {
      tc.endLine = lines.length;
    }
  });
  
  // Extraer bloques y asociarlos a su testCase
  lines.forEach((line, index) => {
    if (line.includes('// BLOCK:')) {
      const match = line.match(/\/\/ BLOCK: (.+?) - (.+?) - (.+)/);
      if (match) {
        const block = {
          lineNumber: index + 1,
          type: match[1].trim(),
          file: match[2].trim(),
          browser: match[3].trim()
        };
        
        // Encontrar a qué testCase pertenece
        const tc = testCases.find(t => block.lineNumber > t.startLine && block.lineNumber < t.endLine);
        if (tc) {
          tc.blocks.push(block);
        }
      }
    }
  });


  // Encontrar TODOS los errores (no solo uno)
  const errors = [];

  if (result.failed) {
    const output = result.stdout || '';
    const outputLines = output.split('\n');

    // Detectar si hay "X failing" en el output
    const failingMatch = output.match(/(\d+) failing/);
    if (failingMatch) {
      // Si hay "failing" pero no encontramos stack trace con temp-test.js,
      // marcar el último bloque del test como fallido
      const hasStackTrace = outputLines.some(line => line.includes('temp-test.js:'));

      if (!hasStackTrace) {
        // Error genérico - buscar mensaje de error
        // Recorrer desde el final: el error real lo informa el reporter al terminar,
        // y antes puede haber advertencias internas de WebdriverIO que también dicen "Error:"
        let errorMsg = 'Test falló';
        for (let i = outputLines.length - 1; i >= 0; i--) {
          const line = outputLines[i];
          if (line.includes("Can't call") && line.includes("wasn't found")) {
            errorMsg = 'Error: Elemento no encontrado';
            break;
          }
          if (line.includes('Error:')) {
            errorMsg = parseError(line, 0, lines);
            break;
          }
        }

        // Marcar error en la última línea del test (aproximación)
        errors.push({
          line: lines.length,
          message: errorMsg
        });
      }
    }
    
    // Buscar todos los stack traces
    outputLines.forEach((line, index) => {
      const stackMatch = line.match(/temp-test\.js:(\d+)/);
      if (stackMatch) {
        const errorLine = parseInt(stackMatch[1]);

        // Buscar el mensaje de error hacia arriba
        let errorMsg = 'Test falló';
        for (let i = index - 1; i >= Math.max(0, index - 10); i--) {
          if (outputLines[i].includes('Error:')) {
            errorMsg = parseError(outputLines[i], errorLine, lines);
            break;
          }
        }
        
        // Solo agregar si no existe ya
        if (!errors.some(e => e.line === errorLine)) {
          errors.push({
            line: errorLine,
            message: errorMsg
          });
        }
      }
    });
  }

  // Formatear cada testCase
  const formattedResults = testCases.map((tc) => {
    // Encontrar si este testCase tiene un error
    // <= endLine: un error sin stack trace se registra en la última línea del archivo,
    // que coincide con el endLine del último caso de prueba
    const tcError = errors.find(err => err.line > tc.startLine && err.line <= tc.endLine);
    
    let failedBlockIndex = -1;
    
    if (tcError) {
      // Encontrar qué bloque falló
      for (let i = tc.blocks.length - 1; i >= 0; i--) {
        if (tc.blocks[i].lineNumber <= tcError.line) {
          failedBlockIndex = i;
          break;
        }
      }
    }
    
    const formattedBlocks = tc.blocks.map((block, blockIndex) => {
      const browserNum = block.browser === 'myBrowser' ? '1' : 
                        block.browser === 'myBrowser2' ? '2' : '3';
      
      let status = '✓';
      let errorMsg = null;
      
      if (tcError && failedBlockIndex !== -1) {
        if (blockIndex === failedBlockIndex) {
          status = '✗';
          errorMsg = tcError.message;
        } else if (blockIndex > failedBlockIndex) {
          return null; // No ejecutado
        }
      }
      
      return {
        browser: browserNum,
        action: block.type,
        file: block.file,
        status: status,
        errorMessage: errorMsg
      };
    }).filter(Boolean);
    
    return {
      testName: tc.name,
      passed: !tcError,
      blocks: formattedBlocks
    };
  });

  return formattedResults;
}

// Exponer funcion via IPC para ejecutar test
ipcMain.handle('ejecutar-test', async (event, filesAccion, filesElemento, slotsA, slotsB, slotsC, slotsInit, slotsFin, cantNavegadores, combinarOrden, compilar, capturas) => {
  const tempDir = app.isPackaged 
    ? join(os.tmpdir(), 'pblocks-tests')
    : join(dirname(fileURLToPath(import.meta.url)), 'temp-tests'); // En ES modules usar esto en vez de __dirname
  
  if (!existsSync(tempDir)) {
    mkdirSync(tempDir, { recursive: true });
  }
  

  const rutaTemp = join(tempDir, 'temp-test.js');
  const transformedContent = transformScript(filesAccion, filesElemento, slotsA, slotsB, slotsC, slotsInit, slotsFin, cantNavegadores, combinarOrden, compilar);
  try{
    writeFileSync(rutaTemp, transformedContent);

    // Borrar carpeta de capturas de pantalla temporales antes de ejecutar el test
    const screenshotDir = join(os.tmpdir(), 'pblocks-screenshots');
    if (existsSync(screenshotDir)) {
      rmSync(screenshotDir, { recursive: true });
    }
    mkdirSync(screenshotDir, { recursive: true });

    const result = await ejecutarTest(rutaTemp, cantNavegadores, capturas);

    const parsedResults = parseTestResults(rutaTemp, result);
    result.parsedResults = parsedResults;
    result.testContent = transformedContent;

    // Se conserva el archivo temporal para inspeccionar el ultimo test, alternativamente podría borrarse
    return result;
  } catch (error) {
    throw error;
  }
});

// Funcion IPC guardar proyecto
ipcMain.handle('save-project', async (event, projectData) => {
  try {
    const result = await dialog.showSaveDialog({
      filters: [{ name: 'Proyectos de Bloques', extensions: ['blocks'] }],
      defaultPath: 'mi-proyecto.blocks'
    });
    
    if (result.canceled) return null;
    
    await fs.writeFile(result.filePath, JSON.stringify(projectData, null, 2));
    return result.filePath;
  } catch (error) {
    console.error('Error al guardar:', error);
    return null;
  }
});

// Funcion IPC cargar proyecto
ipcMain.handle('load-project', async () => {
  try {
    const result = await dialog.showOpenDialog({
      filters: [{ name: 'Proyectos de Bloques', extensions: ['blocks'] }],
      properties: ['openFile']
    });
    
    if (result.canceled) return null;
    
    const data = await fs.readFile(result.filePaths[0], 'utf8');
    return JSON.parse(data);
  } catch (error) {
    console.error('Error al cargar:', error);
    return null;
  }
});

// Funcion IPC para guardar test y reporte juntos
ipcMain.handle('guardar-test-y-reporte', async (event, testContent, reportContent) => {
  try {
    // Pedir al usuario dónde guardar
    const { filePath } = await dialog.showSaveDialog({
      title: 'Guardar Test',
      defaultPath: 'mi-test.js',
      filters: [
        { name: 'JavaScript', extensions: ['js'] }
      ]
    });
    
    if (!filePath) {
      return { cancelled: true };
    }
 
    // Guardar test
    writeFileSync(filePath, testContent);
 
    // Guardar reporte en la misma carpeta con el mismo nombre
    const reportPath = filePath.replace('.js', '-reporte.txt');
    writeFileSync(reportPath, reportContent);

    //Guardar capturas de pantalla si existen
    const screenshotSrc = join(os.tmpdir(), 'pblocks-screenshots');
    if (existsSync(screenshotSrc)) {
      const files = readdirSync(screenshotSrc);
      if (files.length > 0) {
        const screenshotDst = join(dirname(filePath), 'screenshots');
        cpSync(screenshotSrc, screenshotDst, { recursive: true });
        rmSync(screenshotSrc, { recursive: true }); // Limpiar temporales
      }
    }
 
    return { 
      success: true, 
      testPath: filePath, 
      reportPath 
    };
  } catch (error) {
    return { 
      success: false, 
      error: error.message 
    };
  }
});

function createWindow() {

  const nodeCheck = checkNodeInstalled();
  
  if (!nodeCheck.installed) {
    dialog.showMessageBoxSync({
      type: 'error',
      title: 'Node.js requerido',
      message: 'Esta aplicación requiere Node.js para funcionar.',
      detail: 'Por favor instalá Node.js desde https://nodejs.org\n\n' +
              'Versión recomendada: LTS (v20 o superior)\n\n' +
              'Después de instalar, reiniciá la aplicación.'
    });
    app.quit();
    return;
  }
  
  mainWindow = new BrowserWindow({
    width: 1080,
    height: 920,
    autoHideMenuBar: true,
    webPreferences: {
      nodeIntegration: true,
      contextIsolation: false,
      webSecurity: true,
    },
  });
  let startURL;
  if (isDev) {
    startURL = 'http://localhost:5173';
   } else {
    const __dirname = dirname(fileURLToPath(import.meta.url));
    startURL = `file://${join(__dirname, 'dist', 'index.html')}`;
  }
  mainWindow.loadURL(startURL);
  mainWindow.on('closed', () => (mainWindow = null));
}
app.on('ready', createWindow);
app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});
app.on('activate', () => {
  if (mainWindow === null) {
    createWindow();
  }
});