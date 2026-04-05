#!/usr/bin/env node
'use strict';

const fs = require('fs');
const path = require('path');

const root = __dirname;
const distDir = path.join(root, 'dist');
const outputDir = path.join(root, '.vercel', 'output');
const functionsDir = path.join(outputDir, 'functions');
const funcDir = path.join(functionsDir, 'index.func');

// Create directories
fs.mkdirSync(funcDir, { recursive: true });

// Copy main.js to the function directory
fs.copyFileSync(
  path.join(distDir, 'main.js'),
  path.join(funcDir, 'index.js')
);

// Copy assets if they exist
const assetsDistDir = path.join(distDir, 'assets');
if (fs.existsSync(assetsDistDir)) {
  const assetsFuncDir = path.join(funcDir, 'assets');
  fs.mkdirSync(assetsFuncDir, { recursive: true });
  for (const file of fs.readdirSync(assetsDistDir)) {
    fs.copyFileSync(
      path.join(assetsDistDir, file),
      path.join(assetsFuncDir, file)
    );
  }
}

// Create .vc-config.json for the serverless function
fs.writeFileSync(
  path.join(funcDir, '.vc-config.json'),
  JSON.stringify({
    runtime: 'nodejs20.x',
    handler: 'index.js',
    launcherType: 'Nodejs',
    shouldAddHelpers: true,
    memory: 1024,
    maxDuration: 30
  }, null, 2)
);

// Create Vercel output config with routing
fs.writeFileSync(
  path.join(outputDir, 'config.json'),
  JSON.stringify({
    version: 3,
    routes: [
      { src: '/(.*)', dest: '/index' }
    ]
  }, null, 2)
);

console.log('✅ Vercel Build Output API structure created at .vercel/output/');
console.log('   Functions: .vercel/output/functions/index.func/');
