import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import parser from '@typescript-eslint/parser';
import { execSync } from 'child_process';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PROJECT_ROOT = path.resolve(__dirname, '..');
const SRC_DIR = path.join(PROJECT_ROOT, 'src');

const DIRECTIVE_REGEX = /(eslint-disable|eslint-enable|@ts-expect-error|@ts-ignore|@ts-nocheck|@ts-check|webpackChunkName|istanbul ignore|c8 ignore)/i;

const EXPECTED_ORPHAN_FILES = [
  'src/components/ui/button.tsx',
  'src/components/ui/card.tsx',
  'src/components/ui/chip.tsx',
  'src/components/ui/row.tsx',
  'src/components/ui/score-bar.tsx',
  'src/components/ui/section.tsx',
  'src/fonts/Archivo-Variable.ttf',
  'src/fonts/ClashDisplay-Variable.ttf',
  'src/hooks/use-is-desktop.ts',
  'src/lib/sectors.ts',
];

const EXPECTED_PURGED_DIRS = [
  'src/app/portal',
  'src/app/workspace',
  'src/hooks',
];

const EXPECTED_URLS = [
  {
    file: 'src/services/health.service.ts',
    pattern: /http:\/\/localhost:8000\/api\/v1/,
    description: 'Health service localhost API base URL'
  },
  {
    file: 'src/lib/api-client.ts',
    pattern: /http:\/\/localhost:8000\/api\/v1/,
    description: 'API client localhost API base URL'
  },
  {
    file: 'src/components/landing/CurvedTextRibbon.tsx',
    pattern: /xmlns="http:\/\/www\.w3\.org\/2000\/svg"/,
    description: 'CurvedTextRibbon SVG xmlns URL'
  },
  {
    file: 'src/components/landing/HeroSection.tsx',
    pattern: /xmlns="http:\/\/www\.w3\.org\/2000\/svg"/,
    description: 'HeroSection SVG xmlns URL'
  },
  {
    file: 'src/components/home/DetailCard.tsx',
    pattern: /https:\/\/www\.google\.com\/maps\/@\?api=1&map_action=pano&viewpoint=/,
    description: 'DetailCard Google Street View URL'
  },
  {
    file: 'src/components/home/FullMapCanvas.tsx',
    pattern: /https:\/\/\{s\}\.basemaps\.cartocdn\.com\/rastertiles\/voyager_nolabels\/\{z\}\/\{x\}\/\{y\}\{r\}\.png\?key=\$\{CARTO_API_KEY\}/,
    description: 'FullMapCanvas CartoDB voyager_nolabels tile URL'
  },
  {
    file: 'src/components/home/FullMapCanvas.tsx',
    pattern: /https:\/\/\{s\}\.basemaps\.cartocdn\.com\/rastertiles\/voyager_only_labels\/\{z\}\/\{x\}\/\{y\}\{r\}\.png\?key=\$\{CARTO_API_KEY\}/,
    description: 'FullMapCanvas CartoDB voyager_only_labels tile URL'
  },
  {
    file: 'src/components/auth/ElectricTideCanvas.jsx',
    pattern: /https:\/\/fonts\.googleapis\.com/,
    description: 'ElectricTideCanvas Google fonts URL'
  },
  {
    file: 'src/components/auth/ElectricTideCanvas.jsx',
    pattern: /https:\/\/api\.fontshare\.com/,
    description: 'ElectricTideCanvas Fontshare API URL'
  }
];

function getAllFiles(dir, exts = null) {
  let results = [];
  if (!fs.existsSync(dir)) return results;
  const list = fs.readdirSync(dir, { withFileTypes: true });
  for (const item of list) {
    const fullPath = path.join(dir, item.name);
    if (item.isDirectory()) {
      results.push(...getAllFiles(fullPath, exts));
    } else {
      if (!exts || exts.some(ext => item.name.endsWith(ext))) {
        results.push(fullPath);
      }
    }
  }
  return results;
}

const stats = {
  totalSrcFiles: 0,
  codeFilesScanned: 0,
  totalCommentsFound: 0,
  nonDirectiveComments: 0,
  preservedDirectives: 0,
  malformedUrls: 0,
  verifiedUrls: 0,
  orphanFilesFoundOnDisk: 0,
  purgedDirsFoundOnDisk: 0,
  unreachableFiles: [],
  explicitAnyFound: 0,
  failures: []
};

console.log('======================================================================');
console.log('       EMPIRICAL CHALLENGER ADVERSARIAL ORACLE HARNESS                ');
console.log('======================================================================\n');

