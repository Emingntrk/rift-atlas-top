import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";
const read = name => readFileSync(new URL("../" + name,import.meta.url),"utf8");
class Element {
  constructor(tag="div"){
    this.tag=tag; this.children=[]; this.dataset={}; this.style={}; this.events={}; this.className=""; this._text=""; this._value="";
    this.classList={add:name => {this.className += " " + name;}};
  }
  set textContent(v){this._text=String(v);this.children=[];}
  get textContent(){return this._text+this.children.map(x=>x.textContent).join("");}
  set value(v){this._value=v;}
  get value(){return this._value;}
  get options(){return this.children;}
  get selectedOptions(){return this.children.filter(x=>x.value===this.value);}
  get lastChild(){return this.children.at(-1);}
  append(...nodes){this.children.push(...nodes);if(this.tag==="select"&&!this._value&&this.children.length)this._value=this.children[0].value;}
  replaceChildren(...nodes){this.children=[];this._value="";this._text="";this.append(...nodes);}
  setAttribute(k,v){this[k]=v;}
  addEventListener(k,fn){(this.events[k] ||= []).push(fn);}
  click(){for(const fn of this.events.click||[])fn({target:this});}
  focus(){}
  animate(){}
  querySelectorAll(selector){
    const classes=selector.split(" ").map(s=>s.replace(".","")),found=[];
    const visit=(node,parentMatch=false)=>{for(const c of node.children){
      const names=c.className.split(" "), match=names.includes(classes.at(-1));
      if(match&&(classes.length===1||parentMatch))found.push(c);
      visit(c,parentMatch||names.includes(classes[0]));
    }};
    visit(this);return found;
  }
}
test("profiles, plans, published data and scenario controls render",() => {
  const elements={};
  for(const m of read("index.html").matchAll(/<(\w+)[^>]*\bid="([^"]+)"/g))elements[m[2]]=new Element(m[1]);
  const context={window:{},document:{getElementById:id=>elements[id],createElement:tag=>new Element(tag)},
    matchMedia:()=>({matches:true}),fetch:()=>Promise.reject(Error("offline"))};
  context.document.currentScript = {dataset:{role:"top"}};
  for(const file of ["role-config.js","guides.js","published.js","catalog.js","atlas-names.js","atlas-guides.js","atlas-bootstrap.js","atlas-planner.js","app.js"])runInNewContext(read(file),context,{filename:file});
  assert.ok(elements["champion-grid"].children.length < 173);
  elements["class-filters"].children.find(b => b.textContent === "Tümü").click();
  const guides=context.window.ROLE_GUIDES,published=context.window.PUBLISHED_MATCHUPS;
  assert.equal(guides.length,173);assert.ok(published.length>=10);
  assert.equal(new Set(guides.map(g => g.id)).size,173);
  elements["focus-tabs"].children[1].click();assert.ok(elements["focus-detail"].textContent.length>10);
  for(const g of guides){
    elements["champion-grid"].children.find(b=>b.dataset.id===g.id).click();
    assert.ok(elements["guide-content"].textContent.includes(g.name));
    assert.equal(g.core.length,3);assert.equal(g.runes.length,8);
    const scenarios=elements["guide-content"].querySelectorAll(".situ-tabs .scenario");
    scenarios.at(-1).click();assert.ok(elements["guide-content"].textContent.includes("Örnek eşya sırası"));
    const snap=published.find(p=>p.champion===g.id.toLowerCase());
    if(snap){
      assert.ok(snap.matchups.every(m=>m.rate>=0&&m.rate<=100&&m.games>0));
      assert.equal(new Set(snap.matchups.map(m=>m.opponent.toLowerCase())).size,snap.matchups.length);
      assert.ok(snap.source.startsWith("https://"));
      assert.ok(elements["match-result"].textContent.includes("kazanma oranı"));
    }
  }
});
