
const $=id=>document.getElementById(id), types=['mole','starMole','bomb','hardhat','cracked','thief'],points=[10,50,-500,100]
const picture=t=>'<svg class="actor" viewBox="0 0 110 108"><use href="#'+types[t]+'"/></svg>'
$('legend').innerHTML=points.map((p,i)=>'<span>'+picture(i).replace('class="actor"','')+(p>0?'+':'')+p+'</span>').join('')
$('letters').innerHTML=[...'もぐらたたき'].map((c,i)=>'<text transform="translate('+(37+63*i)+' '+[64,59,57,57,59,64][i]+') rotate('+[-9,4,-5,6,-3,9][i]+')" font-size="60" text-anchor="middle" stroke="#572c1b" stroke-width="10" stroke-linejoin="round" paint-order="stroke" fill="'+(i<3?'#fffbe1':'#ffdb34')+'">'+c+'</text>').join('')
let schedule=[],audio,sound=true,playing=false,end,next,round=0,score,hits,combo,prev,seed,record
let ranks=[],key='moguraDX-combo-v6'
try{ranks=JSON.parse(localStorage.getItem(key)||'[]')}catch{}

function beep(freq,d=.09,delay=0,level=.22){
 if(!audio||!sound)return
 const o=audio.createOscillator(),g=audio.createGain(),t=audio.currentTime+delay
 o.frequency.value=freq; o.type='triangle';g.gain.setValueAtTime(level,t);g.gain.exponentialRampToValueAtTime(.001,t+d)
 o.connect(g).connect(audio.destination);o.start(t);o.stop(t+d)
}
$('sound').onclick=()=>{sound=!sound;$('sound').classList.toggle('off',!sound);$('sound').setAttribute('aria-pressed',sound);beep(700)}
const holes=Array.from({length:12},(_,i)=>{
 let el=document.createElement('button')
 el.className='hole';el.innerHTML='<svg class="soil" viewBox="0 0 120 54" preserveAspectRatio="none"><ellipse cx="60" cy="32" rx="57" ry="21" fill="#347b31" opacity=".44"/><ellipse cx="60" cy="27" rx="57" ry="22" fill="url(#soil)" stroke="#935127" stroke-width="1.5"/><ellipse cx="60" cy="24" rx="53" ry="18" fill="#3c191b"/><path d="M9 19Q19 4 59 5T110 17" fill="none" stroke="#ffe09e" stroke-width="2" stroke-linecap="round"/><path d="M30 42Q54 51 88 43" fill="none" stroke="#ffc275" stroke-width="2" stroke-linecap="round"/><g fill="url(#soil)" stroke="#914922" stroke-width=".8"><ellipse cx="13" cy="37" rx="6" ry="4"/><ellipse cx="20" cy="42" rx="3.6" ry="2.6"/><ellipse cx="96" cy="42" rx="5" ry="3.3"/></g><use href="#sprig" transform="translate(109 39) scale(.65 .75)"/></svg><div class="pit"></div><div class="mask"></div>';el.setAttribute('aria-label','穴'+(i+1));$('board').append(el)
 const h={el,until:0,ready:0}
 el.onpointerdown=e=>{if(e.button===0)hit(h,e)}
 el.onclick=e=>{if(e.detail===0)hit(h)}
 return h
})
const stages=[
 ['風車の草原','',320,[0,4,7,4,2,7,9,7,4,2,0,4,7,12,9,7]],
 ['桜の里','80dcff ffc7d9 ffe6c1 e79999',345,[2,5,7,9,14,12,9,7,5,9,7,5,2,0,2,7]],
 ['南国ビーチ','17b5fc 99fbff fff1a6 edb55f',251,[0,7,9,7,12,9,4,7,2,5,9,12,14,12,9,5]],
 ['もみじの山','ff9144 ffe58b ffa938 a74926',330,[-3,0,4,7,9,7,4,0,2,5,7,12,7,5,4,2]],
 ['雪の村','71a3f1 eaf8ff f8ffff 99caef',282,[12,12,16,14,12,7,9,11,12,16,19,16,14,11,7,11]],
 ['星空の縁日','151445 88437c 56457e 221e49',225,[2,2,9,7,2,5,7,9,14,12,9,7,5,7,2,9]],
 ['火山島','3d163f ff5746 923b3f 34162e',212,[-10,-3,-10,2,-10,-3,5,2,-8,-5,-8,4,-8,-5,2,0]]
]
let scene=-1
try{const saved=localStorage.getItem('mogura-stage');if(saved!==null)scene=Number(saved)}catch{}
const stageHats=[
  '<path d="M54 25Q56 12 43 11" fill="none" stroke="#366019" stroke-width="4"/><path fill="#94e447" stroke="#286027" d="M53 16Q31 24 24 4Q46-1 53 16Z"/><path fill="#4ec653" stroke="#286027" d="M54 18Q56 0 82 4Q76 24 54 18Z"/><path d="M53 15L34 9M55 17L71 9" stroke="#dfff89" stroke-width="2"/>',
  '<g transform="translate(77 22)"><path fill="#69bf43" d="M-7-4Q-2-23 19-19L7-5M9 3L26-4Q23 15 4 10"/>'+[0,72,144,216,288].map(v=>'<path transform="rotate('+v+')" fill="#ff98c1" stroke="#992c56" stroke-width="1.8" d="M0 1Q-16-11-4-19L0-15 4-19Q16-11 0 1Z"/>').join('')+'<circle r="5.6" fill="#ffdc40" stroke="#ad511c" stroke-width="2"/><circle cx="-1.5" cy="-2" r="1" fill="white" stroke="none"/></g>',
  '<path fill="url(#sunny)" d="M24 28L33 9Q35 4 53 4Q76 4 78 10L86 28Z"/><path d="M27 19Q54 13 83 20L86 28H24Z" fill="#ef4833" stroke-width="2"/><path fill="#ffdb6a" d="M10 34Q12 21 55 22T100 34Q58 29 10 34Z"/><path d="M40 10h6m6 2h7m6-3h5" stroke="#d98724" stroke-width="2"/>',
  '<g transform="rotate(-10 55 22)"><path fill="url(#soil)" d="M27 29Q26 5 52 6Q55 1 61 3L60 7Q82 9 83 29Z"/><path fill="#854127" d="M21 33Q16 24 30 21Q56 14 80 21Q94 24 88 33Q55 28 21 33Z"/><path stroke="#d69051" stroke-width="2" fill="none" d="M28 25l4 3 5-5 5 4 5-5 5 4 5-4 5 4 5-4 5 5 5-4 5 4"/><path fill="#ff6724" d="M62 15Q65-1 86 4Q81 21 62 15Z"/></g>',
  '<path fill="#168cc7" d="M19 31Q25 5 55 6Q86 5 91 31Z"/><path fill="none" stroke="#74edff" stroke-width="4" d="M34 23Q40 13 48 11M57 11L59 21M67 12L76 21"/><circle fill="#fff8e6" cx="56" cy="8" r="7"/><path fill="#fff6dd" d="M14 36Q10 22 20 21Q56 15 91 21Q101 22 96 36Q56 30 14 36Z"/><path d="M29 22v10M46 21v10M63 21v10M80 22v10" stroke="#f0c891" stroke-width="2.5"/>',
  '<path fill="#f34240" d="M82 24Q90 6 103 6L99 18 85 29 105 24 102 36 82 31Z"/><path d="M15 36Q15 23 25 22Q56 17 85 22Q94 23 95 36Q56 30 15 36Z" fill="#fff9eb"/><circle cx="55" cy="26.5" r="5.8" fill="#ed3528" stroke="none"/><path d="M20 29l19-2m32 0 18 2" stroke="#e53e34" stroke-width="3"/>',
  '<g transform="rotate(-15 54 17)"><path fill="url(#cream)" d="M30 13C15 3 12 20 20 21C14 32 32 36 34 24L76 24C78 37 96 30 89 21C98 10 79 3 76 13Z"/><path d="M34 16H74" stroke="#fffbe1" stroke-width="3"/></g>'
]
const collars=[
 '<path fill="#208f50" d="M36 90L54 97 74 90 72 104 54 100 37 104Z"/><circle cx="55" cy="97" r="5" fill="#ffe450"/>',
 '<path fill="#ff7192" d="M30 89Q55 104 80 89L77 100Q55 109 33 100Z"/>',
 '<path d="M34 93Q55 107 76 93" stroke="#f8ef6c" stroke-width="7" stroke-dasharray="2 6" stroke-linecap="round" fill="none"/>',
 '<path fill="#b62d21" d="M28 89Q53 103 81 89L76 101 54 106 34 101Z"/>',
 '<path fill="#e5343f" d="M19 84Q55 102 91 84L88 96 73 99 79 106H59L57 101Q35 100 20 96Z"/><path stroke="#ffe8a8" stroke-width="4" d="M38 93l-1 6m16-4v5m16-7 2 5"/>',
 '<path fill="#15468d" d="M14 74L28 82 54 105H17ZM96 74L82 82 56 105H93Z"/><path d="M25 82L50 103M85 82L60 103" stroke="#fff8da" stroke-width="5"/>',
 '<path fill="#ff9e30" d="M23 82L65 105H46L24 95Z"/><path d="M35 91l1 7m9-2 1 6" stroke-width="4"/>'
]
const shades='<g class="shades" stroke="#391d34" stroke-width="3"><path fill="#125481" d="M19 40Q34 37 49 42L47 51Q44 60 31 58Q22 58 19 40ZM61 42Q76 37 91 40Q88 59 77 58Q65 59 63 51Z"/><path d="M48 44Q55 41 62 44"/><path stroke="#98faff" d="M26 49l6-6M32 53l10-10M71 48l5-5M77 52l8-9"/></g>'
function dressed(type){
 if(type!==0&&type!==1)return picture(type)
 const costume='<g stroke="#54291e" stroke-width="2.7" stroke-linejoin="round" stroke-linecap="round">'+stageHats[scene]+collars[scene]+(scene===2?shades:'')+'</g>'
 const paws='<g fill="url(#paw)" stroke="#48271f" stroke-width="3.5"><ellipse cx="19" cy="93" rx="14" ry="10"/><ellipse cx="91" cy="93" rx="14" ry="10"/><path d="M15 94v7m7-7v7m66-7v7m7-7v7" stroke-width="2"/></g>'
 const sparks=type===1?'<path fill="#fffef1" stroke="#f48400" stroke-width="2" d="M12 6L16 19 26 23 16 27 12 40 8 27 0 23 8 19ZM95 1L98 10 108 13 98 16 95 25 92 16 82 13 92 10Z"/>':''
 return picture(type).replace('</svg>',costume+paws+sparks+'</svg>')
}
function weather(id){
 const layer=$('weather')
 let art=''
 for(let i=0;i<({0:3,1:15,2:3,3:12,4:28,5:0,6:17})[id];i++){
   const x=(i*137+20)%400,delay=-(i*1.87+.15)
   let shape='',cls='falling',duration=7+i%5
   if(id===0){
    cls='flutter';duration=8+i*2
    shape='<g transform="translate(0 '+(129+i*24)+')"><g class="wings" fill="'+['#fff46e','#fff5e3','#fcaee3'][i]+'" stroke="#9e5430" stroke-width="1.2"><path d="M0 0Q-12-22-14-8Q-14-1-6 1Q-13 9-6 9L0 3Q7 13 9 6L6 1Q17-4 12-12Q6-16 0 0Z"/><path d="M0-5V5" stroke-width="2.5"/></g></g>'
   }else if(id===2){
    cls='gull';duration=9+i*1.3
    shape='<g transform="translate(0 '+(122+i*16)+')"><path class="wings" d="M-14-3Q-7-7 0 1Q7-7 14-3" fill="none" stroke="#fff" stroke-linecap="round" stroke-width="3"/></g>'
   }else if(id===6){
    cls='sparks';duration=1.9+i%5*.32
    shape='<g transform="translate('+(i%2?52:324)+' 110)"><ellipse rx="2.5" ry="4.5" fill="#ffe17a" stroke="#ff642e"/></g>'
   }else {
    shape='<g transform="translate('+x+' 0)"><g class="spin">'+(id===1?'<path d="M0 7Q-12-1-5-7L0-4 3-8Q11-2 0 7Z" fill="#fffcff" stroke="#f87999"/>':id===3?'<path d="M0 8L-9 1 -5-1 -7-7 -1-4 0-10 4-4 9-7 6 0 9 1Z" fill="'+(i%2?'#fc5120':'#ffdb63')+'" stroke="#ae4d10"/>':'<circle r="'+(1.4+i%4*.65)+'" fill="white" stroke="#bbe4ff"/>')+'</g></g>'
   }
   art+='<g class="'+cls+'" style="--speed:'+duration+'s;--delay:'+delay+'s;--drift:'+((i*29)%93-48)+'px">'+shape+'</g>'
 }
 layer.innerHTML=art
}

