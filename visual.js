"use strict";
const $=s=>document.querySelector(s),screen=$("#screen"),overlay=$("#overlay"),second=$("#second"),ctx=screen.getContext("2d"),o=overlay.getContext("2d");
const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const colors=["#41e4aa","#65b7ff","#ffcd63","#c2ccd8"],levels=["L1 核心","L2 决策","L3 辅助","L4 装饰"];
const presets={"养成详情":"核心：升级/突破；决策：当前属性、提升量、材料与条件；辅助：返回、获取途径；装饰：角色特效与底纹。","主界面":"核心：当前主线/挑战；决策：关卡状态、关键资源；辅助：养成和活动入口；装饰：背景和氛围。","列表 / 背包":"核心：当前选中项或主要批量操作；决策：品质、数量、属性；辅助：筛选、排序与返回。","战斗 HUD":"核心：生存及即时战斗操作；决策：血量、倒计时、波次与技能；辅助：暂停、次要数值。","奖励 / 结算":"核心：结算结果和下一步；决策：实际获得奖励、数量；辅助：详情、返回。","商城 / 确认弹窗":"核心：明确购买或取消；决策：商品、价格、币种、限制；避免促销装饰掩盖代价。","其他":"先明确玩家的唯一主目标，再按决策必要性标注元素。"};
const rules=[
["I19","主焦点明确","缩小或模糊后，最先注意到的内容是否仍对应玩家目标？","降低竞争元素的亮度、饱和度或面积；集中强化主焦点。"],
["I01","核心入口与导航层级","标题、当前系统、核心入口是否一眼可辨？","拉开主次按钮尺寸、位置及对比；让常用入口位置稳定。"],
["I11","按钮状态辨识","可用、不可用、选中、请求中是否可区分？单张图只判断当前状态。","用明度、描边、图标和文字联合区分状态，禁用时说明原因。"],
["I04","页签选中态","当前页签是否比其他页签明确？","强化选中指示，弱化非选中态；动态切换待验证。"],
["I20","资源与价格","金额、币种、消耗和余额是否相邻、清楚？","金额与对应单位成组；将重要价格放近操作，降低其他资源干扰。"],
["I21","属性与数值对比","前后数值、增减、单位是否在同一阅读路径？","对齐同类属性；补充符号、文字，避免只靠红绿。"],
["I22","图标与术语","关键图标是否可理解，文字是否清晰？","给难理解图标增加短标签，统一语义，避免图标形态过于相近。"],
["I23","奖励状态","实际奖励、预期奖励、未领取与已领取是否分清？","明确状态文案与数量；不要将随机奖励表现为必得。"],
["I15","红点干扰","红点数量、位置是否干扰主目标？","控制红点竞争，避免多个非必要高亮；出现和消失规则待实机。"],
["I16","关闭与取消","关闭、取消与确认是否易分辨，且不易误触？","给关闭和取消稳定位置；与高风险确认保持间距。"],
["I18","高风险操作","是否突出消耗、对象和后果，而不是只突出购买？","费用、风险、取消入口均须清楚，不能靠弱化代价提高转化。"],
["I06","触控尺寸与间距","截图可见按钮是否过密？实际热区需真机验证。","扩大实际触控区、增加间距；iOS 44pt / Android 48dp 为原规范参考，非截图像素。"],
["I07","高频操作位置","主操作是否处于合理的单手触达区？","优先将高频操作放在易触达区域，实际握持待真机。"],
["I24","边缘与安全区","关键文字/返回/按钮是否贴近屏幕边缘？","给安全区留足空间，使用真实设备适配测试。"],
["I25","文本与密度","字级、行距、对齐、截断及大数字是否清楚？","统一文本层级、缩短无关文案，测试最长文本。"],
["I28","对比与可读性","灰度下仍能分辨关键状态和文字吗？","提高文字与背景的局部明度差，增加非颜色提示；不要仅凭灰度认定无障碍通过。"],
["S01","加载状态","是否能看出当前正在加载而非空状态？","加载、空状态分别设计；单图未呈现时记录待补齐。"],
["S02","空状态","无内容时是否说明原因及下一步？","减少无意义占位；提供简短解释和可执行入口。"]
];
let image=null,comparison=null,mode="original",regions=[],draft=null,analysis=null,serial=0,answers={};
const checkOptions=["未检查","通过（当前图）","需优化","待补状态/实机","不适用"];
function showChecks(){ $("#checks").innerHTML=rules.map(([id,title,q,s])=>{const c=window.UX_DATA.cases.find(x=>x.id===id),a=answers[id]||{};return '<article class="v-check"><div class="v-check-head"><b>'+esc(title)+'</b><select aria-label="'+esc(title)+' 结论" data-check="'+id+'">'+checkOptions.map(x=>'<option '+(x===(a.status||"未检查")?"selected":"")+'>'+esc(x)+'</option>').join("")+'</select></div><p>'+esc(q)+'</p><div class="reference">'+id+' · '+esc(c?.expected||"")+'</div><p class="v-tip">优化方向：'+esc(s)+'</p><textarea aria-label="'+esc(title)+' 备注" data-note="'+id+'" placeholder="观察 / 不适用原因 / 缺失状态">'+esc(a.note||"")+'</textarea></article>'}).join("");document.querySelectorAll("[data-check]").forEach(el=>el.onchange=()=>{const a=answers[el.dataset.check]||={};a.status=el.value;updateSummary()});document.querySelectorAll("[data-note]").forEach(el=>el.oninput=()=>{const a=answers[el.dataset.note]||={};a.note=el.value;updateSummary()})}
function updateSummary(){const a=rules.map(r=>answers[r[0]]||{});let done=a.filter(x=>x.status&&x.status!=="未检查"&&(x.status!=="不适用"||x.note?.trim())).length;$("#summary").textContent="已确认 "+done+" / "+rules.length+" 项 · 需优化 "+a.filter(x=>x.status==="需优化").length+" 项 · 待补状态/实机 "+a.filter(x=>x.status==="待补状态/实机").length+" 项（不适用须注明原因）"}
function loadFile(file,compare=false){if(!file||!["image/png","image/jpeg","image/webp"].includes(file.type)){alert("请选择 PNG / JPG / WebP 截图。");return}if(file.size>30*1024*1024){alert("请选择小于 30 MB 的截图。");return}const img=new Image(),url=URL.createObjectURL(file);img.onload=()=>{try{const max=1600,ratio=Math.min(1,max/Math.max(img.width,img.height)),c=document.createElement("canvas");c.width=Math.max(1,Math.round(img.width*ratio));c.height=Math.max(1,Math.round(img.height*ratio));c.getContext("2d").drawImage(img,0,0,c.width,c.height);const item={canvas:c,name:file.name,w:img.width,h:img.height};if(compare){comparison=item;mode="compare";draw();return}if(image&&regions.length&&!confirm("更换原图会清除现有框选。继续？"))return;image=item;if(typeof aiReview!=="undefined"){aiReview=null;$("#aiSummary").textContent="";}comparison=null;regions=[];draft=null;mode="original";analysis=analyze(c);$("#drop").hidden=true;$("#workspace").hidden=false;$("#imageInfo").textContent=file.name+" · "+img.width+"×"+img.height;draw();renderRegions();diagnose()}catch(e){alert("截图处理失败："+e.message)}finally{URL.revokeObjectURL(url)}};img.onerror=()=>{URL.revokeObjectURL(url);alert("图片无法读取。")};img.src=url}
function analyze(src){const c=document.createElement("canvas");const f=Math.min(1,320/Math.max(src.width,src.height));c.width=Math.max(1,Math.round(src.width*f));c.height=Math.max(1,Math.round(src.height*f));const w=c.width,h=c.height,n=w*h,cx=c.getContext("2d",{willReadFrequently:true});cx.drawImage(src,0,0,w,h);const rgba=cx.getImageData(0,0,w,h).data,Y=new Float32Array(n),S=new Float32Array(n),raw=new Float32Array(n);for(let i=0;i<n;i++){const r=rgba[4*i]/255,g=rgba[4*i+1]/255,b=rgba[4*i+2]/255;Y[i]=.2126*r+.7152*g+.0722*b;S[i]=Math.max(r,g,b)-Math.min(r,g,b)}const avg=Y.reduce((a,b)=>a+b,0)/n;for(let y=0;y<h;y++)for(let x=0;x<w;x++){let i=y*w+x,l=Y[y*w+Math.max(0,x-2)],r=Y[y*w+Math.min(w-1,x+2)],u=Y[Math.max(0,y-2)*w+x],d=Y[Math.min(h-1,y+2)*w+x];raw[i]=.48*(Math.abs(l-r)+Math.abs(u-d))/2+.32*Math.abs(Y[i]-avg)+.20*S[i]}let sorted=Array.from(raw).sort((a,b)=>a-b),p95=sorted[Math.floor((n-1)*.95)]||1;const val=Float32Array.from(raw,v=>Math.min(1,v/p95));const heat=document.createElement("canvas");heat.width=w;heat.height=h;const hc=heat.getContext("2d"),im=hc.createImageData(w,h);for(let i=0;i<n;i++){let v=val[i];im.data[4*i]=Math.round(255*Math.min(1,v*1.7));im.data[4*i+1]=Math.round(200*Math.max(0,1-Math.abs(v-.55)*2));im.data[4*i+2]=Math.round(190*(1-v));im.data[4*i+3]=Math.round(45+v*155)}hc.putImageData(im,0,0);return{w,h,val,heat,p95,mean:val.reduce((a,b)=>a+b,0)/n}}
function draw(){if(!image)return;const src=image.canvas;screen.width=src.width;screen.height=src.height;overlay.width=src.width;overlay.height=src.height;ctx.clearRect(0,0,screen.width,screen.height);ctx.filter=mode==="gray"?"grayscale(1)":mode==="blur"?"blur("+Math.max(3,Math.round(src.width*.015))+"px)":"none";ctx.drawImage(src,0,0);ctx.filter="none";if(mode==="heat")ctx.drawImage(analysis.heat,0,0,src.width,src.height);const comp=mode==="compare"&&comparison;$("#stage").classList.toggle("comparing",!!comp);second.hidden=!comp;if(comp){second.width=comparison.canvas.width;second.height=comparison.canvas.height;second.getContext("2d").drawImage(comparison.canvas,0,0)}overlay.style.pointerEvents=(mode==="compare"||mode==="suggest")?"none":"auto";document.querySelectorAll("[data-mode]").forEach(b=>b.classList.toggle("selected",b.dataset.mode===mode));drawOverlay()}
function drawOverlay(){if(!image)return;const w=overlay.width,h=overlay.height;o.clearRect(0,0,w,h);if(mode==="suggest"){paintSuggestions(o,w,h,visualSuggestions(),selectedSuggestion);return}o.lineWidth=Math.max(1,w*.003);if($("#grid").checked){o.strokeStyle="#ffffff99";o.setLineDash([w*.012,w*.008]);for(let k=1;k<=2;k++){o.beginPath();o.moveTo(w*k/3,0);o.lineTo(w*k/3,h);o.moveTo(0,h*k/3);o.lineTo(w,h*k/3);o.stroke()}o.setLineDash([])}if($("#safe").checked){o.fillStyle="#ffb95133";o.fillRect(0,0,w,h*.06);o.fillRect(0,h*.94,w,h*.06);o.fillRect(0,h*.06,w*.04,h*.88);o.fillRect(w*.96,h*.06,w*.04,h*.88)}if($("#showMarks").checked){[...regions,...(draft?[draft]:[])].forEach(r=>{const x=r.x*w,y=r.y*h,rw=r.w*w,rh=r.h*h,col=colors[r.level-1];o.strokeStyle=col;o.fillStyle=col+"18";o.fillRect(x,y,rw,rh);o.strokeRect(x,y,rw,rh);const size=Math.max(12,w*.025);o.font="bold "+size+"px system-ui";let label="L"+r.level+" "+r.name,tw=Math.min(w-x,o.measureText(label).width+12);o.fillStyle=col;o.fillRect(x,Math.max(0,y-size-7),tw,size+7);o.fillStyle="#10202a";o.fillText(label,x+4,Math.max(size,y-5),Math.max(1,tw-7))})}}