// -----------------------------------------------------------------------------
// 1. ADVERSARIAL COMMENT SCANNER (AST + CSS)
// -----------------------------------------------------------------------------
console.log('[SECTION 1] Scanning src/**/*.{ts,tsx,js,jsx,css} for Comments...');
const codeFiles = getAllFiles(SRC_DIR, ['.ts', '.tsx', '.js', '.jsx', '.css']);
stats.codeFilesScanned = codeFiles.length;

let foundDirective = null;

for (const filePath of codeFiles) {
  const relPath = path.relative(PROJECT_ROOT, filePath).replace(/\\/g, '/');
  const content = fs.readFileSync(filePath, 'utf-8');

  if (relPath.endsWith('.css')) {
    const cssComments = content.match(/\/\*[\s\S]*?\*\//g) || [];
    if (cssComments.length > 0) {
      stats.failures.push(`CSS Comment found in ${relPath}: ${cssComments.length} occurrences`);
      stats.nonDirectiveComments += cssComments.length;
      stats.totalCommentsFound += cssComments.length;
    }
  } else {
    try {
      const ast = parser.parse(content, {
        jsx: filePath.endsWith('.tsx') || filePath.endsWith('.jsx'),
        comment: true,
        loc: true,
        range: true,
        tokens: true,
        sourceType: 'module',
        ecmaVersion: 'latest'
      });

      for (const comment of ast.comments || []) {
        stats.totalCommentsFound++;
        const val = comment.value.trim();
        if (DIRECTIVE_REGEX.test(val)) {
          stats.preservedDirectives++;
          foundDirective = {
            file: relPath,
            line: comment.loc.start.line,
            value: val,
            type: comment.type
          };
        } else {
          stats.nonDirectiveComments++;
          stats.failures.push(`Non-directive comment found in ${relPath}:${comment.loc.start.line} -> "${val}"`);
        }
      }
    } catch (e) {
      stats.failures.push(`AST Parse error in ${relPath}: ${e.message}`);
    }
  }
}

console.log(`  -> Scanned ${stats.codeFilesScanned} files.`);
console.log(`  -> Total comments found: ${stats.totalCommentsFound}`);
console.log(`  -> Preserved functional directives: ${stats.preservedDirectives}`);
console.log(`  -> Non-directive comments remaining: ${stats.nonDirectiveComments}`);

// -----------------------------------------------------------------------------
// 2. FUNCTIONAL DIRECTIVE INTEGRITY IN FullMapCanvas.tsx
// -----------------------------------------------------------------------------
console.log('\n[SECTION 2] Verifying Functional Linter Directive in FullMapCanvas.tsx...');
const fullMapCanvasRel = 'src/components/home/FullMapCanvas.tsx';
const fullMapCanvasPath = path.join(PROJECT_ROOT, fullMapCanvasRel);
const fullMapContent = fs.readFileSync(fullMapCanvasPath, 'utf-8');

if (!foundDirective || foundDirective.file !== fullMapCanvasRel) {
  stats.failures.push(`Expected functional directive in ${fullMapCanvasRel}, but got: ${JSON.stringify(foundDirective)}`);
} else {
  console.log(`  -> Found directive at ${foundDirective.file}:${foundDirective.line}: "${foundDirective.value}"`);
  if (!foundDirective.value.includes('eslint-disable-line react-hooks/exhaustive-deps')) {
    stats.failures.push(`Directive text mismatch in ${fullMapCanvasRel}: expected 'eslint-disable-line react-hooks/exhaustive-deps', found '${foundDirective.value}'`);
  }
}

// -----------------------------------------------------------------------------
// 3. URL AND REGEX INTEGRITY CHECK
// -----------------------------------------------------------------------------
console.log('\n[SECTION 3] Verifying URLs and String/Regex Literals containing "//"...');
for (const check of EXPECTED_URLS) {
  const targetPath = path.join(PROJECT_ROOT, check.file);
  if (!fs.existsSync(targetPath)) {
    stats.failures.push(`Missing target file for URL verification: ${check.file}`);
    continue;
  }
  const content = fs.readFileSync(targetPath, 'utf-8');
  if (check.pattern.test(content)) {
    stats.verifiedUrls++;
    console.log(`  [OK] Verified URL pattern: ${check.description} (${check.file})`);
  } else {
    stats.failures.push(`URL corruption or missing: ${check.description} in ${check.file}`);
  }
}

// Check for accidental protocol truncation (e.g. "http:/" or "https:/" followed by non-slash)
for (const filePath of codeFiles) {
  const relPath = path.relative(PROJECT_ROOT, filePath).replace(/\\/g, '/');
  const content = fs.readFileSync(filePath, 'utf-8');
  // Match http:/ or https:/ not followed by another /
  const malformed = content.match(/https?:\/[^/]/g);
  if (malformed) {
    stats.malformedUrls += malformed.length;
    stats.failures.push(`Possible malformed URL (single slash) in ${relPath}: ${malformed.join(', ')}`);
  }
}
console.log(`  -> Verified URLs: ${stats.verifiedUrls}/${EXPECTED_URLS.length}`);
console.log(`  -> Malformed single-slash URL occurrences: ${stats.malformedUrls}`);

// -----------------------------------------------------------------------------
// 4. ORPHAN FILE & PURGED DIRECTORY NON-EXISTENCE CHECK
// -----------------------------------------------------------------------------
console.log('\n[SECTION 4] Confirming Absence of 10 Orphan Files and Purged Directories...');
for (const orphan of EXPECTED_ORPHAN_FILES) {
  const p = path.join(PROJECT_ROOT, orphan);
  if (fs.existsSync(p)) {
    stats.orphanFilesFoundOnDisk++;
    stats.failures.push(`Orphan file STILL EXISTS on disk: ${orphan}`);
    console.log(`  [FAIL] Orphan file found: ${orphan}`);
  } else {
    console.log(`  [CLEAN] Confirmed absent: ${orphan}`);
  }
}

for (const dir of EXPECTED_PURGED_DIRS) {
  const p = path.join(PROJECT_ROOT, dir);
  if (fs.existsSync(p)) {
    stats.purgedDirsFoundOnDisk++;
    stats.failures.push(`Purged directory STILL EXISTS on disk: ${dir}`);
    console.log(`  [FAIL] Purged directory found: ${dir}`);
  } else {
    console.log(`  [CLEAN] Confirmed purged: ${dir}`);
  }
}

// -----------------------------------------------------------------------------
// 5. DEPENDENCY REACHABILITY GRAPH FROM src/app/
// -----------------------------------------------------------------------------
console.log('\n[SECTION 5] Building Dependency Reachability Graph from src/app/ ...');
const allSrcFiles = getAllFiles(SRC_DIR).map(f => path.relative(PROJECT_ROOT, f).replace(/\\/g, '/'));
stats.totalSrcFiles = allSrcFiles.length;

// Entry points in src/app/
const appFiles = allSrcFiles.filter(f => f.startsWith('src/app/'));
console.log(`  -> Identified ${appFiles.length} entry files in src/app/`);

const visited = new Set();
const queue = [...appFiles];

// Also styles/tokens.css is imported by globals.css
// Also fonts loaded via localFont in layout.tsx:
// Venera-500.otf, Venera-700.otf, Venera-900.otf, HostGrotesk-VariableFont_wght.ttf, HostGrotesk-Italic-VariableFont_wght.ttf
const KNOWN_STATIC_ASSETS = new Set([
  'src/styles/tokens.css',
  'src/fonts/Venera-500.otf',
  'src/fonts/Venera-700.otf',
  'src/fonts/Venera-900.otf',
  'src/fonts/HostGrotesk-VariableFont_wght.ttf',
  'src/fonts/HostGrotesk-Italic-VariableFont_wght.ttf',
]);

for (const asset of KNOWN_STATIC_ASSETS) {
  visited.add(asset);
}

function resolveImport(sourceFilePath, importPath) {
  const extensions = ['', '.tsx', '.ts', '.d.ts', '.jsx', '.js', '.css', '/index.tsx', '/index.ts', '/index.d.ts'];
  let resolvedBase = null;

  if (importPath.startsWith('@/')) {
    resolvedBase = path.join(PROJECT_ROOT, 'src', importPath.slice(2));
  } else if (importPath.startsWith('.')) {
    resolvedBase = path.join(path.dirname(sourceFilePath), importPath);
  } else {
    // External dependency (npm)
    return null;
  }

  for (const ext of extensions) {
    const candidate = resolvedBase + ext;
    if (fs.existsSync(candidate) && fs.statSync(candidate).isFile()) {
      return path.relative(PROJECT_ROOT, candidate).replace(/\\/g, '/');
    }
  }
  return null;
}

while (queue.length > 0) {
  const currentRel = queue.shift();
  if (visited.has(currentRel)) continue;
  visited.add(currentRel);

  const fullPath = path.join(PROJECT_ROOT, currentRel);
  if (!fs.existsSync(fullPath)) continue;
  const content = fs.readFileSync(fullPath, 'utf-8');

  // Static imports and re-exports:
  // import ... from '...'
  // export ... from '...'
  // require('...')
  // dynamic(() => import('...'))
  const importRegex = /(?:import|export)\s+(?:[\s\S]*?from\s+)?['"]([^'"]+)['"]|require\(['"]([^'"]+)['"]\)|import\(['"]([^'"]+)['"]\)|@import\s+['"]([^'"]+)['"]/g;

  let match;
  while ((match = importRegex.exec(content)) !== null) {
    const specifier = match[1] || match[2] || match[3] || match[4];
    if (specifier) {
      const resolved = resolveImport(fullPath, specifier);
      if (resolved && !visited.has(resolved)) {
        queue.push(resolved);
      }
    }
  }

  // Also check for font references inside layout.tsx or similar
  const fontMatches = content.match(/src:\s*['"]([^'"]+\.(?:otf|ttf|woff|woff2))['"]/g);
  if (fontMatches) {
    for (const fm of fontMatches) {
      const fontRel = fm.match(/['"]([^'"]+)['"]/)[1];
      const resolvedFont = resolveImport(fullPath, fontRel);
      if (resolvedFont) visited.add(resolvedFont);
    }
  }
}

// Find files in src/ that were not reached
const unreachable = allSrcFiles.filter(f => !visited.has(f));
stats.unreachableFiles = unreachable;

console.log(`  -> Total files in src/: ${stats.totalSrcFiles}`);
console.log(`  -> Reachable files in dependency graph: ${visited.size}`);
console.log(`  -> Unreachable orphan files found: ${unreachable.length}`);

if (unreachable.length > 0) {
  for (const u of unreachable) {
    stats.failures.push(`Unreachable file in src/: ${u}`);
    console.log(`  [ORPHAN] ${u}`);
  }
} else {
  console.log('  [PASS] 100% of files in src/ are reachable from application entry points!');
}

// -----------------------------------------------------------------------------
// 6. EXPLICIT ANY SCAN
// -----------------------------------------------------------------------------
console.log('\n[SECTION 6] Scanning for explicit "any" types in src/**/*.{ts,tsx}...');
const tsFiles = getAllFiles(SRC_DIR, ['.ts', '.tsx']);
for (const filePath of tsFiles) {
  const relPath = path.relative(PROJECT_ROOT, filePath).replace(/\\/g, '/');
  const content = fs.readFileSync(filePath, 'utf-8');
  // Match : any, as any, <any>, any[]
  const matches = content.match(/(:|\bas\b|<)\s*any(\[\])?\b/g);
  if (matches) {
    stats.explicitAnyFound += matches.length;
    stats.failures.push(`Explicit "any" detected in ${relPath}: ${matches.length} occurrences`);
  }
}
console.log(`  -> Explicit "any" occurrences found: ${stats.explicitAnyFound}`);

// -----------------------------------------------------------------------------
// 7. SUMMARY & ADVERSARIAL VERDICT
// -----------------------------------------------------------------------------
console.log('\n======================================================================');
console.log('                 ADVERSARIAL ORACLE SUMMARY                           ');
console.log('======================================================================');
console.log(`Code files scanned:                 ${stats.codeFilesScanned}`);
console.log(`Total comments found:               ${stats.totalCommentsFound}`);
console.log(`Preserved directives:               ${stats.preservedDirectives} (Expected: 1)`);
console.log(`Non-directive comments:             ${stats.nonDirectiveComments} (Expected: 0)`);
console.log(`Verified protected URLs:            ${stats.verifiedUrls}/${EXPECTED_URLS.length}`);
console.log(`Malformed URLs:                     ${stats.malformedUrls} (Expected: 0)`);
console.log(`Orphan files found on disk:         ${stats.orphanFilesFoundOnDisk} (Expected: 0)`);
console.log(`Purged directories found:           ${stats.purgedDirsFoundOnDisk} (Expected: 0)`);
console.log(`Unreachable files in src/:          ${stats.unreachableFiles.length} (Expected: 0)`);
console.log(`Explicit "any" occurrences:         ${stats.explicitAnyFound} (Expected: 0)`);
console.log(`Total Failures/Violations:          ${stats.failures.length}`);

if (stats.failures.length > 0) {
  console.log('\nFailures Detected:');
  stats.failures.forEach((f, idx) => console.log(`  ${idx + 1}. ${f}`));
  console.log('\nADVERSARIAL VERDICT: REQUEST_CHANGES');
  process.exit(1);
} else {
  console.log('\nALL ADVERSARIAL ASSERTIONS PASSED (100%).');
  console.log('ADVERSARIAL VERDICT: APPROVE');
  process.exit(0);
}
