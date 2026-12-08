// Espera después de cada .click() del código generado
const CLICK_PAUSE_MS = 500;
const CLICK_PAUSE_REGEX = /\.click\(\s*\)\s*;?\s*$/;

function shuffleArray(array) {
  const shuffled = [...array]; //copia
  return shuffled.sort(() => Math.random() - 0.5);
}

function indentCode(code, spaces = 4) {
  if (!code) return '';
  const indent = ' '.repeat(spaces);
  // Limpiar indentación previa y aplicar nueva
  return code.split('\n').map(line => {
    const trimmed = line.trimStart();
    return trimmed ? indent + trimmed : '';
  }).join('\n');
}

function transformScript(filesAccion, filesElemento, slotsA, slotsB, slotsC, slotsInit, slotsFin, cantNavegadores, combinarOrden, compilar){
  const files = [...filesAccion, ...filesElemento];
  procesarFiles(files, slotsA);
  procesarFiles(files, slotsB);
  procesarFiles(files, slotsC);
  procesarFiles(files, slotsInit);
  procesarFiles(files, slotsFin);

  return generateScript(slotsInit, slotsA, slotsB, slotsC, slotsFin, cantNavegadores, combinarOrden);
}

// Reemplazo filename en slots por contenido del archivo
function procesarFiles(files, slots) {

  // Buscar el primer slot que tenga un block con targetFile
  for (const slot of slots) {
    if (slot.block && slot.block.targetFile) {
      // Buscar el archivo en files (filesAccion/filesElemento) que coincida con targetFile
      const matchedFile = files.find(file => file.title === slot.block.targetFile);
      if (matchedFile) {
        // Guardar nombre para comments y tracing
        slot.block.targetFileName = slot.block.targetFile;
        slot.block.targetFile = matchedFile.content;
      }
    }
  }
}