/* V1.3 visual review: numbered annotations, candidate positions and PNG handoff. */
function visualSuggestions(){
 if(!image)return [];
 if(typeof aiItems==="function"){const items=aiItems();if(items!==null)return items;}
 const rs=regions.map(r=>({...r,...metric(r),role:semanticRole(r)}));
 const focus=$("#focus").value.trim(),goal=$("#goal").value.trim();
 const mains=rs.filter(r=>r.role==="主操作"||r.role==="快捷操作");
 const exact=mains.find(r=>r.name&&focus===r.name);
 const matches=mains.filter(r=>r.name&&focus.includes(r.name));
 const primary=exact||(matches.length===1?matches[0]:null)||(!focus&&mains.length===1?mains[0]:null);
 const out=[],used=[];
 const overlap=(a,b)=>Math.max(0,Math.min(a.x+a.w,b.x+b.w)-Math.max(a.x,b.x))*Math.max(0,Math.min(a.y+a.h,b.y+b.h)-Math.max(a.y,b.y));
 function add(r,kind,text,target=null){
 if(target){target={...target};if(target.x<.02||target.y<.04||target.x+target.w>.98||target.y+target.h>.94||[...rs.filter(x=>x.id!==r.id),...used].some(x=>overlap(x,target)>.00001))target=null;else used.push(target)}
 out.push({id:out.length+1,regionId:r.id,name:r.name,kind,text,source:{x:r.x,y:r.y,w:r.w,h:r.h},target});
 }
 function above(r,a){return{x:Math.min(.98-r.w,Math.max(.02,a.x+a.w-r.w)),y:a.y-r.h-.015,w:r.w,h:r.h}}
 for(const r of rs){
 if(r.role==="战前准备"&&primary&&r.id!==primary.id)add(r,"移动","靠近「"+primary.name+"」上方，使用次级按钮；若候选位置与其他标注冲突，需重新分配操作区。",above(r,primary));
 else if(r.role==="定位辅助"){const a=rs.find(x=>x.role==="目标选择");add(r,"按需显示","若用于定位当前进度，放在目标浏览区右下角；偏离当前时显示，返回后隐藏。",a?{x:a.x+a.w+.015,y:a.y+a.h-r.h,w:r.w,h:r.h}:null)}
 else if(r.role==="执行条件"&&primary&&r.id!==primary.id){const distance=Math.hypot(Math.max(0,r.x-primary.x-primary.w,primary.x-r.x-r.w),Math.max(0,r.y-primary.y-primary.h,primary.y-r.y-r.h));if(distance>.07)add(r,"成组","将次数、费用或限制靠近执行按钮，执行前可读。",above(r,primary))}
 else if(primary&&r.id!==primary.id&&((r.role==="快捷操作"&&r.score>=primary.score-4)||(r.level>=3&&r.score>=primary.score-4)))add(r,"弱化","降低底板亮度、饱和度或装饰密度，保留文字与实际点击热区。");
 else if(r.role==="决策信息"&&primary&&r.y>primary.y)add(r,"移动","移至主操作之前的阅读区域，先理解条件再执行。",above(r,primary));
 else if(r.level===2&&primary&&r.score<primary.score-25)add(r,"强化","提高文字局部对比与信息可读性，不必增加整块底板亮度。");
 else if(r.role==="未知")add(r,"待确认","补充真实功能名称后再推断布局，不根据矩形猜测用途。");
 }
 if(primary&&primary.y+primary.h/2<.45&&$("#pageType").value!=="战斗 HUD")add(primary,"移动","若为竖屏高频操作，评估下移到易触达区。", {x:primary.x,y:.82-primary.h,w:primary.w,h:primary.h});
 return out;
}
const suggestionColors={"移动":"#35c8ff","成组":"#35c8ff","弱化":"#ffc15a","强化":"#45e0a3","按需显示":"#d6a5ff","待确认":"#c2ccd8"};
function paintSuggestions(c,w,h,items,selected=0){
 const scale=Math.max(1,w/420),font=13*scale;
 c.save();c.lineWidth=2*scale;c.font="bold "+font+"px system-ui";c.textBaseline="middle";
 for(const a of items){if(selected&&a.id!==selected)continue;const r=a.source,col=suggestionColors[a.kind];const x=r.x*w,y=r.y*h,rw=r.w*w,rh=r.h*h;
 c.strokeStyle=col;c.fillStyle=col+"22";c.fillRect(x,y,rw,rh);c.strokeRect(x,y,rw,rh);
 if(a.target){const t=a.target,tx=t.x*w,ty=t.y*h,tw=t.w*w,th=t.h*h;const sx=x+rw/2,sy=y+rh/2,ex=tx+tw/2,ey=ty+th/2; c.setLineDash([6*scale,4*scale]);c.strokeRect(tx,ty,tw,th);c.beginPath();c.moveTo(sx,sy);c.lineTo(ex,ey);c.stroke();c.setLineDash([]);const ang=Math.atan2(ey-sy,ex-sx);c.beginPath();c.moveTo(ex-10*scale*Math.cos(ang-.5),ey-10*scale*Math.sin(ang-.5));c.lineTo(ex,ey);c.lineTo(ex-10*scale*Math.cos(ang+.5),ey-10*scale*Math.sin(ang+.5));c.stroke();}
 const label=a.id+" "+a.kind,ww=c.measureText(label).width+10*scale,lx=Math.max(0,Math.min(w-ww,x)),ly=Math.max(0,y-20*scale);c.fillStyle=col;c.fillRect(lx,ly,ww,19*scale);c.fillStyle="#10202a";c.fillText(label,lx+5*scale,ly+9.5*scale);
 }c.restore();
}
let selectedSuggestion=0;
function refreshSuggestions(){
 const items=visualSuggestions(),panel=$("#visualSuggestions");if(!panel)return;
 if(!items.some(a=>a.id===selectedSuggestion))selectedSuggestion=0;
 panel.innerHTML=items.length?items.map(a=>'<div class="v-diag info"><button type="button" data-suggestion="'+a.id+'" aria-pressed="'+(selectedSuggestion===a.id)+'">'+a.id+' · '+esc(a.kind)+' · '+esc(a.name)+'</button><p>'+esc(a.text)+'</p><small>'+ (a.target?'虚线框为候选位置（仅检查已标注区域）':'无安全候选位置或无需移动；请结合原图判断')+'</small></div>').join(""):'<p class="muted">上传截图并标注真实功能名称、层级及主焦点后生成图示建议。未发现规则问题不代表通过评审。</p>';
 panel.querySelectorAll("[data-suggestion]").forEach(b=>b.onclick=()=>{selectedSuggestion=selectedSuggestion===+b.dataset.suggestion?0:+b.dataset.suggestion;mode="suggest";draw();refreshSuggestions()});
 $("#exportSuggestion").disabled=!image||!items.length;
 if(mode==="suggest")drawOverlay();
}
function exportSuggestion(){
 if(!image)return;const items=visualSuggestions();if(!items.length)return;
 const src=image.canvas,c=document.createElement("canvas");c.width=src.width;c.height=src.height;const g=c.getContext("2d");g.drawImage(src,0,0);paintSuggestions(g,c.width,c.height,items);
 const a=document.createElement("a");a.href=c.toDataURL("image/png");a.download="UX-优化建议标注.png";a.click();
}

