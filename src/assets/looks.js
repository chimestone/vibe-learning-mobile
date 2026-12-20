'use strict'
// Artwork is local and decorative. No text or model output is interpolated into SVG.
const designs=[
 ['ridge','松风山水'],['orbit','轨道蓝图'],['pop','铅笔漫画'],['dusk','星夜灯塔'],['print','潮汐版画'],['classic','经典薄荷']
]
function hills(){
 const pine=(x,y,k)=>`<path transform="translate(${x} ${y}) scale(${k})" fill="#143e3b" d="M0 0l-6 16 4-1-9 16 6-2-11 20 14-4v12h4V45l14 4-10-19 5 1-8-16 4 1Z"/>`
 return `<rect width="360" height="142" fill="#f5ecd5"/>
 <circle cx="284" cy="44" r="28" fill="#df694b"/>
 <path d="M0 88L56 63 97 80 161 55 196 66 248 35 308 74 360 28V128H0" fill="#b4c8b5"/>
 <path d="M90 92L173 60 200 70 249 52 274 61 321 34 360 57V128H80" fill="#779e90"/>
 <path d="M0 79L19 64 55 78 75 75 100 85 153 95H0" fill="#58867a"/>
 <path d="M0 95Q119 79 246 93L360 83V142H0" fill="#d9e1ca"/>
 <path d="M0 84Q60 89 139 122L183 142H0M360 52L330 62 317 75 283 81 263 90 199 103 360 106" fill="#34665e"/>
 <path d="M109 99h85m-42 8h68m-41 6h75m-117 7h29m46 9h49" fill="none" stroke="#fff7e1" stroke-width="2"/>
 <path d="M180 118q24 4 42-3l-8 6h-26Z" fill="#913f30"/><path d="M201 117V94l-14 20Z" fill="#cd5534"/>
 <path d="M0 101L173 142H0M360 99L328 118 231 142H360" fill="#143e3b"/>
 ${[[9,49,1.3],[33,72,.82],[49,63,1.1],[74,93,.7],[90,105,.5],[352,36,1.42],[337,50,1.22],[308,93,.72],[325,73,1],[289,99,.62]].map(p=>pine(...p)).join('')}
 <path d="M220 31q6-1 9 4 2-5 8-7m-27 13q5 0 7 3 2-4 6-5m-5-20q4 0 6 2 2-3 6-4" stroke="#244b42" fill="none" stroke-width="1.6"/>`
}
function blueprint(){
 return `<rect width="360" height="142" fill="#113f9a"/>
 <g fill="none" stroke="#a4eaff" stroke-width=".6" opacity=".28">${Array.from({length:23},(_,i)=>'<path d="M'+16*i+' 0v142 M0 '+16*i+'h360"/>').join('')}</g>
 <g stroke="#b3f3ff" fill="none"><path d="M14 109h332M279 6v130M11 128L352 26" stroke-dasharray="4 4"/>
 <circle cx="279" cy="71" r="56" stroke-dasharray="2 5"/>
 <ellipse cx="279" cy="71" rx="80" ry="21" transform="rotate(-26 279 71)"/></g>
 <g transform="rotate(22 279 71)" fill="none" stroke="#e0ffff" stroke-width="1.3">
 <circle cx="279" cy="71" r="38" fill="#205bbb"/><ellipse cx="279" cy="71" rx="17" ry="38"/><ellipse cx="279" cy="71" rx="30" ry="38"/>
 <path d="M241 71h76m-70-20q32 14 64 0m-64 40q32-14 64 0m-62-44q30 18 60 0m-60 48q30-18 60 0"/></g>
 <path d="M207 106Q247 113 325 62" stroke="#ffce53" fill="none" stroke-width="2.5"/>
 <circle cx="323" cy="62" r="5" fill="#ffce53"/><circle cx="233" cy="99" r="4" fill="#ffce53"/>
 <path d="M20 119l30-10 26 10 31-30 22 12 38-21" stroke="#9affeb" stroke-width="2" fill="none"/>
 ${[[20,119],[50,109],[76,119],[107,89],[129,101],[167,80]].map(([x,y])=>'<circle cx="'+x+'" cy="'+y+'" r="3.5" fill="#ffe292"/>').join('')}`
}
function pencil(){
 return `<rect width="360" height="142" fill="#ffdb5c"/>
 <g fill="#ff915c">${Array.from({length:9},(_,i)=>Array.from({length:14},(_,j)=>'<circle cx="'+(238+j*10+i%2*5)+'" cy="'+(7+i*11)+'" r="2"/>').join('')).join('')}</g>
 <g stroke="#292130" stroke-width="3" stroke-linejoin="round" stroke-linecap="round">
 <path d="M-8 134Q26 97 68 120T122 110Q169 69 187 98T221 93" fill="none"/>
 <path d="M-7 123q32-41 57-5 12-25 45 2 29-12 42 23H-5M287 149q2-26 29-24-2-29 25-25-4-27 24-24v74" fill="#fffaf1"/>
 <g transform="translate(270 65) rotate(34)">
 <rect x="-20" y="-65" width="40" height="103" rx="10" fill="#fd725b"/>
 <path d="M-20-39H20V35L0 67-20 35Z" fill="#fffaf1"/>
 <path d="M-20-36H20V35L9 30 0 36-10 30-20 35Z" fill="#ff9758"/>
 <path d="M-20-36h40v9h-40Z" fill="#7ddad0"/>
 <path d="M-7 55H7L0 67Z" fill="#292130"/>
 <path d="M-8-10v6m16-6v6M-7 6Q0 16 8 6m-28-8q-27 16-34-3m74 8q15 0 18-14" fill="none"/></g>
 <path d="M199 49l5 12 12 4-12 4-5 13-5-13-12-4 12-4Z M325 18l3 9 10 3-10 4-3 9-4-9-9-4 9-3Z" fill="#fff"/>
 <path d="M232 20l-11-8m9 24-15-3m92 64 15-9" fill="none"/></g>`
}
function night(){
 return `<defs><linearGradient id="twilight" x2="0" y2="1"><stop stop-color="#251b51"/><stop offset=".6" stop-color="#664090"/><stop offset="1" stop-color="#ff987c"/></linearGradient></defs>
 <rect width="360" height="142" fill="url(#twilight)"/>
 <g fill="#ffedbd">${Array.from({length:45},(_,i)=>'<circle cx="'+(188+i*71%172)+'" cy="'+(i*43%98)+'" r="'+(.5+i%4*.22)+'"/>').join('')}
 <path d="M248 12a19 19 0 1 0 22 26 21 21 0 0 1-22-26M208 54l2 7 7 2-7 2-2 7-2-7-7-2 7-2Z"/></g>
 <path d="M0 84L31 73 52 83 78 75 126 95 173 82 214 95 360 82V142H0" fill="#593e83"/>
 <path d="M0 96H360V142H0" fill="#322d68"/>
 <path d="M30 114h100m10-8h51m-92 20h92m10-10h27m-43 17h40" stroke="#8467b0" stroke-width="2"/>
 <path d="M288 57L113 65 193 88Z" fill="#ffdb96" opacity=".4"/>
 <path d="M277 111L283 60H295L302 111" fill="#ffdbad"/><path d="M282 72l15 6 1 10-17-6Zm-3 18 20 7 1 10-22-8Z" fill="#e96170"/>
 <path d="M276 64h26m-13-16v-9" stroke="#211942" stroke-width="3"/>
 <path d="M278 51l11-9 12 9Z" fill="#271c4e"/><rect x="282" y="52" width="14" height="10" fill="#fff5b2"/>
 <path d="M181 142L236 120 257 102 307 105 336 88 360 85V142ZM0 90L66 115 101 142H0" fill="#171630"/>`
}
function printWaves(){
 const lines=Array.from({length:19},(_,i)=>{
  const y=80+i*3.7
  return '<path d="M-4 '+y+'C86 '+(y-22)+' 120 '+(y+54)+' 197 '+(y-8)+' S263 '+(y-55-i*1.5)+' 366 '+(y-30)+'"/>'
 }).join('')
 return `<rect width="360" height="142" fill="#f8f7f2"/>
 <circle cx="305" cy="47" r="30" fill="#d23f30"/>
 <path d="M0 81C90 50 124 142 197 72S269 3 360 50V142H0" fill="#222321"/>
 <g fill="none" stroke="#f8f7f2" stroke-width="1.25">${lines}</g>
 <path d="M165 142Q240 61 303 91T380 96V142Z" fill="#f8f7f2"/>
 <g stroke="#222321" stroke-width="1.8" fill="none">${Array.from({length:13},(_,i)=>'<path transform="translate('+i*3+' '+i*4+')" d="M164 145Q240 62 303 93T380 98"/>').join('')}</g>
 <path d="M211 28l8-3 5 5 6-8 9-2m-35-6 6-1 4 3 6-6" stroke="#222321" fill="none" stroke-width="2"/>`
}
function artwork(style){
 return '<svg class="panorama" aria-hidden="true" viewBox="0 0 360 142">'+({ridge:hills,orbit:blueprint,pop:pencil,dusk:night,print:printWaves})[style]()+'</svg>'
}
let design='ridge'
function applyDesign(id){
 design=designs.some(([key])=>key===id)?id:'ridge'
 const root=document.documentElement
 if(design==='classic')delete root.dataset.look
 else root.dataset.look=design
}
function appearance(){
 const tiles=designs.map(([key,label])=>{
  const image=key==='classic'?'<svg aria-hidden="true" viewBox="0 0 360 142"><rect width="360" height="142" fill="#e2efe8"/><circle cx="189" cy="62" r="35" fill="#ffc27a"/><g stroke="#116453" fill="none" stroke-width="2"><ellipse cx="180" cy="71" rx="90" ry="28" transform="rotate(-32 180 71)"/><ellipse cx="180" cy="71" rx="90" ry="28" transform="rotate(32 180 71)"/></g></svg>':artwork(key)
  const choose=()=>{
   if(design===key)return
   Phone.setLook(key)
   applyDesign(key)
   render()
   main.querySelector('[aria-pressed=true]').focus({preventScroll:true})
  }
  return button(image+'<span>'+label+'</span>',choose,'',false,key===design)
 }).join('')
 return header()+'<h1>外观</h1><div class="look-grid">'+tiles+'</div>'+
 '<section class="look-sample"><h2>图解预览</h2><div class="step"><div class="eyebrow">第 2 步 · 冰块上升</div>'+ice(2)+'<p>'+esc(tutorial().blocks[1].steps[1].say)+'</p></div></section>'
}
