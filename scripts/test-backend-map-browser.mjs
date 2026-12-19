import {createRequire} from 'node:module';
import {spawn} from 'node:child_process';
import assert from 'node:assert/strict';
import net from 'node:net';
import { tmpdir } from 'node:os';
import { mkdtemp } from 'node:fs/promises';
import path from 'node:path';

/** Verifica a interface em Chromium com respostas de progresso isoladas, sem alterar contas reais. */
const screenshots = await mkdtemp(path.join(tmpdir(), 'nara-map-check-'));
const require=createRequire(process.cwd()+'/frontend/package.json');
const {chromium}=require(process.env.PLAYWRIGHT_MODULE || '@playwright/test');
const {mapLandmarks}=await import(process.cwd()+'/frontend/app/modulos/backend/backend-map-model.mjs');
const socket=net.createServer();await new Promise(r=>socket.listen(0,'127.0.0.1',r));const port=socket.address().port;await new Promise(r=>socket.close(r));
const server=spawn(process.execPath,['node_modules/next/dist/bin/next','start','-p',String(port),'-H','127.0.0.1'],{cwd:process.cwd()+'/frontend',env:{...process.env,NARA_AUTH_ENABLED:'false'},detached:true,stdio:'ignore'});
let browser;
try {
for(let i=0;i<80;i++){try{if((await fetch(`http://127.0.0.1:${port}/modulos/backend`)).ok)break;}catch{}await new Promise(r=>setTimeout(r,200));}
browser=await chromium.launch({headless:true,args:['--no-sandbox']});const page=await browser.newPage({viewport:{width:1440,height:1100}});const errors=[];page.on('pageerror',e=>errors.push(e.message));
let mode='guest';
await page.route('**/api/learning',route=>route.fulfill({status:mode==='guest'?401:mode==='error'?503:200,contentType:'application/json',body:JSON.stringify(mode==='guest'||mode==='error'?{message:'test'}:{preview:mode==='admin',modules:[{id:'backend',completedLessons:1,totalLessons:10,lessons:mapLandmarks.map((l,i)=>({...l,locked:mode==='admin'?false:i>1,state:mode==='admin'?'PREVIEW':i===0?'COMPLETED':'NOT_STARTED'}))}]})}));
await page.goto(`http://127.0.0.1:${port}/modulos/backend`);await page.getByText('Conheça as etapas abaixo.',{exact:false}).waitFor();assert.ok(page.url().includes('/modulos/backend'));assert.equal(await page.locator('.journey-stop').count(),10);assert.equal(await page.locator('.journey-detail').isVisible(),false);assert.equal(await page.locator('.journey-tooltip').first().isVisible(),false);assert.equal(await page.locator('.journey-scroll').evaluate(e=>getComputedStyle(e).animationName),'journey-map-enter');
await page.locator('.journey-stop').nth(1).focus();await page.keyboard.press('Enter');assert.equal(await page.locator('.journey-stop').nth(1).getAttribute('aria-pressed'),'true');
mode='learner';await page.reload();await page.getByText('1 de 10 etapas concluídas',{exact:true}).waitFor();assert.equal(await page.locator('.journey-stop.is-completed').count(),1);assert.equal(await page.locator('.journey-stop.is-locked').count(),8);assert.equal(await page.locator('.journey-detail').isVisible(),false);await page.locator('.journey-stop').nth(1).click();assert.ok((await page.locator('.journey-action').getAttribute('href')).endsWith('/inicializacao-spring'));
await page.locator('.journey-stop').nth(2).click();assert.equal(await page.locator('.journey-action').getAttribute('href'),'/meu-aprendizado');
await page.locator('.journey-stop').nth(0).hover();await page.waitForFunction(()=>getComputedStyle(document.querySelector('.journey-stop .journey-tooltip')).opacity==='1');assert.equal(await page.locator('.journey-stop').first().evaluate(e=>getComputedStyle(e).backgroundColor),'rgba(0, 0, 0, 0)');assert.equal(await page.locator('.journey-stop').first().evaluate(e=>getComputedStyle(e).boxShadow),'none');
await page.screenshot({path:path.join(screenshots, 'desktop.png'),fullPage:true});
for(const width of [1440,768,390,320]){await page.setViewportSize({width,height:1000});assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true,`Page overflow ${width}`);}
await page.locator('.journey-scroll').evaluate(e=>e.scrollLeft=e.scrollWidth);await page.locator('.journey-stop').nth(4).click();assert.equal(await page.locator('#journey-detail h2').textContent(),'DTO e boletim escolar');
await page.getByRole('button',{name:'Lista',exact:true}).click();assert.equal(await page.locator('.journey-list li').count(),10);await page.locator('.journey-list button').nth(0).click();assert.equal(await page.locator('.journey-action').textContent(),'Revisar fase ');await page.screenshot({path:path.join(screenshots, 'mobile.png'),fullPage:true});
mode='error';await page.reload();await page.getByRole('button',{name:'Tentar novamente',exact:true}).waitFor();assert.equal(await page.locator('.journey-action').count(),0);mode='admin';await page.getByRole('button',{name:'Tentar novamente',exact:true}).click();await page.getByText('Exploração do administrador · sem registro de progresso',{exact:true}).waitFor();assert.equal(await page.locator('.journey-stop.is-locked').count(),0);
await page.emulateMedia({reducedMotion:'reduce'});assert.equal(await page.locator('.journey-stop').first().evaluate(e=>getComputedStyle(e).transitionDuration),'0s');assert.equal(await page.locator('.journey-scroll').evaluate(e=>getComputedStyle(e).animationName),'none');assert.deepEqual(errors,[]);
console.log('PASS compact markers, hidden initial details, tooltip, transparent hover, fade-in; map: guest, learner locks/completion, keyboard, hover, mobile scrolling/list 320–1440px, error/retry, admin, reduced motion; no JS errors.');
}finally{await browser?.close();try{process.kill(-server.pid,'SIGTERM');}catch{}}