function drawStage(id){
 weather(id)
 const sky=$('season')
 main.dataset.scene=id
 if(!id){sky.innerHTML='';return}
 const [a,b,c,d]=stages[id][1].split(' ')
 const gradient=(name,x,y)=>'<linearGradient id="'+name+'" x2="0" y2="1"><stop stop-color="#'+x+'"/><stop offset="1" stop-color="#'+y+'"/></linearGradient>'
 let ink='<defs>'+gradient('sky2',a,b)+gradient('ground2',c,d)+'</defs><rect width="400" height="200" fill="url(#sky2)"/><rect y="182" width="400" height="620" fill="url(#ground2)"/>'
 const circ=(x,y,r,color)=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="#'+color+'"/>'
 const path=(color,v)=>'<path fill="#'+color+'" d="'+v+'"/>'
 const place=(x,y,scale,art)=>'<g transform="translate('+x+' '+y+') scale('+scale+')">'+art+'</g>'
 let seed=137+id
 const rnd=()=>((seed=seed*16807%2147483647)/2147483647)
 if(id>=4)for(let i=0;i<70;i++)ink+=circ(Math.floor(rnd()*400),Math.floor(rnd()*162),rnd()*1.6,'fffac5')
 ink+=circ(359,115,22,id===6?'ffba5b':'fff4bb')
 if(id!==2)ink+=path(['','','','b75935','93bfe9','494477','5d2035'][id]||'978abb','M0 145L49 110 92 157 161 93 220 150 292 98 350 152 400 123V186H0Z')
 if(id===1||id===3){
  const spring=id===1
  ink+=path(spring?'796699':'963432','M0 164Q44 128 128 152T301 147Q355 125 400 149V192H0Z')
  for(let i=0;i<14;i++){
   const x=i*32-7,y=147+15*Math.sin(i*2)
   let tree=path('713442','M-4 43L-3 14 -13 7 -2 11 3 2 4 18 13 9 4 25 5 43Z')
   for(let k=0;k<12;k++)tree+=circ(Math.floor(rnd()*35)-18,Math.floor(rnd()*21)-17,10+rnd()*7,(spring?['c44982','f382ac','ffaac9','ffd5df']:['a63128','e64a19','ff8018','ffd245'])[Math.floor(k/3)])
   ink+=place(x,y,1,tree)
  }
  ink+=path('6e3437','M0 0H25L14 57 0 88ZM400 0H369L400 91Z')
  for(let i=0;i<35;i++)ink+=circ(i%2?rnd()*65:400-rnd()*67,rnd()*32,12,(spring?['ff81b5','ffadc9','ffdeea']:['e54814','ff9122','ffd240'])[i%3])
 }else if(id===2){
  ink+='<rect y="115" width="400" height="73" fill="#1ec5df"/>'
  for(let i=0;i<4;i++)ink+='<g class="surf" style="animation-delay:-'+i*.7+'s">'+path(['14aade','22cfdb','74f4e7','fffced'][i],'M0 '+(133+i*13)+'q40 -7 80 0t80 0t80 0t80 0t80 0t80 0v10q-40 7-80 0t-80 0t-80 0t-80 0t-80 0t-80 0Z')+'</g>'
  const palm=path('99542a','M-32 80Q-26 32 0 0L7 1Q-15 32-18 80Z')+path('ca8540','M-29 80Q-26 38 0 3Q-19 38-24 80Z')+
  [-75,-33,14,67,110,149].map((v,i)=>'<path transform="rotate('+v+')" d="M0 0Q25-25 56 5Q40-1 33 3L27-4 28 4Q12 0 0 5" fill="'+(i%2?'#198c58':'#59bf39')+'"/>').join('')+circ(0,4,6,'94441d')+circ(9,5,5,'b06a2b')
  ink+=place(34,110,1,palm)+place(361,113,'-1 1',palm)
 }else if(id===4){
  ink+=path('fffafa','M0 179Q50 122 149 156T325 147Q370 134 400 155V192H0Z')
  for(let x=0;x<=400;x+=30){
   const tree=path('185d77','M0-65L-17-34H-10L-22-14H-14L-25 0H25L14-14H22L10-34H17Z')+path('eeffff','M0-68L-17-34 -4-40 3-35 17-34ZM-13-29L-22-14 0-22 22-14 13-29 1-32Z')
   ink+=place(x,184,.48+rnd()*.76,tree)
  }
  ink+=place(55,161,1,'<rect x="-20" width="40" height="27" fill="#ac5540"/>'+path('fff','M-28 0L0-29 28 0Z')+'<rect x="-11" y="6" width="12" height="11" fill="#ffdc53"/>')
 }else if(id===5){
  for(let k=0;k<3;k++){
    let rays=''
    for(let i=0;i<16;i++)rays+='<path transform="rotate('+i*22.5+')" d="M0-10V-29M0-33V-37" stroke="'+['#ff9e62','#ffe883','#7feeff'][k]+'" stroke-width="1.8"/>'
    ink+=place([24,205,373][k],[105,154,118][k],1,'<g class="fireworks" style="animation-delay:-'+k*1.35+'s">'+rays+'</g>')
  }
  for(let x=0;x<400;x+=31)ink+=place(x,176+Math.round(6*Math.sin(x)),1,'<rect width="31" height="19" fill="#342457"/><rect x="5" y="3" width="14" height="8" fill="#ffa639"/>')
  ink+='<path d="M0 119Q200 209 400 119" fill="none" stroke="#331733" stroke-width="3"/>'
  for(let i=0;i<=14;i++)ink+=place(i*400/14,130+180*i/14*(1-i/14),1,'<g class="lantern" style="animation-delay:-'+i*.17+'s"><rect x="-5" y="-12" width="10" height="24" fill="#241736"/><rect x="-9" y="-10" width="18" height="20" rx="7" fill="'+(i%2?'#ff5145':'#ffcd51')+'" stroke="#ffe09e"/><path d="M-6-7v13" stroke="#fff2ad" stroke-width="2"/></g>')
 }else{
  for(let x of [52,324]){
    ink+=place(x,108,1,path('3d2034','M-91 81L-17 0H17L87 81Z')+'<g class="lavaGlow">'+path('ff4819','M-56 46L-17 0H17L49 41 21 21 33 60 0 15 -14 51 -16 16Z')+path('ffcd3f','M-29 17L-17 0 17 0 30 16 8 9 13 31 0 8 -12 26 -10 10Z')+'</g>')
  }
  ink+=path('ff8427','M0 180L98 189 150 175 270 187 370 171 400 178V184L267 194 150 180 100 194 0 190Z')
 }
 for(let i=0;i<(id===3?65:id===1?110:180);i++){
 const x=Math.floor(rnd()*400),y=194+Math.floor(rnd()*600)
 ink+=place(x,y,.45+rnd()*.6,id===1?path(i%2?'fff8fa':'ff84b0','M0 4Q-9-4-3-6L0-4 2-7Q9-5 0 4'):id===3?path(i%2?'ffe277':'c33218','M0 6L-8 1 -5-1 -6-6 -1-3 0-9 3-3 8-6 6 0 9 0Z'):id===2?path('e4aa58','M-5 0q5-3 10 0q-5 2-10 0'):circ(0,0,1+rnd()*2,id===4?'ffffff':id===5?'fbc168':'ff7932'))
 }
 for(let i=0;i<12;i++){
 const x=i%2?392:8,y=211+i*47
 if(id===5)ink+=place(x,y,.8,'<rect x="-6" y="-17" width="12" height="34" fill="#32152e"/><rect x="-10" y="-14" width="20" height="28" rx="8" fill="#ff5847" stroke="#ffcf72"/>')
 if(id===6)ink+=place(x,y,'1 '+(1.3+rnd()),path('ff6a14','M-5-16L6 -9 0 0 8 9 0 17 2 10 -7 0 0-9Z'))
 if(id===2)ink+=place(x,y,.9,path('fb8359','M0-10L3-3 10-3 4 2 6 10 0 5 -7 9 -4 2 -10-4 -3-3Z'))
 }
 sky.innerHTML=ink
}
function rollStage(){
 const choices=stages.map((_,i)=>i).filter(i=>i!==scene)
 scene=choices[Math.floor(Math.random()*choices.length)]
 try{localStorage.setItem('mogura-stage',String(scene))}catch{}
 drawStage(scene)
 for(const t of [0,1]){
   const item=$('legend').children[t]
   item.querySelector('svg').outerHTML=dressed(t).replace('class="actor"','')
 }
}
function music(now,hot){
 const [,,tempo,melody]=stages[scene]
 const n=note++%16
 const hz=294*2**(melody[n]/12)
 const step=tempo*(hot?.77:1)
 beep(hz,step*.00126,0,.135)
 if(n%4===0)beep(hz/2,.38,0,.16)
 if(scene===4||scene===1)beep(hz*2,.22,.06,.046)
 if(scene===5||scene===6){beep(n%2?142:79,.14,0,.22);beep(98,.08,.12,.1)}
 if(scene===2&&n%2)beep(hz*1.5,.12,.11,.08)
 beat=now+step
}

