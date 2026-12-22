(() => {
  const atlasRole = "top";
  const cfg = window.ROLE_CONFIG; Object.assign(cfg.itemNames,window.ATLAS_ITEM_NAMES); Object.assign(cfg.runeNames,window.ATLAS_RUNE_NAMES); const guides = window.ROLE_GUIDES, published = window.PUBLISHED_MATCHUPS;
  const $ = id => document.getElementById(id);
  const fitText = g => (g.fit === "common" ? "Yaygın rol" : g.fit === "experimental" ? "Rol dışı · Deneysel" : "Rol bilgisi bekleniyor") + " · " + (g.generated ? "Sınıf temelli öneri" : "Editoryal rehber");
  const state = {filter:"recommended",runePage:0,inventory:"",champion:cfg.defaultId,focus:0,objective:0,scenario:-1,start:null,version:"16.24.1",items:null,runes:{},samples:[],imported:false,hero:null};
  const el = (tag,cls,text) => {
    const e = document.createElement(tag);
    if(cls) e.className = cls;
    if(text !== undefined) e.textContent = text;
    return e;
  };
  const norm = s => String(s).toLocaleLowerCase("tr").normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/ı/g,"i").replace(/[^a-z0-9]/g,"");
  const current = () => guides.find(g => g.id === state.champion);
  const cdn = () => "https://ddragon.leagueoflegends.com/cdn/" + state.version;
  const icon = id => cdn() + "/img/champion/" + id + ".png";
  function img(src){
    const e = el("img"); e.alt = ""; e.loading = "lazy"; e.src = src;
    e.addEventListener("error",() => {e.src = "assets/portrait.svg";},{once:true}); return e;
  }
  function button(cls,label,fn){
    const b = el("button",cls,label); b.type = "button"; b.addEventListener("click",fn); return b;
  }
  function focusPlan(){
    const tabs = $("focus-tabs"); tabs.replaceChildren();
    cfg.steps.forEach(([title],i) => {
      const b = button("focus-tab",String(i+1).padStart(2,"0") + " · " + title,() => {
        state.focus = i; focusPlan(); tabs.children[i]?.focus({preventScroll:true});
      });
      b.setAttribute("aria-pressed",String(i === state.focus)); tabs.append(b);
    });
    const [title,desc] = cfg.steps[state.focus];
    $("focus-detail").replaceChildren(el("h3","",title),el("p","",desc));
    if(cfg.objectives){
      const host = $("objective-plan"), tabs = el("div","scenarios");
      cfg.objectives.forEach(([name],i) => {
        const b = button("scenario",name,() => {state.objective = i; focusPlan(); $("objective-plan").querySelectorAll(".scenario")[i]?.focus({preventScroll:true});});
        b.setAttribute("aria-pressed",String(i === state.objective)); tabs.append(b);
      });
      const [name,note] = cfg.objectives[state.objective];
      host.replaceChildren(el("p","example-label","Objektif seç"),tabs,el("p","reason",name + " · " + note));
    }
  }
  function renderFilters(){
    window.AtlasPlanner.filterBar($("class-filters"),state.filter,key => {
      state.filter = key; renderFilters(); champions();
    });
  }
  function champions(){
    const grid = $("champion-grid"), q = norm($("search").value);
    grid.replaceChildren();
    const found = guides.filter(g => window.AtlasPlanner.matches(g,state.filter,q));
    found.forEach(g => {
      const b = button("champion","",() => {
        state.champion = g.id; state.scenario = -1; state.start = null; state.runePage = 0; state.inventory = "";
        champions(); guide(); matchupControls();
        [...grid.children].find(x => x.dataset.id === g.id)?.focus({preventScroll:true});
      });
      b.dataset.id = g.id; b.dataset.fit = g.fit; b.setAttribute("aria-pressed",String(g.id === state.champion));
      b.append(img(icon(g.id)),el("span","",g.name)); grid.append(b);
    });
    $("search-empty").hidden = !!found.length;
    $("roster-count").textContent = found.length + " / " + guides.length + " şampiyon";
  }
  function items(ids,ordered=false){
    const row = el("div","item-list");
    ids.filter(Boolean).forEach((id,i) => {
      const item = state.items?.[id], box = el("div","item");
      const absent = state.items && (!item || item.maps?.["11"] === false || item.gold?.purchasable === false);
      if(ordered) box.append(el("b","item-step",String(i+1)));
      box.append(img(cdn() + "/img/item/" + id + ".png"),el("span","",(item?.name || cfg.itemNames[id] || "Eşya #" + id) + (absent ? " · Yamada kontrol et" : "")));
      row.append(box);
    }); return row;
  }
  function block(title,content){
    const b = el("div","guide-block"); b.append(el("h4","subhead",title),content); return b;
  }
  function guide(){
    const g = current(), host = $("guide-content");
    $("hero-art").style.backgroundImage = 'url("https://ddragon.leagueoflegends.com/cdn/img/champion/splash/' + g.id + '_0.jpg"), url("assets/atlas.svg")';
    if(state.hero !== g.id && !matchMedia("(prefers-reduced-motion: reduce)").matches){
      $("hero-art").animate([{opacity:.4,transform:"scale(1.015)"},{opacity:1,transform:"scale(1)"}],{duration:450,easing:"ease-out"});
    }
    state.hero = g.id; $("hero-name").textContent = g.name;
    const head = el("div","guide-head"), intro = el("div");
    intro.append(el("h3","",g.name),el("p","",g.style),el("p","fit-label",fitText(g))); head.append(img(icon(g.id)),intro);
    const body = el("div","guide-body enter");
    body.append(el("p","reason guide-intro",g.description));
    const start = el("div"), choices = g.startChoices || [];
    if(choices.length > 1){
      const index = state.start ?? 0, tabs = el("div","scenarios");
      choices.forEach((choice,i) => {
        const b = button("scenario",choice.label,() => {state.start = i; guide(); host.querySelectorAll(".start-tabs .scenario")[i]?.focus({preventScroll:true});});
        b.setAttribute("aria-pressed",String(i === index)); tabs.append(b);
      });
      tabs.classList.add("start-tabs"); start.append(tabs,items(choices[index].items),el("p","reason",choices[index].note));
    } else start.append(items(g.start));
    body.append(block("Başlangıç eşyaları",start),block("Çekirdek dizilim",items([g.core[0],g.boots,...g.core.slice(1)],true)));
    const options = window.AtlasPlanner.options(g,atlasRole,state.items);
    const situ = el("div"), tabs = el("div","scenarios");
    ["Standart",...options.map(o => o.label)].forEach((label,i) => {
      const b = button("scenario",label,() => {state.scenario = i-1; guide(); host.querySelectorAll(".situ-tabs .scenario")[i]?.focus({preventScroll:true});});
      b.setAttribute("aria-pressed",String(state.scenario === i-1)); tabs.append(b);
    });
    tabs.classList.add("situ-tabs"); situ.append(tabs);
    if(state.scenario < 0) situ.append(el("p","reason","Çekirdek dizilimi başlangıç noktası olarak kullan. Rakibin hasar türü ve takım ihtiyacına göre uyarlayabilirsin."));
    else {
      const o = options[state.scenario];
      situ.append(items(o.items),el("p","reason",o.reason),el("p","example-label","Örnek eşya sırası"),
        items([...new Set([g.core[0],g.boots,g.core[1],o.items[0],g.core[2]])],true));
    }
    body.append(block("Durumsal eşyalar",situ));
    const inventory = el("div");
    window.AtlasPlanner.inventory(inventory,g,atlasRole,state,options[state.scenario],state.items,items,guide);
    body.append(block("Geç oyun envanteri",inventory));
    const runeInfo = el("div"), runeTabs = el("div","scenarios");
    const pages = window.AtlasPlanner.runePages(g,atlasRole), page = pages[state.runePage] || pages[0];
    pages.forEach((p,i) => {
      const b = el("button","rune-tab",p.label); b.type = "button";
      b.setAttribute("aria-pressed",String(i === state.runePage));
      b.addEventListener("click",() => {state.runePage = i; guide();}); runeTabs.append(b);
    });
    runeInfo.append(runeTabs);
    function runeGroup(label,ids){
      const group = el("div","rune-group"), row = el("div","rune-row");
      ids.forEach(id => {
        const r = state.runes[id], chip = el("span","rune");
        if(r?.icon) chip.append(img("https://ddragon.leagueoflegends.com/cdn/img/" + r.icon));
        chip.append(el("span","",r?.name || window.ATLAS_RUNE_NAMES[id] || "Rün #" + id)); row.append(chip);
      });
      group.append(el("p","example-label",label),row); return group;
    }
    runeInfo.append(runeGroup("Ana yol",page.runes.slice(0,5)),runeGroup("İkincil yol",page.runes.slice(5)),el("p","reason",page.reason));
        body.append(block("Önerilen rünler",runeInfo));
    if(g.pair) body.append(block("ADC uyumu",el("p","reason",g.pair[0] + " · " + g.pair[1])));
    host.replaceChildren(head,body);
  }
  function valid(data){
    const ids = new Set(guides.map(g => g.id));
    if(!data || data.schema !== 1 || !Array.isArray(data.samples) || !data.samples.every(s =>
      s && ids.has(s.champion) && ids.has(s.opponent) && s.champion !== s.opponent && /^\d+\.\d+$/.test(s.patch) &&
      Number.isSafeInteger(s.games) && s.games > 0 && Number.isSafeInteger(s.wins) && s.wins >= 0 && s.wins <= s.games))
      throw Error("Geçersiz veri biçimi.");
    const keys = data.samples.map(s => [s.patch,s.champion,s.opponent].join("|"));
    if(new Set(keys).size !== keys.length) throw Error("Tekrarlanan eşleşme kaydı.");
    return data.samples;
  }
  const snapshot = () => published.find(p => p.champion === state.champion.toLowerCase());
  function matchupControls(){
    const g = current(), sel = $("opponent"), old = sel.value, snap = snapshot();
    $("match-champion").textContent = g.name + " · Rakip eşleşmeleri";
    sel.replaceChildren();
    const choices = new Map();
    for(const m of snap?.matchups || []){
      const known = guides.find(x => norm(x.name) === norm(m.opponent));
      if(known?.id === g.id) continue;
      choices.set(norm(m.opponent),{name:known?.name || m.opponent,value:known?.id || "external:" + m.opponent});
    }
    guides.filter(x => x.id !== g.id).forEach(x => {
      if(!choices.has(norm(x.name))) choices.set(norm(x.name),{name:x.name,value:x.id});
    });
    choices.forEach(c => {const o = el("option","",c.name); o.value = c.value; sel.append(o);});
    if([...sel.options].some(o => o.value === old)) sel.value = old;
    if(snap && !snap.matchups.some(m => norm(m.opponent) === norm(sel.selectedOptions[0]?.textContent || ""))){
      const first = choices.get(norm(snap.matchups[0].opponent));
      if(first) sel.value = first.value;
    }
    const patch = $("match-patch"), previous = patch.value; patch.replaceChildren();
    if(snap){const o = el("option","",(snap.provider || "LUM.GG") + " · " + snap.patch); o.value = "published"; patch.append(o);}
    const patches = [...new Set(state.samples.filter(s => s.champion === g.id).map(s => s.patch))].sort((a,b) => b.localeCompare(a,undefined,{numeric:true}));
    patches.forEach(p => {const o = el("option","","Yüklenen veri · " + p); o.value = "local:" + p; patch.append(o);});
    if(!patch.options.length){const o = el("option","","Veri yok"); o.value = ""; patch.append(o);}
    if([...patch.options].some(o => o.value === previous)) patch.value = previous;
    matchup();
  }
  const percent = n => "%" + n.toLocaleString("tr-TR",{maximumFractionDigits:1});
  function matchup(){
    window.AtlasPlanner.portraits($("match-portraits"),current(),$("opponent"),guides,state.version);
    const source = $("match-patch").value, opponent = $("opponent").value, snap = snapshot();
    const name = $("opponent").selectedOptions[0]?.textContent || "", result = $("match-result"), picks = $("match-picks");
    result.replaceChildren(); picks.replaceChildren();
    let row, rows = [], label = "", url = "";
    if(source === "published" && snap){
      row = snap.matchups.find(m => norm(m.opponent) === norm(name));
      rows = snap.matchups; label = (snap.provider || "LUM.GG") + " · Yama " + snap.patch + " · " + (snap.scope || "Ranked Solo/Duo · Emerald+");
      url = snap.source;
    } else if(source.startsWith("local:")){
      const patch = source.slice(6);
      rows = state.samples.filter(s => s.champion === state.champion && s.patch === patch).map(s => ({
        opponent:guides.find(g => g.id === s.opponent).name,rate:100*s.wins/s.games,games:s.games
      }));
      row = rows.find(m => norm(m.opponent) === norm(name)); label = "Yüklenen veri · Yama " + patch;
    }
    if(row){
      const bar = el("div","rate-bar"), fill = el("span"); bar.setAttribute("aria-hidden","true"); fill.style.width = row.rate + "%"; bar.append(fill);
      result.append(el("strong","",percent(row.rate) + " kazanma oranı"),el("p","muted",label + " · " + row.games.toLocaleString("tr-TR") + " maç" + (row.games < 30 ? " · Küçük örneklem" : "")),bar);
      if(url){const a = el("a","source-link","Kaynağı aç ↗"); a.href = url; a.target = "_blank"; a.rel = "noopener noreferrer"; result.append(a);}
    } else {
      result.append(el("strong","","Veri bulunamadı"),el("p","muted","Bu seçim için kayıt yok. Başka bir rakip veya kaynak seçebilirsin."));
      if(!snap){
        const a = el("a","source-link","LUM.GG eşleşmelerini kontrol et ↗");
        a.href = "https://lum.gg/lol/champions/" + state.champion.toLowerCase() + "/counters/" + cfg.key; a.target = "_blank"; a.rel = "noopener noreferrer"; result.append(a);
      }
    }
    [...rows].sort((a,b) => b.games-a.games).slice(0,6).forEach(m => {
      picks.append(button("match-pick","",() => {
        const o = [...$("opponent").options].find(x => norm(x.textContent) === norm(m.opponent));
        if(o){$("opponent").value = o.value; matchup();}
      }));
      picks.lastChild.append(el("span","",m.opponent),el("b","",percent(m.rate)));
    });
  }
  $("search").addEventListener("input",champions);
  $("opponent").addEventListener("change",matchup); $("match-patch").addEventListener("change",matchup);
  $("import-file").addEventListener("change",async e => {
    const file = e.target.files[0]; if(!file) return;
    try {
      state.samples = valid(JSON.parse(await file.text())); state.imported = true;
      $("import-status").textContent = "Dosya yüklendi · " + state.samples.length + " eşleşme"; matchupControls();
      const first = state.samples.find(s => s.champion === state.champion);
      if(first){$("match-patch").value = "local:" + first.patch; $("opponent").value = first.opponent; matchup();}
    } catch(err){$("import-status").textContent = err.message || "Dosya okunamadı.";}
    e.target.value = "";
  });
  renderFilters(); focusPlan(); champions(); guide(); matchupControls();
  window.addEventListener?.("roster:updated",champions);
  async function loadRiot(){
    try {
      const versions = await fetch("https://ddragon.leagueoflegends.com/api/versions.json").then(r => {if(!r.ok) throw Error(); return r.json();});
      if(!Array.isArray(versions) || !versions.length) throw Error();
      state.version = versions[0]; $("patch-label").textContent = "Yama " + state.version;
      const base = cdn() + "/data/tr_TR/";
      const [items,runes] = await Promise.all(["item.json","runesReforged.json"].map(p => fetch(base+p).then(r => {if(!r.ok) throw Error(); return r.json();})));
      state.items = items.data;
      runes.forEach(tree => {state.runes[tree.id] = tree; tree.slots.forEach(slot => slot.runes.forEach(r => {state.runes[r.id] = r;}));});
      champions(); guide();
    } catch(e){$("patch-label").textContent = "Yama " + state.version + " · sınırlı veri";}
  }
  async function loadSamples(){
    try {
      const r = await fetch("data/matchups.json"); if(!r.ok) return;
      const samples = valid(await r.json()); if(!state.imported){state.samples = samples; matchupControls();}
    } catch(e){}
  }
  loadRiot(); loadSamples();
})();
