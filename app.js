const products = window.CATALOG;
const stores = [["Брянск","ул. Авиационная, 7А"],["Москва","ул. Барклая, 8"],["Клинцы","ул. Дзержинского, 34"]];
const $ = id => document.getElementById(id);
const esc = value => String(value ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"})[c]);
const money = n => new Intl.NumberFormat("ru-RU").format(n) + " ₽";
const unique = a => [...new Set(a.filter(Boolean))];
const fromPrice = p => Math.min(...p.variants.map(v => v.price));
const colors = {"черн":"#454544","чёрн":"#454544","бел":"#f1f0ed","бургунд":"#864858","сереб":"#c2c3c5","оранж":"#e68748","голуб":"#a3c3d4","син":"#515b77","роз":"#e3bfc9","зелен":"#b0bda2","зелён":"#b0bda2","фиол":"#baaccc","лаванд":"#c1b4d8","желт":"#eddd82","жёлт":"#eddd82","серый":"#929493","титан":"#aaa49a"};
const swatch = name => Object.entries(colors).find(([key]) => name.toLowerCase().includes(key))?.[1];
let city = Number(localStorage.getItem("appliq-city")) || 0;
if (!stores[city]) city = 0;
let basket = [];
try {basket = JSON.parse(localStorage.getItem("appliq-basket") || "[]").filter(x => products[x.p]?.variants[x.v] && Number.isInteger(x.q) && x.q>0);} catch {}
let category = "Все устройства";
const cats = [category,...unique(products.map(p=>p.category))];
const featured = ["iPhone 17 Pro","MacBook Air 13 M5","AirPods Pro 3","Apple Watch Series 11 42 мм"];
const order = unique([...featured.map(n=>products.find(p=>p.name===n)),...products]);
let mode = "items";
const models = order.map(product => ({
  product, options: product.variants, pi: products.indexOf(product)
}));
const groups = models.map(({product,pi}) => {
  const byUrl = new Map();
  for (const variant of product.variants) {
    const listingKey = JSON.stringify([variant.url, variant.color, variant.memory]);
    if (!byUrl.has(listingKey)) byUrl.set(listingKey, {product, pi, options: []});
    byUrl.get(listingKey).options.push(variant);
  }
  return [...byUrl.values()];
});
// Show one listing from each model first, then the remaining configurations.
const listings = [...groups.map(group => group[0]), ...groups.flatMap(group => group.slice(1))];
const priceOf = row => Math.min(...row.options.map(v => v.price));
const labelOf = (row, key) => unique(row.options.map(v => v[key])).join(" / ");
function card(row) {
  const {product, pi, options} = row;
  const price = priceOf(row);
  const first = options.find(v => v.price === price);
  const details = [labelOf(row, "memory"), mode === "items" ? labelOf(row,"color") : ""].filter(Boolean);
  const palette = unique(options.map(v => v.color)).map(swatch).filter(Boolean).slice(0,5);
  return '<button class="card" data-p="'+pi+'" data-v="'+product.variants.indexOf(first)+'"><div class="photo"><img loading="lazy" src="'+esc(first.image || product.image)+'" alt=""></div><div class="caption"><div class="eyeline"><span>'+esc(product.category)+'</span><span>'+palette.map(c=>'<i class="dot" style="background:'+c+'"></i>').join('')+'</span></div><h3>'+esc(product.name)+'</h3><div class="small">'+esc(details.join(" · ") || first.name || product.category)+(product.availability==="inquiry"?" · Наличие по запросу":"")+'</div><div class="price"><span>'+(options.some(v=>v.price!==price)?'от ':'')+money(price)+'</span><span class="arrow" aria-hidden="true">→</span></div></div></button>';
}
function render(){
  $("categories").innerHTML = cats.map((c,i)=>'<button class="chip '+(c===category?'active':'')+'" data-cat="'+i+'" aria-pressed="'+(c===category)+'">'+esc(c)+'</button>').join("");
  document.querySelectorAll("[data-mode]").forEach(b => b.setAttribute("aria-pressed", String(b.dataset.mode === mode)));
  const terms = $("query").value.toLowerCase().trim().split(/\s+/).filter(Boolean);
  const items = (mode === "items" ? listings : models).filter(({product,options}) => {
    const haystack = [product.name,product.category,...options.map(v=>v.name)].join(" ").toLowerCase();
    return (category === cats[0] || product.category === category) && terms.every(t=>haystack.includes(t));
  });
  const sort = $("sort").value;
  if(sort) items.sort((a,b)=>sort==="az"?a.product.name.localeCompare(b.product.name,"ru"):(sort==="up"?1:-1)*(priceOf(a)-priceOf(b)));
  $("cards").innerHTML = items.map(card).join("") || '<p class="empty">По этому запросу устройств нет. Попробуйте другое название или категорию.</p>';
  $("result").textContent = "Найдено: " + items.length;
  $("summary").textContent = "Позиций в каталоге: "+listings.length+" · Комплектаций: "+products.reduce((s,p)=>s+p.variants.length,0);
}

function modal(title,html){$("modal").classList.remove("configuring");$("mt").textContent=title;$("body").innerHTML=html;if(!$("modal").open)$("modal").showModal();}
$("close").onclick=()=>$("modal").close();
$("modal").onclick=e=>{if(e.target===$("modal")){const r=$("modal").getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)$("modal").close();}};
function sync(){localStorage.setItem("appliq-basket",JSON.stringify(basket));const count=basket.reduce((s,x)=>s+x.q,0);$("count").hidden=!count;$("count").textContent=count;$("city").textContent=stores[city][0];}
function shopList(){
  modal("Магазины и самовывоз",'<div class="stores">'+stores.map(([name,addr],i)=>'<button class="store '+(i===city?'active':'')+'" data-city="'+i+'"><strong>'+name+(i===city?' ✓':'')+'</strong><span>'+addr+'</span><span>Ежедневно, 10:00–20:00</span></button>').join("")+'</div>');
  $("body").querySelectorAll("[data-city]").forEach(b=>b.onclick=()=>{city=Number(b.dataset.city);localStorage.setItem("appliq-city",city);sync();$("modal").close();});
}
const finishColors = {
  "Шалфейный":"#a5b4a1","Светло-золотой":"#e6d9ba","Индиго":"#5d637e",
  "Румянец":"#eccbc7","Цитрус":"#dbe6a3","Темная ночь":"#343943",
  "Сияющая звезда":"#e2dcd0","Розовое золото":"#dab7ab","Мятный":"#abcab8",
  "Морская бирюза":"#78a59f","Ультрамарин":"#7685d2"
};
function detail(pi,vi=0){
  const p = products[pi];
  let selected = vi;
  const fields = [
    ["color","Цвет"], ["memory",p.variants.some(v=>v.memory.includes("/"))?"ОЗУ / накопитель":"Память"], ["sim","Тип SIM"]
  ].filter(([key])=>p.variants.some(v=>v[key]));
  const specs = Object.entries(p.specs).filter(([key])=>!["Память","Цвет","SIM"].includes(key));
  modal(p.name, '<div class="builder"><div class="build-grid"><div class="product-stage"><img id="buildImage" alt=""></div><div class="build-options"><h2>'+esc(p.name)+'</h2><div id="optionGroups"></div></div></div><details class="build-spec"><summary>Характеристики</summary><p>'+esc(p.description)+'</p><dl>'+specs.map(([k,val])=>'<div><dt>'+esc(k)+'</dt><dd>'+esc(val)+'</dd></div>').join("")+'</dl><a id="buildSource" target="_blank" rel="noopener">Карточка магазина ↗</a></details><div class="build-buy"><div><strong id="buildPrice" aria-live="polite"></strong><small>'+(p.availability==="inquiry"?"Наличие и цену уточнит магазин":"При оплате наличными")+'</small></div><button id="add" class="dark">В корзину <span>→</span></button></div></div>');
  $("modal").classList.add("configuring");
  $("mt").textContent = "Выбор комплектации";
  $("modal").scrollTop = 0;
  const update = () => {
    const v = p.variants[selected];
    const img = $("buildImage");
    if(img.getAttribute("src")!==v.image){
      img.src=v.image||p.image;
      if(!matchMedia("(prefers-reduced-motion: reduce)").matches)img.animate([{opacity:.6},{opacity:1}],{duration:200});
    }
    img.alt=[p.name,v.color].filter(Boolean).join(", ");
    $("buildPrice").textContent=money(v.price);
    $("buildSource").href=v.url||p.url;
    $("optionGroups").innerHTML=fields.map(([key,label],i)=>{
      const compatible=p.variants.filter(a=>fields.slice(0,i).every(([k])=>a[k]===v[k]));
      const values=unique(compatible.map(a=>a[key]));
      const choices=values.map((value,j)=>{
        const picked=value===v[key], color=finishColors[value]||swatch(value)||"#c7c7c7";
        return '<button type="button" class="'+(key==="color"?"finish":"option")+'" data-field="'+i+'" data-choice="'+j+'" aria-label="'+esc(value)+'" title="'+esc(value)+'" aria-pressed="'+picked+'">'+(key==="color"?'<i style="background:'+color+'"></i>':esc(value))+'</button>';
      }).join("");
      return '<fieldset><legend>'+label+(key==="color"?'<span> · '+esc(v.color)+'</span>':'')+'</legend><div class="choices">'+choices+'</div></fieldset>';
    }).join("") || (v.name!==p.name?'<p class="fixed-version">'+esc(v.name)+'</p>':'');
  };
  $("optionGroups").onclick=e=>{
    const b=e.target.closest("[data-field]");
    if(!b)return;
    const i=Number(b.dataset.field),key=fields[i][0],current=p.variants[selected];
    const candidates=p.variants.filter(a=>fields.slice(0,i).every(([k])=>a[k]===current[k]));
    const value=unique(candidates.map(a=>a[key]))[Number(b.dataset.choice)];
    const score=a=>fields.slice(i+1).reduce((sum,[k],j)=>sum+(a[k]===current[k]?4-j:0),0);
    const next=candidates.filter(a=>a[key]===value).sort((a,b)=>score(b)-score(a)||a.price-b.price)[0];
    selected=p.variants.indexOf(next);
    update();
    $("optionGroups").querySelector('[data-field="'+i+'"][aria-pressed="true"]').focus({preventScroll:true});
  };
  $("add").onclick=()=>{
    let item=basket.find(x=>x.p===pi && x.v===selected);
    if(item)item.q++;else basket.push({p:pi,v:selected,q:1});
    sync();cart();
  };
  update();
}

