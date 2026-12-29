// Run after tools/build.py, with jsdom available as for share.cjs.
const assert=require('node:assert/strict');
const {launch,wait}=require('./share.cjs');
(async()=>{
 const host=launch('#anadyr',1024,680);
 const {w,$}=host,doc=w.document;
 try{
  await host.ready();
  const ids=[...doc.querySelectorAll('[id]')].map(x=>x.id);
  assert.equal(new Set(ids).size,ids.length);
  const tabs=[...$('about').querySelectorAll('[role=tab]')];
  function check(name){
   assert($('about').open);
   assert.equal(doc.activeElement,$(name+'Tab'));
   for(const tab of tabs){
    const active=tab.id===name+'Tab';
    assert.equal(tab.getAttribute('aria-selected'),String(active));
    assert.equal(tab.tabIndex,active?0:-1);
    assert.equal($(tab.getAttribute('aria-controls')).hidden,!active)
   }
  }
  const key=(key,code=key)=>doc.activeElement.dispatchEvent(new w.KeyboardEvent('keydown',{key,code,bubbles:true,cancelable:true}));
  $('authorLink').click();check('author');
  assert.deepEqual([...$('authorPage').querySelectorAll('a')].map(a=>a.href),
    ['https://t.me/patch34','https://t.me/patch34_dev','https://github.com/patch-34']);
  $('close').click();assert(!$('about').open&&!w.qa().playing);
  $('play').click();await wait(70);host.tick();
  const before=w.qa();
  $('language').click();host.tick();
  assert.equal(doc.documentElement.lang,'en');
  assert.equal($('listenTab').textContent,'How to listen');
  assert(!/[а-яё]/i.test($('about').textContent));
  assert.deepEqual(w.qa().waves,before.waves);
  assert.equal(w.qa().voices,before.voices);
  assert(w.qa().playing&&w.qa().t>before.t);
  assert.equal($('play').getAttribute('aria-label'),'Pause');
  assert.equal(new w.URL(w.location.href).searchParams.get('lang'),'en');
  assert.equal($('voices').querySelector('.waveControl select').options[2].text,'Square');
  $('language').click();
  assert.equal(doc.documentElement.lang,'ru');
  assert.equal($('listenTab').textContent,'Как слушать');
  assert.deepEqual(w.qa().waves,before.waves);
  $('help').click();check('listen');key('ArrowRight');check('project');
  key('End');check('author');key('ArrowRight');check('listen');
  key('ArrowLeft');check('author');key('Home');check('listen');
  key(' ','Space');host.tick();
  assert(w.qa().playing&&w.qa().t>before.t);
  assert.equal(w.qa().voices,before.voices);
  $('close').click();$('projectLink').click();check('project');
  $('authorTab').click();assert(!$('authorPage').hidden);
  $('about').dispatchEvent(new w.MouseEvent('click',{clientX:-1,bubbles:true}));
  assert(!$('about').open&&w.qa().playing);
  console.log('PASS listening guide, links, keyboard navigation and continuous transport')
 }finally{w.close()}
})().catch(e=>{console.error(e.stack.slice(0,700));process.exitCode=1})
