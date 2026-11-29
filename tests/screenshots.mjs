import {createRequire} from 'node:module';
import {mkdir,stat} from 'node:fs/promises';
const require=createRequire(import.meta.url);
let chromium;try{({chromium}=require('playwright'));}catch{({chromium}=require(process.env.PLAYWRIGHT_MODULE||'/tmp/physics-tools/node_modules/playwright'));}
const browser=await chromium.launch({headless:true,executablePath:process.env.CHROME_PATH||'/home/hatch/.cache/ms-playwright/chromium-1248/chrome-linux64/chrome',args:['--no-sandbox']});
const page=await browser.newPage({viewport:{width:1280,height:800},deviceScaleFactor:1});
const errors=[];page.on('pageerror',e=>errors.push(e.message));
const directory=new URL('../screenshots/',import.meta.url);await mkdir(directory,{recursive:true});
try {
 for(const [name,contract,ms] of [['01-cover-rover',0,4300],['02-airfreight',1,3300],['03-load-bearing',2,800],['04-contract-complete',0,10000]]) {
  await page.goto('http://127.0.0.1:8080');await page.selectOption('#contract',String(contract));
  if(contract===2)await page.click('#stress');
  await page.click('#run');await page.evaluate(ms=>advanceTime(ms),ms);
  // Capture the rendered game directly: no image processing or DOM alterations.
  const path=new URL(name+'.jpg',directory).pathname;await page.screenshot({path,type:'jpeg',quality:88});
  const s=await stat(path);if(s.size>262144)throw Error('Screenshot exceeds size limit: '+name);
  console.log(`${name}.jpg: ${s.size} bytes, 1280x800`);
  console.log(await page.evaluate(()=>render_game_to_text()));
 }
 if(errors.length)throw Error(errors.join('\n'));
}finally{await browser.close();}
