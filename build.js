const fs=require('fs'),f=(s,w)=>`@font-face{font-family:"Baloo 2";font-weight:${w};src:url(data:font/woff2;base64,${fs.readFileSync(`node_modules/@fontsource/baloo-2/files/baloo-2-${s}-${w}-normal.woff2`).toString('base64')}) format("woff2");unicode-range:${s=='latin'?'U+0000-00FF,U+0131,U+0152-0153,U+2000-206F':'U+0100-0130,U+0132-0151,U+0154-02AF'}}`;
let h=fs.readFileSync('src/game.html','utf8');
h=h.replace('/*FONTS*/',()=>[600,700,800].flatMap(w=>[f('latin',w),f('latin-ext',w)]).join('\n')).replace('/*LEVELS*/',()=>fs.readFileSync('src/levels.js','utf8')).replace('/*SOLVER*/',()=>fs.readFileSync('src/solver.js','utf8'));
fs.mkdirSync('docs',{recursive:true});fs.writeFileSync('docs/index.html',h);console.log(h.length)
