// node build_crowd.js <base url> <people.json> <out.png> [scale] — renders the crowd atlas in headless Chromium
const {chromium}=require('playwright'),fs=require('fs');const [,,base,people,out,scale=1]=process.argv;
(async()=>{const b=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']}),p=await b.newPage({viewport:{width:2048*scale,height:1152*scale}});
p.on('pageerror',e=>console.log('ERR',e.message));await p.addInitScript(`window.SCALE=${+scale};window.PEOPLE=${fs.readFileSync(people,'utf8')}`);
await p.goto(base+'/tools/crowd.html');await p.waitForFunction(()=>document.title=='done',null,{timeout:100000});
fs.writeFileSync(out,Buffer.from((await p.evaluate(()=>window.out)).split(',')[1],'base64'));await b.close()})();