function coords(e){const b=overlay.getBoundingClientRect();return{x:Math.max(0,Math.min(1,(e.clientX-b.left)/b.width)),y:Math.max(0,Math.min(1,(e.clientY-b.top)/b.height))}}
let start=null;overlay.onpointerdown=e=>{if(!image||mode==="compare"||mode==="suggest"||e.button!==0)return;e.preventDefault();start=coords(e);overlay.setPointerCapture(e.pointerId);draft={x:start.x,y:start.y,w:0,h:0,level:+$("#regionLevel").value,name:$("#regionName").value.trim()||"元素 "+(serial+1)};$("#showMarks").checked=true};
overlay.onpointermove=e=>{if(!start)return;let p=coords(e);Object.assign(draft,{x:Math.min(p.x,start.x),y:Math.min(p.y,start.y),w:Math.abs(p.x-start.x),h:Math.abs(p.y-start.y)});drawOverlay()};
overlay.onpointerup=e=>{if(!start)return;let p=coords(e);Object.assign(draft,{x:Math.min(p.x,start.x),y:Math.min(p.y,start.y),w:Math.abs(p.x-start.x),h:Math.abs(p.y-start.y)});if(draft.w>.008&&draft.h>.008){draft.id=++serial;regions.push(draft);$("#regionName").value=""}draft=null;start=null;drawOverlay();renderRegions();diagnose()};overlay.onpointercancel=()=>{start=null;draft=null;drawOverlay()};
function metric(r){let {w,h,val}=analysis,x0=Math.min(w-1,Math.floor(r.x*w)),x1=Math.min(w,Math.max(x0+1,Math.ceil((r.x+r.w)*w))),y0=Math.min(h-1,Math.floor(r.y*h)),y1=Math.min(h,Math.max(y0+1,Math.ceil((r.y+r.h)*h)));let sum=0,peak=0,n=0;for(let y=y0;y<y1;y++)for(let x=x0;x<x1;x++){let v=val[y*w+x];sum+=v;peak+=v>.8?1:0;n++}return{score:Math.round(100*sum/n),hot:Math.round(100*peak/n),area:Math.round(1000*r.w*r.h)/10}}
function renderRegions(){const el=$("#regions");el.innerHTML=regions.map(r=>{const m=metric(r);return '<div class="v-region" data-id="'+r.id+'"><input aria-label="元素名称" class="rn" value="'+esc(r.name)+'"><select class="rl" aria-label="预期层级">'+levels.map((l,i)=>'<option value="'+(i+1)+'" '+(r.level===i+1?"selected":"")+'>'+l+'</option>').join("")+'</select><button class="rd" aria-label="删除标注">×</button><small>相对显著指数 '+m.score+' / 100 · 高响应像素 '+m.hot+'% · 区域占比 '+m.area+'%</small></div>'}).join("")||'<p class="muted">尚未框选元素。</p>';el.querySelectorAll(".v-region").forEach(e=>{const r=regions.find(x=>x.id===+e.dataset.id);e.querySelector(".rn").oninput=ev=>{r.name=ev.target.value;drawOverlay();diagnose()};e.querySelector(".rl").onchange=ev=>{r.level=+ev.target.value;drawOverlay();diagnose()};e.querySelector(".rd").onclick=()=>{regions=regions.filter(x=>x!==r);drawOverlay();renderRegions();diagnose()}})}