const looks={
 peek:'<svg class="peek" viewBox="0 0 100 48"><g fill="#fffdf4" stroke="#392032" stroke-width="3"><ellipse cx="32" cy="25" rx="15" ry="19"/><ellipse cx="68" cy="25" rx="15" ry="19"/></g><g class="look"><g fill="#28152a"><ellipse cx="32" cy="25" rx="8" ry="11"/><ellipse cx="68" cy="25" rx="8" ry="11"/></g><g fill="white"><circle cx="30" cy="21" r="3"/><circle cx="66" cy="21" r="3"/></g></g></svg>',
 laugh:'<g class="reaction"><path d="M45 75Q55 68 65 75Q66 86 55 87Q44 86 45 75Z" fill="#671d31" stroke="#491b21" stroke-width="2"/><g class="tongue"><path d="M48 79Q55 76 62 79V86C62 98 48 98 48 86Z" fill="#ff6683" stroke="#8e2638" stroke-width="2"/><path d="M55 79v7" stroke="#be324c" stroke-width="2"/></g><path d="M29 44l13 6-13 5m52-11-13 6 13 5" stroke="#321324" stroke-width="4.5" fill="none" stroke-linecap="round" stroke-linejoin="round"/></g>',
 tears:'<g class="reaction"><path d="M24 43l14-5m48 5-14-5" stroke="#34142a" stroke-width="3" stroke-linecap="round"/><path d="M28 51q7 5 14 0q-5 10-14 5ZM68 51q7 5 14 0q-6 10-14 5Z" fill="#9afaff"/><g class="drops" fill="#65d9ff" stroke="#136ead" stroke-width="1.3"><path d="M27 54q-14 11-4 14q7 1 4-14M83 54q14 11 4 14q-7 1-4-14"/></g><path d="M43 77Q56 65 67 77L60 86H50Z" fill="#ffcf9e"/><path d="M47 80q8-9 16 0" stroke="#602238" stroke-width="3" fill="none"/></g>',
 shock:'<g class="reaction"><g fill="white" stroke="#442034" stroke-width="2"><circle cx="34" cy="47" r="11"/><circle cx="76" cy="47" r="11"/></g><g fill="#241321"><circle cx="36" cy="48" r="4"/><circle cx="74" cy="48" r="4"/></g><ellipse cx="55" cy="80" rx="10" ry="9" fill="#ffce97"/><ellipse cx="55" cy="80" rx="6" ry="8" fill="#62132f"/><path d="M9 28L2 17m14 1L14 6m76 19L98 9m-2 23 10-5" stroke="#ffe04f" stroke-width="5" stroke-linecap="round"/></g>'
}
function face(h,name){
 const actor=h.el.querySelector('.actor')
 if(!actor)return
 actor.querySelector('.reaction')?.remove();actor.querySelector('.shades')?.remove()
 actor.insertAdjacentHTML('beforeend',looks[name])
 if(name==='shock')actor.animate([{transform:'translateY(0)'},{transform:'translateY(-8%) scale(1.08)'},{transform:'none'}],240)
}
function sprite(h,html,kind,frames,ms){
 const d=document.createElement('div')
 d.className='prize '+kind
 d.innerHTML='<svg viewBox="0 0 60 60">'+html+'</svg>'
 h.el.append(d);fly(d,frames,ms)
}
function flag(h){
 sprite(h,'<path d="M9 57V6" stroke="#572913" stroke-width="5" stroke-linecap="round"/><circle cx="9" cy="5" r="4" fill="#ffdc49"/><path d="M10 8C25-4 37 20 55 7V34C35 46 29 22 10 35Z" fill="white" stroke="#514568" stroke-width="2.5"/><path d="M12 31Q19 24 30 29T53 31V22C35 32 28 12 12 21Z" fill="#d9eaff"/>','flag',[
 {transform:'translateY(22%) scale(.4)'},{transform:'rotate(-15deg)',offset:.25},{transform:'rotate(12deg)',offset:.46},{transform:'rotate(-14deg)',offset:.68,opacity:1},{transform:'translateY(-18%) rotate(8deg)',opacity:0}],930)
}
function gems(h){
 for(let i of [-1,1]){
 sprite(h,'<path d="M4 22L16 8H44L56 22 30 54Z" fill="#03abe4" stroke="#13468e" stroke-width="4" stroke-linejoin="round"/><path d="M6 22L17 10H43L54 22Z" fill="#baffff"/><path d="M17 22L29 10 43 22 30 51Z" fill="#5ffffe"/><path d="M17 22H43L30 51Z" fill="#0794ef"/><path d="M14 4V22M5 13H23" stroke="#fff" stroke-width="4"/>','gem',[
 {transform:'scale(.45)'},{transform:'translate('+i*9+'cqw,-7cqw) rotate('+i*20+'deg)',offset:.38},{transform:'translate('+i*10+'cqw,6cqw) rotate('+i*50+'deg)',opacity:1,offset:.75},{transform:'translate('+i*10+'cqw,3cqw) scale(.6)',opacity:0}],650)
 }
}
function cues(now){
 for(let i=round;i<schedule.length&&schedule[i].at-now<380;i++){
  const e=schedule[i],h=e.h
  if(e.t===2||e.t===5||e.peeked||h.until||h.ready>now)continue
  if(e.at-now<145)continue
  e.peeked=true
  h.el.insertAdjacentHTML('beforeend',looks.peek)
 }
 for(const h of holes){
  if(h.t<4&&h.t!==2&&h.until>now&&h.until-now<285&&!h.teased&&(h.t!==3||h.hp===3)){
   h.teased=true;face(h,'laugh')
  }
 }
}

