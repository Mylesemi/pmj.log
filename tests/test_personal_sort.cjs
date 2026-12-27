const fs=require('fs'),vm=require('vm'),assert=require('assert');
const source=fs.readFileSync(__dirname+'/../assets/app.js','utf8');
const projects=JSON.parse(fs.readFileSync(__dirname+'/../projects.json','utf8'));
const updates={items:{'land-scout':{updated_at:'2026-12-27T02:34:51Z'},movi:{updated_at:'2026-12-26T11:31:56Z'},nadle:{updated_at:'2026-12-20T22:03:58Z'}}};
const memory=new Map();
function browser({view='cards',hash='',shared=memory}={}){
 const elements=new Map(), handlers={}, winHandlers={};
 function el(k){ if(!elements.has(k)) elements.set(k,{innerHTML:'',hidden:false,value:'',textContent:'',addEventListener(t,f){handlers[k+':'+t]=f},before(){},classList:{toggle(){}}});return elements.get(k);}
 const loc={hash,pathname:'/pmj.log/',search:''};
 const doc={body:{dataset:{view,src:'projects.json',group:'category'}},documentElement:{dataset:{owner:'false'}},querySelector:el,querySelectorAll:()=>[],addEventListener(t,f){(handlers[t]??=[]).push(f)},createElement:()=>({})};
 const window={addEventListener(t,f){winHandlers[t]=f}};
 const ctx={document:doc,localStorage:{getItem:k=>shared.get(k)||null,setItem:(k,v)=>shared.set(k,v),removeItem:k=>shared.delete(k)},location:loc,history:{replaceState(a,b,s){loc.hash=s.startsWith('#')?s:''}},window,URLSearchParams,Map,Set,Date,Intl,console,IntersectionObserver:class{observe(){}},setTimeout:f=>f(),clearTimeout(){},fetch:async url=>({ok:true,json:async()=>JSON.parse(JSON.stringify(url.includes('project-updates')?updates:projects))})};
 vm.createContext(ctx);vm.runInContext(source,ctx);
 return {ctx,loc,el,handlers,winHandlers, order:()=>[...el('#grid').innerHTML.matchAll(/data-personal-visit="([^"]+)"/g)].map(m=>m[1]).filter((v,i,a)=>i===0||v!==a[i-1]),click(id,type='click',button=0){for(const h of handlers[type]||[]) h({type,button,defaultPrevented:false,target:{closest(s){return s==='a[data-personal-visit]'?{dataset:{personalVisit:id}}:null}}})},sort(s){handlers['#sort:change']({target:{value:s}})}};
}
(async()=>{
 let b=browser();await new Promise(setImmediate);
 assert.equal(b.el('#sort').value,'visits');assert(!b.el('#grid').innerHTML.includes('group-head'));
 for(let i=0;i<3;i++)b.click('movi');for(let i=0;i<2;i++)b.click('nadle');
 assert.deepEqual(b.order().slice(0,2),['movi','nadle']);assert(b.el('#grid').innerHTML.includes('내 방문 3회'));
 b.click('sigma','auxclick',1);b.click('movi','auxclick',2);b.click('not-real');
 assert.deepEqual(JSON.parse(memory.get('pmj.log.personal-service-visits.v1')),{movi:3,nadle:2,sigma:1});
 b=browser();await new Promise(setImmediate);assert.deepEqual(b.order().slice(0,3),['movi','nadle','sigma']);
 b.sort('updated');assert.equal(b.loc.hash,'#sort=updated');assert(!b.el('#grid').innerHTML.includes('group-head'));assert.deepEqual(b.order().slice(0,2),['land-scout','movi']);
 b.sort('title');assert.equal(b.loc.hash,'#sort=title');
 b.sort('visits');assert.deepEqual(b.order().slice(0,3),['movi','nadle','sigma']);
 b.handlers['#category-tabs:click']({target:{closest:()=>({dataset:{cat:'life'}})}});assert.equal(b.order()[0],'nadle');assert(!b.order().includes('movi'));
 let c=browser({shared:new Map()});await new Promise(setImmediate);assert.deepEqual(c.order().slice(0,2),['land-scout','movi']);assert.equal(c.el('#sort').value,'visits');
 c=browser({hash:'#sort=date'});await new Promise(setImmediate);assert.equal(c.el('#sort').value,'visits');
 c=browser({view:'shelf'});await new Promise(setImmediate);assert.equal(c.el('#sort').value,'date');
 c=browser({shared:new Map([['pmj.log.personal-service-visits.v1','{"movi":-12,"nadle":"777","sigma":3}']])});await new Promise(setImmediate);assert.equal(c.order()[0],'sigma');
 console.log('PASS: default, 3/2/1 visits, middle click, invalid IDs, persisted reload, filters, alternate sort, isolated browser, library sort, malformed values');
})().catch(e=>{console.error(e);process.exitCode=1});
