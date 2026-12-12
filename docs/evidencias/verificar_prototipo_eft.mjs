// Ejecutar desde la raíz con Node.js y Playwright. PLAYWRIGHT_MODULE admite una ruta
// al paquete existente. AURORA_BROWSER permite usar un Chromium instalado.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const { chromium } = await import(process.env.PLAYWRIGHT_MODULE
  ? pathToFileURL(path.resolve(process.env.PLAYWRIGHT_MODULE)).href : 'playwright');
const root = fileURLToPath(new URL('../../', import.meta.url));
const evidenceDir = path.join(root, 'docs/evidencias');
const temp = await fs.mkdtemp(path.join(os.tmpdir(), 'aurora-eft-'));
const revision = '007b6745a7fd195e1e0396652bef980f1e28376b';
const images = ['agenda_operativa_eft.png', 'ficha_movil_eft.png', 'acceso_restringido_eft.png'];
const auditKey = 'aurora-access-demo-v1';
const ethical = 'El riesgo estimado corresponde a una cita específica y no constituye una valoración del paciente. Utilice esta información exclusivamente para ofrecer apoyo y recordatorios preventivos';
const hash = value => createHash('sha256').update(value).digest('hex');
const passed = [];
const errors = [];
const requests = [];
const expected = JSON.parse(await fs.readFile(path.join(evidenceDir, 'refactorizacion_notebooks_2026-11-26.json'), 'utf8'));
const original = execFileSync('git', ['show', revision + ':index_prototipo.html'], { cwd: root, maxBuffer: 16 * 1024 * 1024 });
assert.equal(hash(original), expected.sha256['index.html'].actual);
const html = await fs.readFile(path.join(root, 'index_prototipo.html'));
const artifactHashes = {};
for (const name of ['models/mejor_modelo_lgbm.joblib', 'models/metricas.json', 'models/mejores_hiperparametros.json']) {
  artifactHashes[name] = hash(await fs.readFile(path.join(root, name)));
  assert.equal(artifactHashes[name], expected.sha256[name].actual, name);
}
await fs.writeFile(path.join(temp, 'ev3.html'), original);
const browser = await chromium.launch({
  headless: true, ...(process.env.AURORA_BROWSER ? { executablePath: process.env.AURORA_BROWSER } : {})
});
const ctx = await browser.newContext({ offline: true, viewport: { width: 1440, height: 960 }, locale: 'es-CL' });
const page = await ctx.newPage();
page.setDefaultTimeout(5000);
page.on('pageerror', err => errors.push(String(err)));
page.on('console', msg => { if (msg.type() === 'error') errors.push(msg.text()); });
page.on('request', req => { if (/^https?:/.test(req.url())) requests.push(req.url()); });