function show(h,t,until,event=null){
 h.teased=false;h.el.querySelector('.peek')?.remove()
 h.el.querySelectorAll('.prize').forEach(el=>el.remove())
 h.event=event;h.el.classList.toggle('danger',t===2);h.el.classList.toggle('thief',t===5)
 h.born=performance.now();h.quick=false;h.t=t;h.until=until;h.hp=t===3?3:1
 if(t===3)h.el.dataset.left=3;else delete h.el.dataset.left
 h.el.querySelector('.mask').innerHTML=(t===0||t===1)?dressed(t):picture(t)
 h.el.offsetHeight;h.el.classList.add('up')
}
function hide(h,now){h.el.classList.remove("fast");h.until=0;h.ready=now+150;h.el.classList.remove('up')}
$('introPoints').innerHTML=$('legend').innerHTML
const main=document.querySelector('main')
let maxCombo,beat,note,stage,grades,reaction,ending=false
const mult=n=>n>=20?4:n>=15?3:n>=10?2:n>=5?1.5:1
const judge=ms=>ms<=250?2:ms<=400?1:0
function gong(){
 for(let i=0;i<3;i++)for(const [hz,d] of [[380,.65],[785,.36],[1140,.22]])beep(hz,d,i*.21)
}
function shatter(h){
 for(let i=0;i<7;i++){
 const chip=document.createElement('div')
 chip.className='chip'
 chip.style.cssText='position:absolute;background:#ffd835;border:.5cqw solid #863c12;width:4cqw;height:3cqw;border-radius:1cqw;left:46%;top:22%;z-index:5;pointer-events:none'
 h.el.append(chip)
 const x=(i-3)*5
 fly(chip,[{transform:'none'},{transform:'translate('+x+'cqw,-9cqw) rotate(150deg)',offset:.45},{transform:'translate('+x*1.45+'cqw,6cqw) rotate(320deg)',opacity:0}],420)
 }
}
function flatten(h){
 const glasses=h.el.querySelector('.shades')
 if(glasses){
  const item=document.createElement('div')
  item.className='prize';item.style.cssText='width:20cqw;height:20cqw;top:9%;left:16%'
  item.innerHTML='<svg viewBox="0 0 110 108">'+glasses.outerHTML+'</svg>'
  glasses.remove();h.el.append(item)
  fly(item,[{transform:'none'},{transform:'translate(4cqw,-9cqw) rotate(80deg)',offset:.48},{transform:'translate(9cqw,1cqw) rotate(160deg)',opacity:0}],440)
 }
 h.el.querySelector('.reaction')?.remove()
 const actor=h.el.querySelector('.actor')
 actor.insertAdjacentHTML('beforeend','<g stroke="#301a23" stroke-width="4" stroke-linecap="round"><path stroke="'+(h.t===1?'#ffcd39':'#945336')+'" stroke-width="15" d="M35 45v8M75 45v8"/><path d="M29 43l12 12m0-12L29 55M69 43l12 12m0-12L69 55"/></g>')
 actor.style.transformOrigin='50% 95%'
 actor.animate([{transform:'none'},{transform:'scale(1.13,.58)',offset:.32},{transform:'scale(1.06,.74)',offset:.73},{transform:'translateY(110%)'}],{duration:265,fill:'forwards'})
}