function cart(){
 const total=basket.reduce((n,x)=>n+x.q*products[x.p].variants[x.v].price,0);
 if(!basket.length){modal("Корзина",'<p class="notice">Корзина пока пуста.</p><button class="dark" id="continue">Перейти в каталог</button>');$("continue").onclick=()=>{$("modal").close();location.hash="catalog";};return;}
 const lines=basket.map((x,i)=>{const p=products[x.p],v=p.variants[x.v];return '<div class="line"><div><strong>'+esc(p.name)+'</strong><div class="small">'+esc(v.name)+'</div><div><button aria-label="Уменьшить количество" data-step="-1" data-i="'+i+'">−</button> '+x.q+' <button aria-label="Увеличить количество" data-step="1" data-i="'+i+'">+</button></div></div><strong>'+money(v.price*x.q)+'</strong></div>';}).join("");
 const message=["Здравствуйте! Хочу уточнить наличие и оформить самовывоз.",...basket.map(x=>{const p=products[x.p],v=p.variants[x.v];return p.name+" — "+v.name+" × "+x.q+", "+money(v.price*x.q);}),"Итого: "+money(total),"Магазин: "+stores[city].join(", ")].join("\n");
 modal("Корзина",lines+'<div class="field"><label for="pickup">Магазин самовывоза</label><select id="pickup">'+stores.map((s,i)=>'<option value="'+i+'" '+(i===city?'selected':'')+'>'+s.join(" · ")+'</option>').join("")+'</select></div><div class="small">Ежедневно, 10:00–20:00</div><div class="bigprice">Итого '+money(total)+'</div><p class="small">Отправьте список менеджеру в Telegram. Он подтвердит наличие, стоимость и время самовывоза.</p><a class="dark order" href="https://t.me/leonidQvadim?text='+encodeURIComponent(message)+'" target="_blank" rel="noopener">Запросить самовывоз ↗</a><a class="source" href="tel:+79158026969">Позвонить в магазин</a>');
 $("pickup").onchange=e=>{city=+e.target.value;localStorage.setItem("appliq-city",city);sync();cart();};
 $("body").querySelectorAll("[data-step]").forEach(b=>b.onclick=()=>{basket[+b.dataset.i].q+=+b.dataset.step;basket=basket.filter(x=>x.q>0);sync();cart();});
}
$("categories").onclick=e=>{const b=e.target.closest("[data-cat]");if(b){category=cats[+b.dataset.cat];render();}};
$("cards").onclick=e=>{const b=e.target.closest("[data-p]");if(b)detail(+b.dataset.p,Number(b.dataset.v||0));};
$("sort").onchange=render;$("query").oninput=render;
$("bag").onclick=cart;document.querySelectorAll("[data-stores]").forEach(b=>b.onclick=shopList);
$("find").onclick=()=>{$("searchbox").hidden=false;$("catalog").scrollIntoView();$("query").focus({preventScroll:true});};
$("unsearch").onclick=()=>{$("query").value="";$("searchbox").hidden=true;render();};
$("heroBtn").onclick=()=>{const i=products.findIndex(p=>p.name==="iPhone 17 Pro");detail(i,Math.max(0,products[i].variants.findIndex(v=>/оранж/i.test(v.color))));};
sync();render();

document.querySelectorAll("[data-mode]").forEach(button => button.onclick = () => { mode = button.dataset.mode; render(); });