const $ = selector => page.locator(selector);
async function check(name, action) {
  await action();
  passed.push(name);
  console.log('OK · ' + name);
}
async function visible(selector) { await $(selector).waitFor({state:'visible'}); }
async function click(selector) { await $(selector).click(); }
async function modalClosed(selector) { await $(selector).waitFor({state:'hidden'}); }
async function adminMode() { return await $('#modeSwitch').getAttribute('aria-checked') === 'true'; }
async function credentials(id, code) {
  await $('#accessUser').fill(id);
  await $('#accessCode').fill(code);
  await click('#accessSubmit');
}
async function signIn(id, code) {
  await click('#modeSwitch');
  await credentials(id, code);
  await modalClosed('#accessDialog');
  assert.ok(await adminMode());
}
async function dataSnapshot(tab) {
  return await tab.evaluate(() => ({
    // La igualdad de la huella del modelo cubre también categorías, métricas y umbrales.
    model: JSON.stringify(modelo),
    cases: jornada.map(c => ({ id:c.id, original: c.score, sameDay: riesgo({...c, espera:0}),
      noHistory: riesgo({...c, historia:0}) })),
    names: jornada.map(c => c.nombre)
  }));
}
let names = [];
async function checkIdentity(label) {
  // Se inspecciona el DOM de interfaz, incluido el contenido oculto de pestañas y diálogos.
  // Los scripts de un HTML autónomo contienen los datos ficticios, fuera de esta comprobación.
  const ui = await page.evaluate(() => {
    const copy = document.body.cloneNode(true);
    copy.querySelectorAll('script,style,svg,noscript').forEach(n => n.remove());
    const extra = [...copy.querySelectorAll('*')].flatMap(n =>
      ['aria-label','aria-description','alt','title','placeholder'].map(k => n.getAttribute(k) || ''));
    return [copy.textContent, ...extra, ...[...document.querySelectorAll('input,textarea,select')].map(n => n.value)].join('\n');
  });
  for (const name of names) {
    for (const token of name.split(' ')) assert.ok(!new RegExp('\\b' + token + '\\b','i').test(ui), label + ': ' + token);
  }
  assert.ok(!/^[A-Z]{2}$/.test((await $('#detail .avatar').allTextContents()).join('').trim()), label + ': iniciales');
}
async function readAudit() {
  return await page.evaluate(key => JSON.parse(localStorage.getItem(key)), auditKey);
}
async function screenshot(file) {
  await page.screenshot({path:path.join(temp,file),animations:'disabled'});
}
const layout = [];
let comparison;
try {
  const refPage = await ctx.newPage();
  await refPage.goto(pathToFileURL(path.join(temp, 'ev3.html')).href);
  const reference = await dataSnapshot(refPage);
  await refPage.close();
  await page.goto(pathToFileURL(path.join(root, 'index.html')).href);
  await visible('#rows tr:first-child');
  names = reference.names;
  await check('Doce puntajes y 24 escenarios coinciden exactamente con EV3', async () => {
    const current = await dataSnapshot(page);
    assert.equal(hash(current.model), hash(reference.model));
    assert.deepEqual(current.cases, reference.cases);
    comparison = {referencia:revision, modelos_sha256:hash(reference.model), arboles:JSON.parse(current.model).trees.length,
      variables:JSON.parse(current.model).features.length, artefactos_sha256:artifactHashes,
      citas:current.cases.map(c=>({id:c.id,probabilidad:c.original})), escenarios:24, diferencia_maxima:0};
  });
  await check('Inicio operativo, doce ID, aviso ético y nombres ocultos', async () => {
    assert.equal(await adminMode(), false);
    assert.equal(await $('#rows tr').count(), 12);
    assert.equal((await $('body').innerText()).split(ethical).length,2);
    await checkIdentity('inicio');
    await screenshot(images[0]);
  });
  await check('Búsqueda por ID y selección con teclado', async () => {
    await $('#query').fill('am-2402');
    assert.equal(await $('#rows tr').count(),1);
    const target=$('#rows tr button');
    await target.focus();
    await target.press('Enter');
    assert.match(await $('#detail').innerText(), /AM-2402/);
    await $('#query').fill(names[0]);
    assert.equal(await $('#rows tr').count(),0, 'El nombre no debe servir para buscar en operación');
    await $('#query').fill('AM-2401');
    await $('#rows tr button').press('Enter');
    await $('#query').fill('');
  });
  await check('Acceso denegado por clave incorrecta, rol médico y rol operativo', async () => {
    for (const [id,code] of [['DIR-01','incorrecto'],['MED-04','AUR-M04'],['OP-03','AUR-O03']]) {
      if (!(await $('#accessDialog').isVisible())) await click('#modeSwitch');
      await credentials(id,code);
      assert.equal(await adminMode(),false);
      assert.match(await $('body').innerText(), /denegad/i);
    }
    if (await $('#accessDialog').isVisible()) await page.keyboard.press('Escape');
    await modalClosed('#accessDialog');
    await checkIdentity('denegación');
  });
  await check('Contacto puntual autorizado para una sola cita', async () => {
    await click('#detail [data-do="directory"]');
    await credentials('OP-03','AUR-O03');
    await visible('#contactDialog');
    const info = await $('#contactDialog').innerText();
    assert.match(info,/AM-2401/);
    assert.doesNotMatch(info,/AM-2402/);
    assert.match(info,/fictici|simulad/i);
    assert.equal(await adminMode(),false);
    await checkIdentity('contacto puntual');
    await click('#contactClose');
    await modalClosed('#contactDialog');
  });
  await check('Explicación y escenario de la cita seleccionada', async () => {
    await click('#detail [data-do="explain"]');
    assert.match(await $('#prob').innerText(),/57[,.]4/);
    assert.ok((await $('#factors').innerText()).trim());
    await $('#wait').press('Home');
    assert.match(await $('#what').innerText(),/6[,.]6/);
    await checkIdentity('explicación');
    await click('#restore');
    assert.equal(await $('#what').innerText(),await $('#prob').innerText());
    await click('#back');
  });
  await check('Registro de contacto y seguimiento', async () => {
    for(const [action, expectedState] of [['contact','Contacto registrado'],['follow','En seguimiento']]){
      await click('#detail [data-do="'+action+'"]');
      await checkIdentity('formulario de gestión');
      await click('#confirm');
      await page.waitForFunction(text => document.querySelector('#rows tr[data-case="AM-2401"]').innerText.includes(text),expectedState);
      await checkIdentity('gestión guardada');
    }
  });
  await check('SMS simulado, comprobante y registro operativo', async () => {
    await click('#detail [data-do="sms"]');
    await visible('#messageText');
    assert.match(await $('#smsContext').innerText(),/555 ••00/);
    await click('#smsPhone');
    await credentials('OP-03','AUR-O03');
    await visible('#contactDialog');
    assert.match(await $('#contactDestination').innerText(),/555 0100/);
    await click('#contactClose');
    await modalClosed('#contactDialog');
    await checkIdentity('SMS y previsualización');
    await $('#outcomeSms').selectOption('delivered');
    await click('#sendSms');
    await page.waitForFunction(()=>document.querySelector('#receiptState').textContent==='Entregado');
    await checkIdentity('comprobante');
    await click('#ledgerLink');
    assert.match(await $('#deliveryCount').innerText(),/1 entregados \/ 1 enviados/);
    await checkIdentity('mensajería');
    await click('#navAgenda');
  });
  await check('Jefatura autorizada, auditoría y regreso inmediato a operación', async () => {
    await signIn('JEF-02','AUR-J02');
    assert.match(await $('#rows').innerText(),/Clara Azevedo/);
    await click('#showAudit');
    await visible('#auditLog');
    const log=await $('#auditLog').innerText();
    assert.match(log,/denegad/i);
    assert.match(log,/JEF-02/);
    assert.ok(!JSON.stringify(await readAudit()).includes('AUR-J02'));
    await page.keyboard.press('Escape');
    await click('#modeSwitch');
    assert.equal(await adminMode(),false);
    await checkIdentity('tras salida');
  });
  await check('Inactividad bloquea la sesión y cierra un diálogo con identidad', async () => {
    await page.clock.install();
    await signIn('DIR-01','AUR-D01');
    await click('#detail [data-do="contact"]');
    assert.match(await $('#dlgContext').innerText(),/Clara/);
    await page.clock.fastForward(121000);
    await modalClosed('#actionDialog');
    assert.equal(await adminMode(),false);
    await checkIdentity('bloqueo automático');
  });
  await check('Recarga restablece operación y conserva historial de gestiones', async () => {
    await signIn('DIR-01','AUR-D01');
    await page.reload();
    await visible('#rows tr:first-child');
    assert.equal(await adminMode(),false);
    await checkIdentity('tras recarga');
    await click('#navSms');
    assert.equal(await $('#smsRows tr').count(),1);
    await click('#navAgenda');
  });
  await check('SMS y nota heredados se protegen al cambiar de vista y reintentar',async () => {
    // Inserta datos de la EV3 con texto libre previo a las reglas de visualización.
    await page.evaluate(() => {
      const existing=JSON.parse(localStorage.getItem('aurora-mensajeria-v3'));
      const createdAt=Date.now()-10000;
      existing.log['AM-2403']=[{type:'sms', id:'SIM-2403-01',text:'Clara Azevedo y Helena Duarte.',
        template:'confirm',createdAt,outcome:'undelivered',reportAt:createdAt+3050},
        {type:'contact', text:'Helena Duarte atendió la llamada.'}];
      localStorage.setItem('aurora-mensajeria-v3',JSON.stringify(existing));
    });
    await page.reload();
    await $('#rows tr[data-case="AM-2403"] button').press('Enter');
    await checkIdentity('nota heredada');
    await click('#detail [data-do="sms"]');
    await checkIdentity('mensaje heredado');
    await click('#retrySms');
    await checkIdentity('reintento de texto heredado');
    await click('#sendSms');
    await visible('#receiptId');
    await click('#receiptBack');
    await click('#navSms');
    assert.equal(await $('#smsRows tr').count(),3);
    await checkIdentity('reintento en registro');
    await click('#navAgenda');
  });
  await check('Ficha adaptable y utilizable en escritorio, tableta y móvil', async () => {
    for(const [width,height] of [[1440,960],[1280,720],[1024,768],[768,1024],[390,844],[320,640]]){
      await page.setViewportSize({width,height});
      await $('#rows tr[data-case="AM-2401"] button').press('Enter');
      const sample=await page.evaluate(()=>{
        const grid=document.querySelector('.workgrid');
        const detail=document.querySelector('#detail');
        const board=document.querySelector('.board').getBoundingClientRect();
        const d=detail.getBoundingClientRect();
        return {ancho:innerWidth,alto:innerHeight,ancho_ficha:d.width,proporcion:d.width/grid.clientWidth,
          disposicion:getComputedStyle(detail).position,apilada:d.top>=board.bottom-1||d.bottom<=board.top+1,
          ancho_documento:document.documentElement.scrollWidth,
          botones:[...detail.querySelectorAll('button[data-do]')].map(b=>({accion:b.dataset.do,alto:b.getBoundingClientRect().height}))};
      });
      assert.ok(sample.ancho_documento<=width+1, JSON.stringify(sample));
      if(width>=1280){
        assert.equal(sample.disposicion,'sticky');
        assert.ok(sample.proporcion>=0.35 && sample.proporcion<=0.405, JSON.stringify(sample));
      }
      if(width<=768)assert.ok(sample.apilada, JSON.stringify(sample));
      assert.ok(sample.botones.every(b=>b.alto>=24), JSON.stringify(sample.botones));
      layout.push(sample);
      if(width===390) {
        await $('#detail').scrollIntoViewIfNeeded();
        await screenshot(images[1]);
      }
    }
  });
  await page.setViewportSize({width:1440,height:960});
  await click('#modeSwitch');
  await visible('#accessDialog');
  await screenshot(images[2]);
  await check('Ningún error JavaScript ni solicitud HTTP durante el recorrido offline',async ()=>{
    assert.deepEqual(errors,[]);
    assert.deepEqual(requests,[]);
  });
  const report={fecha:new Date().toISOString(),navegador:browser.version(),canal:browser.browserType().name(),
    modo:'HTML local sin conexión; contexto temporal nuevo',archivo:'index_prototipo.html',sha256:hash(html),
    verificaciones_aprobadas:passed,modelo:comparison,disenos:layout,errores_javascript:errors,solicitudes_http:requests,
    capturas:images,alcance:'Verificación funcional con datos y credenciales de demostración. El efecto sobre sesgo de confirmación requiere evaluación comparativa con usuarios.'};
  for(const name of images)await fs.copyFile(path.join(temp,name),path.join(evidenceDir,name));
  await fs.writeFile(path.join(evidenceDir,'verificacion_prototipo_eft.json'),JSON.stringify(report,null,2)+'\n','utf8');
} finally {
  await browser.close();
  await fs.rm(temp,{recursive:true,force:true});
}