function fly(el,frames,duration){
 const a=el.animate(frames,{duration,easing:'ease-out',fill:'forwards'})
 a.onfinish=()=>el.remove()
}
function burst(x,y,n,parent=$('fx')){
 for(let i=0;i<n;i++){
 const star=document.createElement('i'),angle=i*6.28/n,r=9+Math.random()*12
 star.textContent='★'
 star.style.cssText='position:absolute;pointer-events:none;left:'+x+'%;top:'+y+'%;color:'+['#ffee45','#fff','#ff5c40','#58efff'][i%4]
 parent.append(star)
 const final=parent===$('shade')
 fly(star,[{transform:'translate(-50%,-50%) scale(.5)'},{transform:'translate('+(final?Math.random()*120-60:r*Math.cos(angle))+'cqw,'+(final?85:r*Math.sin(angle))+(final?'cqh':'cqw')+') rotate(220deg)',opacity:0}],final?1600:420)
 }
}
function swing(el,e,success){
 const box=main.getBoundingClientRect(),r=el.getBoundingClientRect()
 const x=100*((e?e.clientX:r.left+r.width/2)-box.left)/box.width
 const y=100*((e?e.clientY:r.top+r.height/2)-box.top)/box.height
 if(success)burst(x,y,6)
 const hammer=document.createElement('div')
 hammer.className='hammer';hammer.style.left=x+'%';hammer.style.top=y+'%'
 hammer.innerHTML='<svg viewBox="0 0 120 120"><use href="#mallet"/></svg>'
 $('fx').append(hammer)
 const side=x>68?-1:1
 const pose=a=>'scaleX('+side+') translate(8%,-17%) rotate('+a+'deg)'
 hammer.style.transformOrigin='85% 16%'
 fly(hammer,[{transform:pose(48),offset:0},{transform:pose(0),offset:.22},{transform:pose(0),opacity:1,offset:.51},{transform:pose(26),opacity:0}],300)
}
function add(p,el,quick=''){
 score+=p;adventure.low=Math.min(adventure.low,score);$('score').textContent=score
 setTier();scoreEffect(p,el,quick)
}
let misses,bombs
function explode(h){
 const a=main.getBoundingClientRect(),b=h.el.getBoundingClientRect()
 const big=stage===3
 const box=document.createElement('div')
 box.className='boom';box.style.left=b.left-a.left+b.width/2+'px';box.style.top=b.top-a.top+b.height*.54+'px'
 if(big)box.style.width='46cqw'
 box.innerHTML='<em></em><span>BOOM!</span>'
 $('fx').append(box)
 for(let i=0;i<16;i++){
   const c=document.createElement('div'),smoke=i%2===0,rad=i*Math.PI/8
   c.style.cssText='position:absolute;left:47%;top:45%;border-radius:50%;width:'+(smoke?7:2)+'cqw;height:'+(smoke?7:2)+'cqw;background:'+(smoke?'#564244bb':'#ffeb24')+';box-shadow:0 0 6px #ff6e18'
   box.prepend(c)
   const radius=big?25:19
   fly(c,[{transform:'scale(.25)'},{transform:'translate('+radius*Math.cos(rad)+'cqw,'+(radius*Math.sin(rad)-4)+'cqw) scale(1.6)',opacity:0}],smoke?500:270)
 }
 box.querySelector('em').animate([{transform:'scale(.1)'},{transform:'scale(1.1)',offset:.25},{transform:'scale(.7)',opacity:0}],{duration:390,fill:'forwards'})
 fly(box.lastChild,[{opacity:0},{opacity:1,offset:.25},{opacity:1,offset:.7},{opacity:0}],420)
 setTimeout(()=>box.remove(),520)
 $('board').animate([0,-4,4,-2,2,0].map(x=>({transform:'translateX('+x+'px)'})),170)
 if(!audio||!sound)return
 const n=audio.createBufferSource(),buf=audio.createBuffer(1,Math.floor(audio.sampleRate*.42),audio.sampleRate)
 const data=buf.getChannelData(0)
 for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1
 n.buffer=buf
 const filter=audio.createBiquadFilter(),vol=audio.createGain(),t=audio.currentTime
 filter.frequency.setValueAtTime(2400,t);filter.frequency.exponentialRampToValueAtTime(100,t+.38)
 vol.gain.setValueAtTime(.58,t);vol.gain.exponentialRampToValueAtTime(.001,t+.42)
 n.connect(filter).connect(vol).connect(audio.destination);n.start();beep(92,.36)
}
function resetCombo(){combo=0;adventure.chain=0;setTier()}
function hit(h,e){
 const now=performance.now()
 if(!playing||now>=end)return
 swing(h.el,e,now<h.until)
 if(now>=h.until&&h.el.querySelector(".peek"))return; if(now>=h.until){misses++;resetCombo();beep(150,.06);return}
 if(h.t!==2)valid++
 if(h.t===5){
   hide(h,now);flatten(h);flag(h);adventure.caught=true;add(700,h.el)
   message('逮捕！ 500点返還 ＋200点',1250)
   ;[523,784,1046].forEach((f,i)=>beep(f,.2,.08*i));return
 }
 if(h.t!==3||h.hp===3){h.ms=now-h.born;h.first=now}
 if(h.t===3&&h.hp===1)rapid+=Math.min(1,360/Math.max(1,now-h.first))
 if(sound&&navigator.vibrate)navigator.vibrate(h.t===2?50:12)
 h.el.classList.remove('fast')
 if(h.t===3&&--h.hp>0){
   if(h.hp===1)shatter(h)
   h.el.dataset.left=h.hp
   h.el.querySelector('.mask').innerHTML=picture(h.hp===2?4:0)
   face(h,h.hp===2?'tears':'shock')
   h.el.querySelector('.mask').animate([{transform:'translateY(9%) rotate(-6deg)'},{transform:'none'}],130)
   beep(h.hp===2?320:460,.13);beep(1410,.055)
   return
 }
 hide(h,now)
 const p=points[h.t]
 if(p<0){add(p,h.el);bombs++;streak=0;explode(h);resetCombo();return}
 flatten(h)
 hits++;combo++;maxCombo=Math.max(combo,maxCombo)
 const grade=judge(h.ms)
 grades[grade]++;reaction+=h.ms
 add((p+grade*10)*mult(combo)+extra(h),h.el,['GOOD','GREAT','PERFECT'][grade])
 const pitch=430*Math.pow(2,Math.min(combo-1,24)/18)
 beep(pitch,.105);beep(pitch*1.5,.13,.05)
 if([5,10,15,20].includes(combo)){
 burst(50,13,10)
 ;[660,880,1100].forEach((f,i)=>beep(f,.14,i*.06))
 }
}
main.oncontextmenu=e=>{if(playing)e.preventDefault()}
let avoided,streak,valid,rapid,noticeTimer
function praise(){
 avoided++;streak++
 if(streak!==5&&streak!==10)return
 const el=$('notice')
 el.textContent=streak===5?'NICE SAVE!　5連続回避！':'冷静沈着！　10連続回避！'
 el.hidden=false;clearTimeout(noticeTimer);noticeTimer=setTimeout(()=>el.hidden=true,1050)
 beep(784,.12,0,.1);beep(1047,.14,.08,.1)
}
function feints(){
 let count=0,paired=0
 for(const [i,e] of schedule.entries()){
   if(e.t!==2)continue
   count++
   const next=schedule[i+1]
   if(next?.t===1&&next.h!==e.h&&next.at-e.at<=410&&e.until-next.at>300&&paired<6){
     e.at=next.at;paired++;continue
   }
   if(count%3===0){e.until=Math.min(e.until,e.at+330);continue}
   const past=schedule.slice(0,i).reverse().find(p=>p.t!==2&&p.until<=e.at-130&&p.until>=e.at-480&&
     !schedule.some(q=>q!==e&&q.h===p.h&&q.at<e.until+130&&q.until>e.at-130))
   if(past)e.h=past.h
 }
}
function boardView(show){
 $('summary').hidden=show;$('scores').hidden=!show
}
$('toggle').onclick=()=>boardView(true)
$('back').onclick=()=>boardView(false)
function analyze(){
 const pct=x=>Math.round(100*Math.min(1,Math.max(0,x)))
 const values=[hits?pct((750-reaction/hits)/550):0,pct(valid/Math.max(1,valid+misses+bombs)),pct(avoided/36),pct(rapid/7),pct(hits/58)]
 const names=['反応速度','正確性','爆弾回避率','連打力','捕獲率']
 const point=(i,r)=>[r*Math.sin(i*2*Math.PI/5),-r*Math.cos(i*2*Math.PI/5)]
 const pts=arr=>arr.map((v,i)=>point(i,v*.5).join(',')).join(' ')
 let svg=[100,75,50,25].map(v=>'<polygon fill="none" stroke="#acbba6" points="'+pts(values.map(()=>v))+'"/>').join('')
 values.forEach((v,i)=>{
 const [x,y]=point(i,50),[tx,ty]=point(i,59)
 svg+='<path stroke="#bfc6ae" d="M0 0L'+x+' '+y+'"/><text text-anchor="middle" font-size="11" fill="#385246" x="'+tx+'" y="'+(ty+4)+'">'+(i+1)+'</text>'
 })
 $('radar').innerHTML=svg+'<polygon points="'+pts(values)+'" fill="#16a99570" stroke="#007769" stroke-width="2.3"/>'
 $('stats').innerHTML=names.map((v,i)=>'<div><span>'+values[i]+([1,2,4].includes(i)?'%':'点')+'</span>'+(i+1)+' '+v+'</div>').join('')
 boardView(false)
}
let adventure, medals=[],fresh=[]
const medalKey='mogura-achievements-1'
try{medals=JSON.parse(localStorage.getItem(medalKey)||'[]')}catch{}
const awards=[
 ['神の指','30コンボを達成',()=>maxCombo>=30],
 ['爆弾処理班','20匹以上倒し、爆弾を全回避',()=>hits>=20&&!bombs],
 ['黄金ハンター','金もぐらを全匹倒す',()=>adventure.gold===schedule.filter(e=>e.t===1).length],
 ['電光石火','20匹以上で平均0.25秒以内',()=>hits>=20&&reaction/hits<=250],
 ['鉄壁突破','ヘルメットを7匹倒す',()=>adventure.armor===7],
 ['奇跡の生還','−1000点以下から3000点に復活',()=>adventure.low<=-1000&&score>=3000],
 ['名探偵','泥棒もぐらを捕まえる',()=>adventure.caught],
 ['先読み名人','土の動きを追い、速打ち3回',()=>adventure.predict>=3],
 ['完全制覇','ほかの実績をすべて獲得',()=>medals.length>=8]
]
function book(){
 $('badges').textContent='★ 実績 '+medals.length+' / '+awards.length
 $('cases').innerHTML=awards.map(([title,goal],i)=>'<div class="'+(medals.includes(i)?'earned':'locked')+'"><span>'+(medals.includes(i)?'★':'☆')+'</span><div>'+title+'<small>'+goal+'</small></div></div>').join('')
}
function unlock(){
 fresh=[]
 awards.forEach(([name,rule,test],i)=>{if(!medals.includes(i)&&test()){medals.push(i);fresh.push(name)}})
 try{localStorage.setItem(medalKey,JSON.stringify(medals))}catch{$('storageNote').textContent='この画面を閉じるまでの実績です'}
 book()
 $('earned').textContent=fresh.length?'★ '+fresh[0]+' 獲得'+(fresh.length>1?'　ほか'+(fresh.length-1)+'件':''):'★ 実績 '+medals.length+' / 9'
}
book()
$('badges').onclick=$('earned').onclick=()=>{$('collection').showModal()}
$('closeBook').onclick=()=>$('collection').close()
const events=['夜の森','氷の時間','虹の連鎖']
function setupAdventure(now){
 const kind=Math.floor(Math.random()*3),at=now+11500+Math.random()*2400
 const state=adventure={kind,at,stop:at+4500,caught:false,stolen:false,gold:0,armor:0,low:0,predict:0,chain:0,bonus:0,toast:'',toastEnd:0,tracks:[],moves:[]}
 const targets=schedule.filter(e=>e.t!==2&&e.at>=at&&e.at<state.stop)
 targets.forEach(e=>{
   e.special=true
   if(kind===1){
     const clash=schedule.find(q=>q.h===e.h&&q.at>e.at)
     e.until=Math.min(e.until+480,(clash?.at??end)-140,state.stop+550)
   }
 })
 let previous=null
 for(let k=0;k<4;k++){
   const t=now+6700+k*840,until=t+710
   const safe=holes.filter(h=>h!==previous&&!schedule.some(e=>e.h===h&&e.at<until+140&&e.until>t-160))
   previous=safe[Math.floor(Math.random()*safe.length)]
   state.moves.push({h:previous,t:5,at:t,until})
 }
 let last=now-1000
 for(const e of schedule){
   if(e.t>1||e.at<now+1250||e.at-last<1900||e.at>now+24600||e.at>=now+6100&&e.at<now+10300)continue
   if(schedule.some(x=>x.h===e.h&&x!==e&&x.at<e.at&&x.until>e.at-660))continue
   e.burrow=true;state.tracks.push(e);last=e.at
 }
 schedule.push(...state.moves);schedule.sort((a,b)=>a.at-b.at)
 $('journey').hidden=true
 $('trails').replaceChildren()
}
function trail(h){
 const k=holes.indexOf(h),x=k%3,y=Math.floor(k/3)
 const dirs=[[1,0],[-1,0],[0,1],[0,-1]].filter(([a,b])=>x+a>=0&&x+a<3&&y+b>=0&&y+b<4)
 const [dx,dy]=dirs[Math.floor(Math.random()*dirs.length)]
 const curve=Math.random()<.5?-1:1
 for(let i=0;i<9;i++){
   const a=i/8,f=.87*(1-a),bend=Math.sin(a*Math.PI)*.16*curve
   const mound=document.createElement('i')
   mound.style.left=(x+.5+dx*f+dy*bend)*100/3+'%'
   mound.style.top=(y+.71+dy*f+dx*bend)*25+'%'
   $('trails').append(mound)
   const anim=mound.animate([{transform:'scale(.1)',opacity:0},{transform:'scale(1.12)',opacity:1,offset:.32},{transform:'scale(.55)',opacity:0}],{duration:300,delay:i*64,fill:'both'})
   anim.onfinish=()=>mound.remove()
 }
}
function message(t,ms=900){adventure.toast=t;adventure.toastEnd=performance.now()+ms}
function adventureTick(now){
 const a=adventure
 for(const e of a.tracks)if(!e.sent&&now>=e.at-650){e.sent=true;if(e.at-now>480)trail(e.h)}
 const live=now>=a.at&&now<a.stop
 const theme=live?['night','ice','rainbow'][a.kind]:''
 if(main.dataset.theme!==theme){main.dataset.theme=theme;if(live){beep(650);beep(1020,.15,.1)}}
 let msg=''
 if(a.stolen&&!a.caught&&now<a.moves[3].until)msg='−500点！ 黒マスクを追え！ '+Math.ceil((a.moves[3].until-now)/1000)
 else if(now<a.toastEnd)msg=a.toast
 else if(live)msg=events[a.kind]+'　'+['光るもぐらを狙え','長く出ている間に！','連続でたたこう'][a.kind]+'　+'+a.bonus
 else if(now>=a.stop&&now<a.stop+900)msg=events[a.kind]+'　ボーナス ＋'+a.bonus+'点'
 else if(now>=end-29200&&now<end-26300)msg='土の動きを追って速打ち ＋50点'
 $('journey').hidden=!msg
 if(msg)label('journey',msg)
}
function extra(h){
 const a=adventure
 if(h.t===1)a.gold++
 if(h.t===3)a.armor++
 let plus=0
 if(h.event?.burrow&&h.ms<=400){a.predict++;plus=50;message('先読み成功！ ＋50点',680)}
 if(h.event?.special){
   a.chain++
   const gain=Math.min(200-a.bonus,[40,30,10*a.chain][a.kind])
   a.bonus+=gain;plus+=gain
 }
 return plus
}