/* V1.2: local semantic heuristics; never infer unknown labels as facts. */
const semanticRules=[
[/返回当前|回到当前|定位当前/,"定位辅助"],
[/斗法预设|阵容|编队|配装|战前|出战配置/,"战前准备"],
[/扫荡|一键领取|快速完成/,"快捷操作"],
[/挑战次数|剩余次数|体力|消耗|价格|费用|材料/,"执行条件"],
[/本层特性|关卡特性|抗性|属性|战力|成功率/,"决策信息"],
[/通关奖励|掉落|收益|奖励预览/,"预期收益"],
[/排行榜|图鉴|奖赏|帮助|说明/,"独立辅助"],
[/当前.*层|挑战层|楼层|关卡选择|当前关卡/,"目标选择"],
[/挑战|开战|开始战斗|升级|突破|购买|确认|领取/,"主操作"],
[/返回|关闭|取消/,"导航"]
];
function semanticRole(r){return semanticRules.find(([re])=>re.test(r.name))?.[1]||"未知"}
function semanticFindings(rs){
 const out=[],add=(title,text,type="info")=>out.push({title,text,type});
 const by=role=>rs.filter(r=>semanticRole(r)===role);
 const main=by("主操作"), focus=$("#focus").value.trim(),goal=$("#goal").value.trim();
 const primary=main.find(r=>focus&&focus.includes(r.name))||main.find(r=>goal&&goal.includes(r.name))||(main.length===1?main[0]:null);
 const center=r=>({x:r.x+r.w/2,y:r.y+r.h/2});
 const gap=(a,b)=>Math.hypot(Math.max(0,a.x-b.x-b.w,b.x-a.x-a.w),Math.max(0,a.y-b.y-b.h,b.y-a.y-a.h));
 const unknown=by("未知");
 if(unknown.length)add("补充功能名称",unknown.map(r=>r.name).join("、")+"：仅凭层级和矩形无法推断功能，请改为实际名称（如斗法预设、当前挑战层）。");
 if(!goal)add("补充玩家核心目标","不同目标会改变主次关系，例如首次挑战与日常扫荡；以下建议为名称规则推断。");
 if(main.length>1&&!primary)add("确认唯一主操作",main.map(r=>r.name).join("、")+"：请在预期第一视觉焦点中指定主操作，不自动判定其主次。");
 for(const r of by("战前准备")){
 if(primary){const far=gap(r,primary)>.07;add(r.name+" · 战前准备", "与「"+primary.name+"」属于同一执行链路。"+(far?"当前框选间隔较大，建议移至主按钮正上方或同一底部操作区。":"当前空间距离较近，建议保持同组并使用次级按钮样式。")+"保留可发现性，不必与主按钮等亮；实际是否适用于该操作需确认。",far?"warn":"info")}
 else add(r.name+" · 战前准备","建议与对应的执行按钮成组；先标注执行按钮再判断位置。");
 }
 for(const r of by("定位辅助"))add(r.name+" · 定位辅助","若功能为回到当前进度，建议固定于楼层/列表浏览区右下角，仅偏离当前目标时显示，定位完成后隐藏。不要与战前准备强行对称；显隐逻辑待实机确认。");
 for(const r of by("快捷操作"))if(primary)add(r.name+" · 主次操作","与「"+primary.name+"」可同组，但若页面目标为后者，应降低快捷操作的填充亮度或面积，保留足够热区；日常扫荡为核心目标时可反转主次。"+(r.score>=primary.score?"当前快捷操作显著指数不低于主操作，建议复核竞争。":""),r.score>=primary.score?"warn":"info");
 for(const r of by("执行条件"))if(primary&&gap(r,primary)>.07)add(r.name+" · 执行条件","建议靠近「"+primary.name+"」，在执行前读清次数、费用或限制，不要为了强化按钮而弱化代价。","warn");
 for(const r of by("决策信息"))if(primary)add(r.name+" · 决策信息","建议位于目标选择之后、执行区之前，按影响决策的程度组织文字；"+(center(r).y>center(primary).y?"当前位于主操作下方，建议复核阅读顺序。":"当前纵向顺序合理。"));
 for(const r of by("预期收益"))add(r.name+" · 收益信息","与对应目标及条件成组，统一图标和数量对齐；若非当前核心目标，压缩装饰底板而非牺牲数量可读性。");
 for(const r of by("独立辅助"))if(primary&&r.score>=primary.score-4)add(r.name+" · 辅助入口竞争","显著指数接近主操作；可降低底板亮度、装饰密度，保留标签与点击范围。","warn");
 if(primary&&center(primary).y<.45)add(primary.name+" · 触达位置","主操作位于画面上半部；若为竖屏高频操作，建议评估下移至舒适触达区，实际热区和握持需真机验证。");
 return out;
}