function processBlock(block, browserName, mode, isInit = false) {
  if (!block) return '';
  
  let comment = '';
  let code = '';
  
  switch(block.title) {
    case 'Ejecutar':
      if (!block.targetFile) return '';
      const ejecutarFileName = block.targetFileName || 'unknown';
      comment = `// BLOCK: Ejecutar - ${ejecutarFileName} - ${browserName}`;
      code = transformAccion(block.targetFile, browserName, mode, isInit);
      return '\n' + comment + '\n' + code;
    
    case 'Esperar':
      const seconds = parseInt(block.targetFile) || 0;
      comment = `// BLOCK: Esperar ${seconds}s - ${browserName}`;
      code = `await browser.pause(${seconds * 1000});`;
      return '\n' + comment + '\n' + code;
    
    case 'Verificar':
      if (!block.targetFile) return '';
      
      const fileName = block.targetFileName || 'unknown';
      comment = `// BLOCK: Verificar - ${fileName} - ${browserName}`;
      
      // Buscar el último click en el script
      const lines = block.targetFile.split('\n');
      let lastClickSelector = null;
      
      for (let i = lines.length - 1; i >= 0; i--) {
        const line = lines[i];
        const match = line.match(/\.\$\(['"](.*?)['"]\)\.click\(\)/);
        if (match) {
          lastClickSelector = match[1];
          break;
        }
      }
      
      if (lastClickSelector) {
        // Verificación negativa o positiva 
        if (block.verificationType === 'no existe') {
          code = `await expect(${browserName}.$(\`${lastClickSelector}\`)).not.toBeDisplayed();`;
        } else {
          code = `await expect(${browserName}.$(\`${lastClickSelector}\`)).toBeDisplayed();`;
        }
      } else {
        code = `// Verificar: No se encontró ningún click en ${fileName}`;
      }
      
      return '\n' + comment + '\n' + code;
    
    default:
      return '';
  }
}

function findInitBlock(slotsInit, slotsA, slotsB, slotsC, cantNavegadores) {
  // 1. Buscar primero en slotsInit
  for (const slot of slotsInit) {
    if (slot?.block?.title === 'Ejecutar') {
      return { block: slot.block, browser: slot.block.targetBrowser || 'myBrowser' };
    }
  }

  // 2. Buscar en paralelo slotsA,slotsB, slotsC (si navegadores=3)
  const maxLength = Math.max(
    slotsA.length, 
    slotsB.length, 
    cantNavegadores === 3 ? slotsC.length : 0
  );

  for (let i = 0; i < maxLength; i++) {
    if (slotsA[i]?.block?.title === 'Ejecutar') {
      return { block: slotsA[i].block, browser: 'myBrowser' };
    }
    if (slotsB[i]?.block?.title === 'Ejecutar') {
      return { block: slotsB[i].block, browser: 'myBrowser2' };
    }
    if (cantNavegadores === 3 && slotsC[i]?.block?.title === 'Ejecutar') {
      return { block: slotsC[i].block, browser: 'myBrowser3' };
    }
  }

  return null;
}

function extractActionLines(block, browserName, mode) {
  if (!block || block.title !== 'Ejecutar' || !block.targetFile) {
    return [];
  }
  
  // Transformar el script (sin init)
  const transformed = transformAccion(block.targetFile, browserName, mode, false);
  
  // Dividir en líneas y filtrar vacías/comentarios
  const lines = transformed.split('\n')
    .map(line => line.trim())
    .filter(line => 
      line && 
      !line.startsWith('//') && 
      !line.startsWith('describe') && 
      !line.startsWith('it(') &&
      line !== '});'
    );
  
  return lines;
}

function generateScript(slotsInit, slotsA, slotsB, slotsC, slotsFin, cantNavegadores, combinarOrden) {
  
  let transformedScript = '';
  let init = false;
  
  const maxLength = Math.max(
    slotsA.length,
    slotsB.length,
    cantNavegadores === 3 ? slotsC.length : 0
  );
  
  let existeA = false;
  let existeB = false;
  let existeC = false;
  
  // Determinar modo
  for (let i = 0; i < maxLength; i++) {
    if (slotsA[i]?.block?.title == 'Ejecutar') existeA = true;
    if (slotsB[i]?.block?.title == 'Ejecutar') existeB = true;
    if (cantNavegadores === 3 && slotsC[i]?.block?.title == 'Ejecutar') existeC = true;
  }


  let mode = '';
  const activeCount = [existeA, existeB, existeC].filter(Boolean).length;

  
  if (cantNavegadores === 3 && activeCount >= 2) {
    // Toggle en 3, pero usar triple solo si al menos 2 tienen contenido
    mode = activeCount === 3 ? 'triple' : 'dual';
  } else if (cantNavegadores === 2 && activeCount >= 2) {
    mode = 'dual';
  } else {
    mode = 'single';
  }
  

  // ===== Generar casos de testeo =====
  let testCases = [];

  if (combinarOrden) {
    testCases = [
      {
        name: 'Caso de testeo 1 (original)',
        slotsA,
        slotsB,
        slotsC,
      },
      {
        name: 'Caso de testeo 2',
        slotsA: shuffleArray(slotsA),
        slotsB: shuffleArray(slotsB),
        slotsC: cantNavegadores === 3 ? shuffleArray(slotsC) : slotsC
      },
      {
        name: 'Caso de testeo 3',
        slotsA: shuffleArray(slotsA),
        slotsB: shuffleArray(slotsB),
        slotsC: cantNavegadores === 3 ? shuffleArray(slotsC) : slotsC
      }
    ];
  } else {
    testCases = [
      {
        name: 'Caso de testeo',
        slotsA,
        slotsB,
        slotsC
      }
    ];
  }


 // ===== DOS FLUJOS =====

  if (!combinarOrden) {
    // ===== FLUJO ORIGINAL (sin aleatorizar) =====
    const initData = findInitBlock(slotsInit, slotsA, slotsB, slotsC, cantNavegadores);
    
    if (initData) {
      const script = initScript(initData.block.targetFile, mode);
      const lines = script.split('\n');
      
      // Extraer describe()
      const describeIndex = lines.findIndex(line => line.trim().startsWith('describe('));
      if (describeIndex !== -1) {
        transformedScript += lines[describeIndex] + '\n';
      }

      // Declarar variables antes de before()
      transformedScript += '  let myBrowser, myBrowser2, myBrowser3;\n';
      transformedScript += '  let targetWidth, targetHeight, screenSize;\n';
      
      // Agregar before() con la config
      transformedScript += '\n  before(async () => {\n';
      
      const configEndIndex = lines.findIndex(line => line.includes('// END_CONFIG_BLOCK'));
      for (let i = 0; i < lines.length; i++) {
        const line = lines[i];
        if (line.trim().startsWith('describe(')) continue;
        if (line.trim().startsWith('it(')) continue;
        if (i > configEndIndex) break;
        
        transformedScript += '    ' + line + '\n';
      }
      
      transformedScript += '  });\n';
      
      // Agregar it()
      transformedScript += '\n  it("Caso de testeo", async () => {';

      // Procesar slotsInit dentro del it
      for (const slot of slotsInit) {
        if (!slot?.block) continue;
        const browserName = slot.block.targetBrowser || 'myBrowser';
        transformedScript += indentCode(processBlock(slot.block, browserName, mode, false), 4);
        transformedScript += '\n    await browser.pause(2000);'; // Espera entre cada instruccion
      }
      
      init = true;
    }

    // Procesar A, B, C (código original)
    for (let i = 0; i < maxLength; i++) {
      const slotA = slotsA[i];
      const slotB = slotsB[i];
      const slotC = cantNavegadores === 3 ? slotsC[i] : null;

      const hasExecutarA = slotA?.block?.title === 'Ejecutar';
      const hasExecutarB = slotB?.block?.title === 'Ejecutar';
      const hasExecutarC = slotC?.block?.title === 'Ejecutar';
      const executeCount = [hasExecutarA, hasExecutarB, hasExecutarC].filter(Boolean).length;

      if (executeCount >= 2) {
        const linesA = hasExecutarA ? extractActionLines(slotA.block, 'myBrowser', mode) : [];
        const linesB = hasExecutarB ? extractActionLines(slotB.block, 'myBrowser2', mode) : [];
        const linesC = hasExecutarC ? extractActionLines(slotC.block, 'myBrowser3', mode) : [];
        const maxLines = Math.max(linesA.length, linesB.length, linesC.length);

        // Comment para report y trace
        if (hasExecutarA) {
          const fileName = slotA.block.targetFileName || 'unknown';
          transformedScript += `\n// BLOCK: Ejecutar - ${fileName} - myBrowser`;
        }
        if (hasExecutarB) {
          const fileName = slotB.block.targetFileName || 'unknown';
          transformedScript += `\n// BLOCK: Ejecutar - ${fileName} - myBrowser2`;
        }
        if (hasExecutarC) {
          const fileName = slotC.block.targetFileName || 'unknown';
          transformedScript += `\n// BLOCK: Ejecutar - ${fileName} - myBrowser3`;
        }
        
        for (let j = 0; j < maxLines; j++) {
          const parallelLines = [];
          if (linesA[j]) parallelLines.push(linesA[j]);
          if (linesB[j]) parallelLines.push(linesB[j]);
          if (cantNavegadores === 3 && linesC[j]) parallelLines.push(linesC[j]);
          
          if (parallelLines.length > 1) {
            transformedScript += '\n    await Promise.all([';
            transformedScript += '\n      ' + parallelLines.join(',\n      ');
            transformedScript += '\n    ]);';
          } else if (parallelLines.length === 1) {
            transformedScript += '\n    ' + parallelLines[0];
          }
        }
        transformedScript += '\n';
      } else {
        if (slotA?.block) transformedScript += processBlock(slotA.block, 'myBrowser', mode, false);
        if (slotB?.block) transformedScript += processBlock(slotB.block, 'myBrowser2', mode, false);
        if (slotC?.block) transformedScript += processBlock(slotC.block, 'myBrowser3', mode, false);
      }
    }

    // Procesar slotsFin
    for (const slot of slotsFin) {
      if (slot?.block) {
        const browserName = slot.block.targetBrowser || 'myBrowser';
        transformedScript += processBlock(slot.block, browserName, mode, false);
      }
    }

    // Cerrar
    if (init) {
      transformedScript += '\n  });';
      transformedScript += '\n});';
    }

  } else {
    // ===== FLUJO NUEVO (con aleatorización) =====
    const initData = findInitBlock(slotsInit, slotsA, slotsB, slotsC, cantNavegadores);
    
    // Solo agregar describe()
    if (initData) {
      transformedScript += 'describe("example", () => {\n';

      // Declarar variables
      transformedScript += '  let myBrowser, myBrowser2, myBrowser3;\n';
      transformedScript += '  let targetWidth, targetHeight, screenSize;\n';

      init = true;
    }

    // NO procesar slotsInit acá - se procesarán en el primer it()

    // Loop por test cases
    for (let testIndex = 0; testIndex < testCases.length; testIndex++) {
      const testCase = testCases[testIndex];
      
      // Agregar before() ANTES del primer it()
      if (testIndex === 0) {
        transformedScript += '\n  before(async () => {';
        
        if (initData) {
          const script = initScript(initData.block.targetFile, mode, false);
          const lines = script.split('\n');
          const configEndIndex = lines.findIndex(line => line.includes('// END_CONFIG_BLOCK'));
          
          for (let i = 0; i < lines.length; i++) {
            const line = lines[i];
            if (line.trim().startsWith('describe(')) continue;
            if (line.trim().startsWith('it(')) continue;
            if (i > configEndIndex) break;

            // Reemplazo declaracion por asignacion
            const modifiedLine = line.replace(/const (targetWidth|targetHeight|screenSize)/g, '$1');
            transformedScript += '\n' + modifiedLine;
          }
        }
        
        transformedScript += '\n  });\n';
      }
      
      transformedScript += `\n  it("${testCase.name}", async () => {`;

      // Forzar reset de navegadores
      if (testIndex > 0) {
        if (mode === 'single') {
          transformedScript += `\n    await myBrowser.reloadSession();`;
          transformedScript += `\n    myBrowser = browser.browser;`;
          transformedScript += `\n    await myBrowser.setWindowRect(0, 0, targetWidth, targetHeight);`;
        } else if (mode === 'dual') {
          transformedScript += `\n    await Promise.all([myBrowser.reloadSession(), myBrowser2.reloadSession()]);`;
          transformedScript += `\n    myBrowser = browser.browser;`;
          transformedScript += `\n    myBrowser2 = browser.browser2;`;
          transformedScript += `\n    await myBrowser.setWindowRect(0, 0, targetWidth, targetHeight);`;
          transformedScript += `\n    await myBrowser2.setWindowRect(screenSize.availWidth - targetWidth, 0, targetWidth, targetHeight);`;
        } else if (mode === 'triple') {
          transformedScript += `\n    await Promise.all([myBrowser.reloadSession(), myBrowser2.reloadSession(), myBrowser3.reloadSession()]);`;
          transformedScript += `\n    myBrowser = browser.browser;`;
          transformedScript += `\n    myBrowser2 = browser.browser2;`;
          transformedScript += `\n    myBrowser3 = browser.browser3;`;
          transformedScript += `\n    const thirdWidth = Math.floor(screenSize.availWidth / 3);`;
          transformedScript += `\n    await myBrowser.setWindowRect(0, 0, thirdWidth, targetHeight);`;
          transformedScript += `\n    await myBrowser2.setWindowRect(thirdWidth, 0, thirdWidth, targetHeight);`;
          transformedScript += `\n    await myBrowser3.setWindowRect(thirdWidth * 2, 0, thirdWidth, targetHeight);`;
        }
      }

      // Procesar slotsInit en cada test
      for (const slot of slotsInit) {
        if (!slot?.block) continue;
        const browserName = slot.block.targetBrowser || 'myBrowser';
        transformedScript += processBlock(slot.block, browserName, mode, false);
        transformedScript += '\n    await browser.pause(2000);'; // Espera entre cada instruccion
      }
      
      // Procesar A, B, C de este test case
      const currentSlotsA = testCase.slotsA;
      const currentSlotsB = testCase.slotsB;
      const currentSlotsC = testCase.slotsC;
      
      const maxLen = Math.max(currentSlotsA.length, currentSlotsB.length, cantNavegadores === 3 ? currentSlotsC.length : 0);
      
      for (let i = 0; i < maxLen; i++) {
        const slotA = currentSlotsA[i];
        const slotB = currentSlotsB[i];
        const slotC = cantNavegadores === 3 ? currentSlotsC[i] : null;

        const hasExecutarA = slotA?.block?.title === 'Ejecutar';
        const hasExecutarB = slotB?.block?.title === 'Ejecutar';
        const hasExecutarC = slotC?.block?.title === 'Ejecutar';
        const executeCount = [hasExecutarA, hasExecutarB, hasExecutarC].filter(Boolean).length;

        if (executeCount >= 2) {
          const linesA = hasExecutarA ? extractActionLines(slotA.block, 'myBrowser', mode) : [];
          const linesB = hasExecutarB ? extractActionLines(slotB.block, 'myBrowser2', mode) : [];
          const linesC = hasExecutarC ? extractActionLines(slotC.block, 'myBrowser3', mode) : [];
          const maxLines = Math.max(linesA.length, linesB.length, linesC.length);
          
          for (let j = 0; j < maxLines; j++) {
            const parallelLines = [];
            if (linesA[j]) parallelLines.push(linesA[j]);
            if (linesB[j]) parallelLines.push(linesB[j]);
            if (cantNavegadores === 3 && linesC[j]) parallelLines.push(linesC[j]);
            
            if (parallelLines.length > 1) {
              transformedScript += '\n    await Promise.all([';
              transformedScript += '\n      ' + parallelLines.join(',\n      ');
              transformedScript += '\n    ]);';
            } else if (parallelLines.length === 1) {
              transformedScript += '\n    ' + parallelLines[0];
            }
          }
          transformedScript += '\n';
        } else {
          if (slotA?.block) transformedScript += indentCode(processBlock(slotA.block, 'myBrowser', mode, false), 4);
          if (slotB?.block) transformedScript += indentCode(processBlock(slotB.block, 'myBrowser2', mode, false), 4);
          if (slotC?.block) transformedScript += indentCode(processBlock(slotC.block, 'myBrowser3', mode, false), 4);
        }
      }
      
      // Procesar slotsFin en CADA test
      for (const slot of slotsFin) {
        if (slot?.block) {
          const browserName = slot.block.targetBrowser || 'myBrowser';
          transformedScript += indentCode(processBlock(slot.block, browserName, mode, false), 4);
          transformedScript += '\n    await browser.pause(2000);'; // Espera entre cada instruccion
        }
      }
      
      transformedScript += '\n  });'; // Cerrar it()
    }

    // Cerrar describe
    if (init) {
      transformedScript += '\n});';
    }
  }

  // Limpiar múltiples newlines consecutivos
  transformedScript = transformedScript.replace(/\n{3,}/g, '\n\n');

  return transformedScript;
}

// Transforma el script inicial
function initScript(inputScript, mode, generateIt = true) {
  let transformedScript = inputScript;

  // 1. Extraer dimensiones de setWindowSize
  const windowSizeRegex = /await\s+browser\.setWindowSize\(\s*(\d+)\s*,\s*(\d+)\s*\)/;
  const windowSizeMatch = transformedScript.match(windowSizeRegex);
  
  if (!windowSizeMatch) {
    throw new Error('No se encontró setWindowSize en el script');
  }
  
  const width = windowSizeMatch[1];
  const height = windowSizeMatch[2];
  
  // 2. Crear el bloque de configuración inicial segun el modo
  let configBlock = '';
  if (mode == 'single'){
    configBlock = `const targetWidth = ${width};
const targetHeight = ${height};

await browser.browser2.setWindowRect(0, 0, 0, 0);
await browser.browser2.minimizeWindow();
await browser.browser3.setWindowRect(0, 0, 0, 0);
await browser.browser3.minimizeWindow();

myBrowser = browser.browser;
await myBrowser.setWindowRect(0, 0, targetWidth, targetHeight);
// END_CONFIG_BLOCK`;
  } else if (mode == 'dual') {
    configBlock = `const targetWidth = ${width};
const targetHeight = ${height};

const screenSize = await browser.browser.execute(() => {
return {
availWidth: window.screen.availWidth,
availHeight: window.screen.availHeight
};
});

myBrowser = browser.browser;
myBrowser2 = browser.browser2;
await myBrowser.setWindowRect(0, 0, targetWidth, targetHeight);
await myBrowser2.setWindowRect(screenSize.availWidth - targetWidth, 0, targetWidth, targetHeight);
await browser.browser3.setWindowRect(0, 0, 0, 0);
await browser.browser3.minimizeWindow();
// END_CONFIG_BLOCK`;
  } else if (mode === 'triple') {
    configBlock = `const targetWidth = ${width};
const targetHeight = ${height};

const screenSize = await browser.browser.execute(() => {
return {
availWidth: window.screen.availWidth,
availHeight: window.screen.availHeight
};
});

const thirdWidth = Math.floor(screenSize.availWidth / 3);

myBrowser = browser.browser;
myBrowser2 = browser.browser2;
myBrowser3 = browser.browser3;

await myBrowser.setWindowRect(0, 0, thirdWidth, targetHeight);
await myBrowser2.setWindowRect(thirdWidth, 0, thirdWidth, targetHeight);
await myBrowser3.setWindowRect(thirdWidth * 2, 0, thirdWidth, targetHeight);
// END_CONFIG_BLOCK`;
  }

  // 3. Reemplazar setWindowSize con el bloque de configuración
  transformedScript = transformedScript.replace(windowSizeRegex, configBlock);

  if (!generateIt) {
    const lines = transformedScript.split('\n');
    // Quitar it()
    transformedScript = lines
      .filter(line => !line.trim().startsWith('it('))
      .join('\n');
  }

  return transformedScript;
}

function transformAccion (inputScript, browser, mode, init) {

  let browserName;  // Usar el nombre del navegador para reemplazar
  if (mode === 'single') {
    browserName = 'myBrowser';
  } else if (mode === 'dual' || mode === 'triple') {
    browserName = browser;  // 'myBrowser' o 'myBrowser2'
  }

  let transformedScript = inputScript;
  let linesToSkip = 0;

  // Dividir en líneas
  const lines = transformedScript.split('\n');

  // Determinar cuántas líneas saltar al inicio
  if (init) {
      for (let i = 0; i < lines.length; i++) {
        if (lines[i].includes('// END_CONFIG_BLOCK')) {
          linesToSkip = i + 1;
          break;
        }
      }
    }

  let linesToProcess, defaultLines;
  if (init){
    defaultLines = lines.slice(0, linesToSkip);
    linesToProcess = lines.slice(linesToSkip);
  } else {
    linesToProcess = lines;
  }

  const processedLines = linesToProcess.map(line => {
    const trimmedLine = line.trim();

    // Quitar inicio si no es el primer bloque
    if (!init) {
      if (trimmedLine.startsWith('describe(') || 
          trimmedLine.startsWith('it(')) {
        return null; // eliminar
      }
    }
    
    // Quitar final
    if (trimmedLine === '});' || trimmedLine === '})') {
      return null; // eliminar)
    }

    // Saltar líneas que contienen configuración ya agregada
    if (!init && (
        line.includes('browser.browser2') || 
        line.includes('const myBrowser') || 
        line.includes('targetWidth') || 
        line.includes('targetHeight') ||
        line.includes('setWindowSize') ||
        line.includes('setWindowRect') ||
        line.includes('screenSize'))) {
      return null;  // Eliminar estas líneas cuando NO es init
    }

    // Si ES init, mantener estas líneas
    if (init && (
        line.includes('browser.browser2') || 
        line.includes('const myBrowser') || 
        line.includes('targetWidth') || 
        line.includes('targetHeight'))) {
      return line;
    }
    
    // Procesar líneas que no sean comentarios
    if (!line.trim().startsWith('//') && !line.trim().startsWith('*')) {
      let processedLine = line;
      
      // Reemplazar browser. con myBrowser.
      processedLine = processedLine.replace(/\bbrowser\./g, `${browserName}.`);
      
      // Reemplazar expect(browser) con expect(myBrowser)
      processedLine = processedLine.replace(/expect\(\s*browser\s*\)/g, `expect(${browserName})`);
      
      // Restaurar casos que no deberían cambiar
      processedLine = processedLine.replace(/myBrowser\.myBrowser/g, 'browser.browser');
      processedLine = processedLine.replace(/myBrowser\.myBrowser2/g, 'browser.browser2');
      processedLine = processedLine.replace(/myBrowser\.myBrowser3/g, 'browser.browser3');

      // Pausa tras cada click: da tiempo a que terminen animaciones (p. ej. un diálogo
      // que al abrirse mueve el foco al primer campo y "roba" lo que se escribe después)
      if (CLICK_PAUSE_REGEX.test(processedLine)) {
        const indent = processedLine.match(/^\s*/)[0];
        // Sin ';': en ejecución paralela la línea va dentro de un Promise.all([...])
        processedLine += `\n${indent}await ${browserName}.pause(${CLICK_PAUSE_MS})`;
      }

      return processedLine;
    }
    
    return line;
  });

  let finalLines;

  const filteredProcessedLines = processedLines.filter(line => line !== null);
  if (init) {
    finalLines = [...defaultLines, ...filteredProcessedLines];
  } else {
    finalLines = processedLines;
  }
  return finalLines.join('\n');
}

export {
  transformScript
};