let preparing=false,comboTier=0
const calm=matchMedia('(prefers-reduced-motion: reduce)')
function pulse(el,frames,ms){
 el.getAnimations().filter(a=>a.id==='pulse').forEach(a=>a.cancel())
 const anim=el.animate(frames,{duration:ms,easing:'ease-out'})
 anim.id='pulse'
}
function setTier(){
 const n=Math.min(4,Math.floor(combo/5))
 if(n===comboTier)return
 const rise=n>comboTier
 comboTier=n
 if(n)main.dataset.tier=n;else delete main.dataset.tier
 $('boost').hidden=!n
 $('boost').textContent='×'+mult(combo)
 if(rise){
  const hud=$('hud')
  hud.classList.remove('shine');void hud.offsetWidth;hud.classList.add('shine')
  pulse(hud,[{filter:'brightness(1)'},{filter:'brightness(1.14) drop-shadow(0 0 11px #ffba00)',offset:.25},{filter:'brightness(1)'}],520)
  burst(65,10,9)
 }
}
function scoreEffect(p,el,grade){
 const number=$('score')
 const big=p>=100
 if(p<0){
   pulse(number,[0,-1,1,-.85,.85,-.45,.45,0].map((x,i)=>({transform:'translateX('+(calm.matches?0:x*1.45)+'cqw)',color:i===7?getComputedStyle(number).color:'#df001a'})),410)
   pulse(number.parentNode,[{background:'#ff7379'},{background:'transparent'}],500)
 }else{
   const from=el.getBoundingClientRect(),to=number.getBoundingClientRect(),base=main.getBoundingClientRect()
   const x=from.left+from.width*.5,y=from.top+from.height*.32
   const dx=to.left+to.width/2-x,dy=to.top+to.height/2-y
   const token=document.createElement('span')
   token.className='flight';token.textContent='+'+p
   token.style.left=(x-base.left)+'px';token.style.top=(y-base.top)+'px'
   $('fx').append(token)
   const pose=(x,y,k)=>'translate(-50%,-50%) translate('+x+'px,'+y+'px) scale('+k+')'
   fly(token,calm.matches?[{transform:pose(0,0,1)},{transform:pose(0,0,1),opacity:0}]:[
    {transform:pose(0,0,.72)},{transform:pose(0,-5,big?1.25:1),offset:.27},
    {transform:pose(dx*.4+(dx>0?18:-18),dy*.57,.83),offset:.72,opacity:1},
    {transform:pose(dx,dy,.38),opacity:0}],520)
   if(big&&!calm.matches)pulse(number,[{transform:'none'},{transform:'translateY(-.8cqh) scale(1.17)',offset:.3},{transform:'scale(.96)',offset:.7},{transform:'none'}],280)
 }
 if(grade||p<0){
   const pop=document.createElement('span')
   pop.className=grade?'pop quick':'pop'
   if(grade)pop.dataset.grade=grade
   else{pop.style.color='#ff786a';pop.textContent=p}
   el.append(pop);setTimeout(()=>pop.remove(),560)
 }
}
function prepareRound(){
 preparing=true
 $('time').textContent='30';$('time').style.color=''
 $('bar').style.transform='scaleX(1)'
 $('banner').classList.remove('active');$('journey').hidden=true
 $('hud').classList.remove('shine');setTier()
 const panel=$('ready'),digit=$('readyNum')
 panel.classList.remove('go');panel.hidden=false
 $('readyLabel').textContent=stages[scene][0]
 $('board').inert=true
 const origin=performance.now()
 let previous=4
 function tick(){
   const count=Math.max(0,3-Math.floor((performance.now()-origin)/1000))
   if(previous!==count){
     previous=count;digit.textContent=count||'GO!'
     Array.from($('readyPips').children).forEach((pip,i)=>pip.classList.toggle('lit',i<count))
     if(count){
       beep(540, .145)
       if(!calm.matches)pulse(digit,[{transform:'scale(.68)'},{transform:'scale(1.09)',offset:.23},{transform:'scale(1)'}],350)
     }else{
       panel.classList.add('go')
       beep(880,.25);beep(1320,.23,.075)
       pulse(digit,calm.matches?[{opacity:1},{opacity:0}]:[{transform:'scale(.55)'},{transform:'scale(1.12)',offset:.24},{transform:'scale(1)',offset:.75,opacity:1},{transform:'scale(1.22)',opacity:0}],680)
       setTimeout(()=>{panel.hidden=true},675)
       $('board').inert=false;preparing=false;beginRound();return
     }
   }
   requestAnimationFrame(tick)
 }
 tick()
}