function findings(){if(!image)return[];let out=[];if(analysis.p95<.06)out.push({type:"warn",title:"整体像素变化较弱",text:"检查灰度下的局部文字与按钮对比；可能是低对比图，也可能是刻意的极简风格。"});if(!regions.length){out.push({type:"info",title:"先标注预期主焦点",text:"当前图已生成显著性模式；请框选核心、决策、辅助与装饰，才能对照设计意图。"});return out}let rs=regions.map(r=>({...r,...metric(r)})),core=rs.filter(r=>r.level===1),other=rs.filter(r=>r.level>1);if(!core.length)out.push({type:"warn",title:"没有标注 L1 核心",text:"明确玩家当前目标，并标出主操作或必须先读的关键信息。"});else if(!other.length)out.push({type:"info",title:"补充非核心区域",text:"需要至少一个非核心区域才能比较视觉竞争。"});else{let main=core.reduce((a,b)=>a.score>b.score?a:b),comp=other.filter(r=>r.level>=3&&r.score>=main.score-4);if(comp.length)out.push({type:"warn",title:"辅助/装饰可能与核心竞争",text:comp.map(r=>r.name+" "+r.score).join("、")+"；核心 "+main.name+" "+main.score+"。试着降低次要元素的局部对比、饱和度、纹理密度，或强化主操作的独立性。"});else out.push({type:"ok",title:"未发现明显 L3/L4 指数竞争",text:"仅限已标注区域；请在灰度、模糊模式及真实玩家首击测试中复核。"});let critical=other.filter(r=>r.level===2&&r.score<main.score-25);if(critical.length)out.push({type:"warn",title:"关键决策信息可能偏弱",text:critical.map(r=>r.name).join("、")+"；检查费用、属性和条件是否能在执行前读清。"});}
let edges=rs.filter(r=>r.level<=2&&(r.x<.04||r.y<.06||r.x+r.w>.96||r.y+r.h>.94));if(edges.length)out.push({type:"warn",title:"核心/决策元素接近边缘",text:edges.map(r=>r.name).join("、")+"；检查真实设备安全区。当前安全区为示意。"});if(core.length>3)out.push({type:"info",title:"标注了多个 L1 核心",text:"如非战斗HUD等确有多核心的页面，尝试收敛第一视觉焦点，区分主目标与决策信息。"});return out.concat(semanticFindings(rs).map(x=>({...x,title:"功能推断｜"+x.title})))}
function diagnose(){let f=findings();$("#diagnostics").innerHTML=f.map(x=>'<div class="v-diag '+x.type+'"><b>'+esc(x.title)+'</b>'+esc(x.text)+'</div>').join("")+'<p class="muted">指数基于边缘、明度偏差和颜色差，按本图第95百分位归一化。不是注意力概率、可读性认证或跨图绝对分数。区域大小、背景和纹理均会影响指数。</p>';refreshSuggestions()}
const drop=$("#drop"),input=$("#imageFile");let nextCompare=false;function choose(c=false){nextCompare=c;input.value="";input.click()}drop.onclick=()=>choose();drop.onkeydown=e=>{if(e.key==="Enter"||e.key===" "){e.preventDefault();choose()}};drop.ondragover=e=>{e.preventDefault();drop.classList.add("drag")};drop.ondragleave=()=>drop.classList.remove("drag");drop.ondrop=e=>{e.preventDefault();drop.classList.remove("drag");loadFile(e.dataTransfer.files[0])};input.onchange=()=>loadFile(input.files[0],nextCompare);$("#replace").onclick=()=>choose();$("#undo").onclick=()=>{regions.pop();drawOverlay();renderRegions();diagnose()};for(let id of ["showMarks","grid","safe"])$("#"+id).onchange=drawOverlay;document.querySelectorAll("[data-mode]").forEach(b=>b.onclick=()=>{let m=b.dataset.mode;if(m==="compare"&&!comparison){choose(true);return}if(m==="compare"&&comparison&&mode==="compare"){choose(true);return}mode=m;draw()});$("#pageType").onchange=()=>$("#preset").textContent=presets[$("#pageType").value];$("#pageType").onchange();
function state(){return{version:"1.4",name:$("#pageName").value,type:$("#pageType").value,goal:$("#goal").value,focus:$("#focus").value,image:image?{name:image.name,width:image.w,height:image.h}:null,comparison:comparison?{name:comparison.name,width:comparison.w,height:comparison.h}:null,regions:regions.map(r=>({...r,...metric(r)})),findings:findings(),visualSuggestions:visualSuggestions(),aiSummary:typeof aiReview!=="undefined"&&aiReview?.image===image?aiReview.summary:null,checks:rules.map(([id,title,q,s])=>({id,title,expected:window.UX_DATA.cases.find(c=>c.id===id)?.expected,question:q,suggestion:s,...(answers[id]||{status:"未检查",note:""})})),notes:$("#notes").value}}
function download(content,name,type){const u=URL.createObjectURL(new Blob([content],{type})),a=document.createElement("a");a.href=u;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(u),1500)}
$("#session").onclick=()=>download(JSON.stringify(state(),null,2),"visual-review.json","application/json");
$("#report").onclick=()=>{const d=state();let md="# 单界面视觉 UX 审查\n\n页面："+(d.name||"未填写")+"（"+d.type+"）\n\n截图："+(d.image?d.image.name+" / "+d.image.width+"×"+d.image.height:"未上传")+"\n\n玩家目标："+(d.goal||"未填写")+"\n\n预期焦点："+(d.focus||"未填写")+"\n\n## 区域层级\n\n"+(d.regions.map(r=>"- L"+r.level+" "+r.name+"：相对显著指数 "+r.score+"，高响应像素 "+r.hot+"%，区域占比 "+r.area+"%；坐标 "+[r.x,r.y,r.w,r.h].map(n=>n.toFixed(3)).join(", ")).join("\n")||"未标注")+"\n\n## 自动诊断（像素代理与名称规则推断）\n\n"+(d.findings.map(f=>"- "+f.title+"："+f.text).join("\n")||"无截图")+"\n\n## AI 总体结论\n\n"+(d.aiSummary||"未使用AI")+"\n\n## 图示修改建议\n\n"+(d.visualSuggestions.map(a=>"- "+a.id+" · "+a.kind+" · "+a.name+"："+a.text+(a.target?"；候选坐标 "+[a.target.x,a.target.y,a.target.w,a.target.h].map(n=>n.toFixed(3)).join(", "):"")).join("\n")||"无")+"\n\n## 规范自查\n\n"+d.checks.map(c=>"- "+c.id+" "+c.title+"｜"+(c.status||"未检查")+(c.status==="不适用"&&!c.note?.trim()?"（缺少原因）":"")+"\n  - 观察："+(c.note||"未记录")+(c.status==="需优化"?"\n  - 修改方向："+c.suggestion:"")).join("\n")+"\n\n## 修改与复测\n\n"+(d.notes||"未填写")+"\n\n自动显著性不是眼动；功能建议基于人工名称与位置的规则推断，不是 AI 图像识别。截图无法验证实际点击、跳转、异步状态、真实热区等。截图未包含在导出文件中。\n";download(md,"visual-review.md","text/markdown;charset=utf-8")};
showChecks();updateSummary();
for(const id of ["goal","focus","pageName"]) $("#"+id).addEventListener("input",diagnose);
$("#exportSuggestion")?.addEventListener("click",exportSuggestion);