function start(){
 if(playing||ending||preparing)return
 rollStage();main.classList.remove('intro');$('lobby').hidden=true
 avoided=streak=valid=rapid=0;clearTimeout(noticeTimer);$('notice').hidden=true; grades=[0,0,0];reaction=0
 try{audio??=new AudioContext();audio.resume()}catch{}

 $('shade').hidden=$('start').hidden=true; $('title').style.display=$('badge').style.display='none'
 $('hint').hidden=$('mode').hidden=false
 $('score').textContent=score=misses=bombs=hits=combo=maxCombo=round=note=0
 prepareRound()
}
function beginRound(){
 stage=-1;prev=31;playing=true
 const now=performance.now();end=now+30000;warningAt=end-5000;beat=now+500
 schedule=[]
 const free=holes.map(()=>now)
 function wave(from,to,step,life,types){
 let i=0
 for(let at=now+from;at<now+to-360;at+=step){
 const pool=holes.filter((h,k)=>free[k]<=at)
 const t=types[i++%types.length]
 const last=schedule[schedule.length-1]
 let choices=pool
 if(last&&((last.t===1&&t===2)||(last.t===2&&t===1))&&Math.random()<.75){
   const a=holes.indexOf(last.h)
   const adjacent=pool.filter(h=>{
     const b=holes.indexOf(h)
     return Math.abs(a%3-b%3)+Math.abs(Math.floor(a/3)-Math.floor(b/3))===1
   })
   if(adjacent.length)choices=adjacent
 }
 const h=choices[Math.floor(Math.random()*choices.length)]
 const until=Math.min(at+(t===3?2050:life),now+to)
 free[holes.indexOf(h)]=until+150
 schedule.push({h,t,at,until})
 }
 }
 wave(200,5000,590,1280,[0,0,1,2,3,0,2,0])
 wave(5000,10000,405,1130,[0,1,3,2,0,2,1,2,0,2,0,0])
 wave(10000,20000,310,905,[1,2,3,0,1,2,2,0,0,1,2,0])
 wave(20000,25000,245,800,[0,3,1,2,2,1,2,0,2,0,1,0])
 wave(25000,30000,210,720,[1,2,1,2,2,1,2,1,1,2,2,1])
 feints();setupAdventure(now);holes.forEach(h=>hide(h,now));frame()
}
function label(id,value){if($(id).textContent!==value)$(id).textContent=value}
let warningAt=0
function frame(){
 const now=performance.now(),left=end-now
 if(left<=0){finish();return}
 const sec=Math.ceil(left/1000),hot=combo>=5
 if(sec!==prev){prev=sec;if(sec<=5){
 const digit=$('countdown')
 digit.textContent=sec
 digit.getAnimations().forEach(a=>a.cancel())
 digit.animate([{opacity:0},{opacity:.38,offset:.1},{opacity:.32,offset:.38},{opacity:0}],{duration:Math.min(940,left),easing:'ease-out'})
 }$('time').textContent=sec;$('time').style.color=sec<=5?'#e53921':''}
 $('bar').style.transform='scaleX('+left/30000+')'
 const phase=left>25000?0:left>10000?1:left>5000?2:3
 if(stage!==phase){
 stage=phase;
 if(phase===3)burst(50,28,20)
 }
 if(now>=warningAt){
 const gap=left>3000?500:left>1000?333.333:200
 const pitch=820+(5-sec)*105
 beep(108,.145,0,.14);beep(82,.09,.09,.12);beep(pitch,.075,0,.085)
 $('time').animate([{transform:'scale(1.25)'},{transform:'scale(1)'}],170)
 warningAt+=gap
 if(warningAt<now)warningAt=now+gap
 if(warningAt>end-80)warningAt=end
 }
 if(now>=beat&&left>5000){
 music(now,hot)
 }
 cues(now)
 for(const h of holes)if(h.until&&now>=h.until){
 if(h.t===1)gems(h)
 if(h.t===5){if(h.event===adventure.moves[3])message('逃げられた！',700)}
 else if(h.t!==2)resetCombo();else praise()
 hide(h,now)
 }
 while(round<schedule.length&&now>=schedule[round].at){
 const ev=schedule[round++];ev.h.el.querySelector(".peek")?.remove()
 if(ev.t===5){
   if(adventure.caught)continue
   if(!adventure.stolen){adventure.stolen=true;add(-500,ev.h.el);beep(175,.25)}
 }
 if(now<ev.until)show(ev.h,ev.t,ev.until,ev)
 }
 for(const h of holes)h.el.classList.toggle('fast',h.t!==2&&h.until>now&&now-h.born<=400&&(h.t!==3||h.hp===3))
 main.className=phase===3?'last':hot?'hot':''
 adventureTick(now)
 const tier=Math.min(4,Math.floor(combo/5))
 const cheers=['','GOOD!','GREAT!','AMAZING!','GOD MODE!']
 label('phase',phase===3?'黄金ラッシュ！':hot?cheers[tier]:['もぐらをたたけ！','スピードアップ！','大量発生！'][phase])
 label('sub',holes.some(h=>h.t===3&&h.until)?'ヘルメットは3回たたこう！':phase===3?'金もぐら ＋50点　爆弾 −500点！':'0.25秒以内 ＋20点　0.40秒以内 ＋10点')
 $('banner').classList.toggle('boost',combo>=5);$('banner').classList.toggle('active',combo>=2||streak>=5);label('banner',combo+'連続 ×'+mult(combo)+'　回避 '+streak)
 label('tip',left>27000?'20匹以上 ＋ 爆弾ミスなしで ＋500点':tier===4?'★ 最大倍率 4倍 ★':'あと '+(5-combo%5)+' 匹で '+mult((tier+1)*5)+'倍！')
 Array.from($('meter').children).forEach((el,i)=>el.classList.toggle('lit',tier===4||i<combo%5))
 requestAnimationFrame(frame)
}
function render(){
 $('list').replaceChildren()
 ranks.forEach((r,i)=>{
 const li=document.createElement('li'),s=document.createElement('span')
 li.textContent=(i+1)+'位　'+r.name;s.textContent=r.score+' 点';li.append(s);$('list').append(li)
 })
 try{localStorage.setItem(key,JSON.stringify(ranks))}catch{$('ranking').textContent='今回のランキング（保存不可）'}
}
function finish(){
 playing=false;ending=true;comboTier=0;delete main.dataset.tier;$('boost').hidden=true;$('phaseEnd').hidden=false;$('banner').classList.remove('active');
 $('countdown').getAnimations().forEach(a=>a.cancel());$('countdown').textContent=''
 $('notice').hidden=true
 avoided=36-bombs;label('banner','爆弾回避 '+avoided+' / 36')
 const reward=bombs===0&&hits>=20
 if(reward)score+=500
 $('score').textContent=score
 $('bonus').textContent=reward?'完全回避ボーナス ＋500点！':bombs?'爆弾 '+avoided+' / 36個 回避　次は全回避を狙おう！':'全回避！ 20匹以上倒すと ＋500点'
 main.dataset.theme='';$('board').querySelectorAll('.peek,.prize').forEach(el=>el.remove());$('journey').hidden=true;$('trails').replaceChildren()
 unlock();analyze();gong()
 $('time').textContent=0;$('bar').style.transform='scaleX(0)'
 label('phase','タイムアップ！');label('sub',score+' 点')
 main.className='';$('hint').hidden=true
 setTimeout(()=>{
 ending=false;$('phaseEnd').hidden=true;$('mode').hidden=true;$('fx').replaceChildren();holes.forEach(h=>hide(h,0))
 $('shade').hidden=false;burst(50,20,36,$('shade'))
 },650)
 $('result').textContent='タイムアップ！'
 $('total').textContent=score+' 点';$('hits').textContent=hits+'匹　最大 '+maxCombo+' コンボ'
 $('rankTitle').textContent=['もぐら見習い','もぐらハンター','もぐら職人','もぐらマスター','伝説のもぐら王','神の指'][[500,1000,1500,2000,3000].filter(x=>score>=x).length]
 $('review').textContent='平均反応 '+(hits?(reaction/hits/1000).toFixed(3)+'秒':'―')+'　空振り '+misses+'回　爆弾 '+bombs+'回\nPERFECT '+grades[2]+'　GREAT '+grades[1]+'　GOOD '+grades[0]
 record={name:'ゲスト',score};ranks.push(record);ranks.sort((a,b)=>b.score-a.score);ranks=ranks.slice(0,5)
 $('player').value='';$('save').hidden=!ranks.includes(record);render()
}
$('save').onsubmit=e=>{e.preventDefault();record.name=$('player').value.trim()||'ゲスト';$('player').blur();$('save').hidden=true;render();boardView(true)}
$('start').onclick=$('again').onclick=start
