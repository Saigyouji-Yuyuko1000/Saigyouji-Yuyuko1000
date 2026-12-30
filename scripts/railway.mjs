// Generate the light and dark versions using only the public GitHub calendar.
// From the root, run "node scripts/railway.mjs" or pass a saved calendar HTML file.
// The SVGs are standalone. No user token, trackers or remote images are needed.
import {readFile, writeFile, mkdir} from 'node:fs/promises'
import {fileURLToPath} from 'node:url'
import {join} from 'node:path'
const root=fileURLToPath(new URL('../',import.meta.url))
const owner=process.env.GITHUB_REPOSITORY_OWNER || 'Saigyouji-Yuyuko1000'

async function calendar() {
  if (process.argv[2]) return readFile(process.argv[2], 'utf8')
  const r=await fetch('https://github.com/users/'+encodeURIComponent(owner)+'/contributions',{
    headers:{'accept-language':'en-US,en;q=0.9','user-agent':'ProfileCalendar/1.0'},signal:AbortSignal.timeout(25000)
  })
  if(!r.ok) throw Error('Calendar request failed with HTTP '+r.status)
  return r.text()
}
function parse(s){
  const attr=(tag,k)=>tag.match(new RegExp('\\b'+k+'="([^"]+)"'))?.[1]
  const tips=new Map()
  for(const [,tag,v] of s.matchAll(/(<tool-tip\b[^>]*>)\s*(No|[0-9,]+) contributions?\b/gi))
    tips.set(attr(tag,'for'),v==='No'?0:Number(v.replaceAll(',','')))
  const days=[]
  for(const [tag] of s.matchAll(/<td\b[^>]*\bdata-date="\d{4}-\d\d-\d\d"[^>]*>/g)){
    const day=attr(tag,'data-date'), n=tips.get(attr(tag,'id'))
    if(!Number.isSafeInteger(n)||n<0) throw Error('Unreadable day: '+day)
    days.push({day,n})
  }
  days.sort((a,b)=>a.day.localeCompare(b.day))
  if(days.length<360||days.length>378) throw Error('Unexpected number of days, keeping the prior artwork.')
  const weeks=[]
  days.forEach(({day,n},i)=>{
    const d=new Date(day+'T00:00:00Z')
    if(i && d-Date.parse(days[i-1].day)!==86400000) throw Error('Gap in calendar')
    if(!i || d.getUTCDay()===0) weeks.push({start:day,days:[]})
    const w=weeks.at(-1)
    w.end=day; w.days.push({day,n})
    if(d.getUTCDate()===1) w.month=d.toLocaleDateString('en-US',{month:'short',timeZone:'UTC'})
  })
  const total=days.reduce((s,d)=>s+d.n,0)
  const reported=s.match(/([\d,]+)\s+contributions?\s+in the last year/i)
  if(reported && Number(reported[1].replaceAll(',',''))!==total) throw Error('Calendar total mismatch')
  return {total,active:days.filter(d=>d.n>0).length,weeks}
}
const data=parse(await calendar())
const {total,active,weeks}=data
const fmt=n=>n.toLocaleString('en-US')
function illustration(night){
  const pick=(a,b)=>night?b:a
  const W=1060,H=night?345:381
  let seed=275
  const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
  const int=(lo,hi)=>Math.floor(rand()*(hi-lo+1))+lo
  const out=[]
  const add=(...lines)=>out.push(...lines)
  const col=pick('#edffff','#f8f1ed')
  const dark=pick('#30516a','#131934'),base=pick('#345970','#152449')
  const rose=pick(['#a34b70','#ec839c','#ffadba','#ffd2cf','#fff3df'],['#542957','#a54779','#e16f96','#ffa8b6','#ffd5c2'])
  const path=(d,c,more='')=>'<path d="'+d+'" fill="'+c+'" '+more+'/>'
  const rect=(x,y,w,h,c,more='')=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" fill="'+c+'" '+more+'/>'
  const line=(d,c,size=1)=>'<path d="'+d+'" fill="none" stroke="'+c+'" stroke-width="'+size+'"/>'
  const use=(id,x,y,attrs='')=>'<use xlink:href="#'+id+'" x="'+x+'" y="'+y+'" '+attrs+'/>'
  const gradient=(id,...stops)=>'<linearGradient id="'+id+'" x2="0" y2="1">'+stops.map((s,i)=>'<stop offset="'+(i/(stops.length-1)).toFixed(2)+'" stop-color="'+s+'"/>').join('')+'</linearGradient>'
  const text=(x,y,t,size,fill,attrs='')=>'<text x="'+x+'" y="'+y+'" font-family="ui-monospace,Consolas,monospace" font-size="'+size+'" fill="'+fill+'" '+attrs+'>'+t+'</text>'
  add('<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="'+W+'" height="'+H+'" viewBox="0 0 '+W+' '+H+'" role="img" aria-labelledby="title desc">',
    '<title id="title">Cherry blossom railway · '+fmt(total)+' contributions</title>',
    '<desc id="desc">'+weeks[0].start+' to '+weeks.at(-1).end+'. Each marker represents one day. Larger markers indicate more contributions. A local train crosses the bay.</desc>',
    '<style> @keyframes travel{from{transform:translateX(-272px)}to{transform:translateX(1072px)}} @keyframes drift{from{transform:translate(0,-38px)}to{transform:translate(-96px,98px)}} @keyframes glitter{0%,100%{opacity:.24}50%{opacity:1}} .train{animation:travel 26s linear -10s infinite}.lit{animation:glitter 3s ease-in-out infinite}.bloom{animation:drift 11s linear infinite}@media (prefers-reduced-motion:reduce){.train,.lit,.bloom{animation:none!important}.train{transform:translateX(250px)}.bloom{display:none}}</style>',
    '<defs>',gradient('sky',...pick(['#8dd5fa','#e4f9ff','#fff8df','#fff4d7','#80ceeb'],['#0b143b','#152450','#233870','#797094','#ffc195'])),
    gradient('sea',...pick(['#6bdacf','#0a8099','#0a6e89','#0c6080','#155779'],['#415789','#14284e'])),
    '<g id="petal">'+path('M0 2h2V0h5v3H5v2H1v-1H0Z',rose[3])+rect(1,4,3,1,rose[1])+'</g>',
    '<g id="cloud">'+path('M0 0h11v-4h15v-5h7v-4h14v-5h18v3h9v7h15v4h21v4h15v2H0Z',pick('#ffffff','#8996bc'))+'</g>',
    '<g id="pier">'+path('M0 0h72v6H60v4h-6v5h-4v11H22V15h-4v-5h-6V6H0Z',base)+rect(22,13,5,13,dark)+rect(43,14,4,12,pick('#73a2ab','#354575'))+'</g>',
    '<g id="car">',path('M0 0v-26h4v-4h72v2h4V0Z',dark),
    path('M2-4v-21h3v-3h69v2h4v22Z',pick('#fff2cf','#dbdbe2')),
    rect(2,-10,76,4,'#d05455'),rect(4,-27,71,2,'#ff9778'),rect(5,-30,68,2,'#6f8594'),rect(19,-33,16,3,'#63778b'),
    rect(9,0,9,3,dark),rect(62,0,9,3,dark))
  for(let i=0;i<7;i++){
    const x=5+10*i
    add(rect(x,-22,8,10,'#243853'),rect(x+1,-21,6,8,pick('#8ad9e8','#ffe99c')),rect(x+1,-21,6,2,pick('#b9f0ed','#ffb76e')))
    if(i===1||i===5)add(rect(x,-12,1,8,'#8a676a'),rect(x+7,-12,1,8,'#8a676a'))
    if(i===3||i===6)add(rect(x+3,-16,3,3,'#4d4a5c'))
  }
  add('</g>')
  // A fixed scale preserves the meaning of each symbol as the year rolls forward.
  const levels=[0,1,3,6,11,25]
  const seaColors=['#4596ae','#56bfce','#93e5e6','#dffffa','#fffddc','#fff1a8']
  const starColors=['#475987','#72a1e3','#b3dbff','#fffbed','#ffd283','#fff29e']
  const diam=[3,6,9,12,15,17]
  for(let j=0;j<levels.length;j++){
    const fill=(night?starColors:seaColors)[j]
    const scale=diam[j]/16
    add('<g id="level'+j+'">')
    if(!j) add('<circle r="1.8" fill="'+fill+'"/>')
    else if(night){
      if(j>=4)add('<circle r="10" fill="#ffcf69" opacity=".16"/>')
      add('<g transform="scale('+scale+')">',path('M0-8 2-2 8 0 2 2 0 8 -2 2 -8 0 -2-2Z',fill))
      if(j>=4)add(path('M-5-5 0-2 5-5 2 0 5 5 0 2 -5 5 -2 0Z',fill),'<circle r="2" fill="#fff8df"/>')
      add('</g>')
    } else {
      // Each highlight is a short, horizontal patch of reflected sunlight.
      const w=[0,6,9,12,15,17][j]
      add(rect(-w/2,-1,w,2,fill))
      if(j>=2) add(rect(-w/3,-2,w*.6,4,fill))
      if(j>=3) add(rect(-w/4,3,w*.62,1.5,'#8ce9e6'))
      if(j>=4) {
        const h=j===5?8:6
        add(path('M0-'+h+' 1.7-1.8 7 0 1.7 1.8 0 '+h+' -1.7 1.8 -7 0 -1.7-1.8Z',fill))
        add(rect(-2,-2,4,4,'#fff'))
      }
    }
    add('</g>')
  }
  add('</defs>',rect(0,0,W,H,'url(#sky)'))
  function calendarMarks(){
    const shift=night?0:132
    add(text(23,32+shift,fmt(total)+' contributions',21,col,'font-weight="bold"'),text(284,31+shift,active+' active days',16,col))
    add(text(818,31+shift,'Less',15,col),text(1000,31+shift,'More',15,col))
    levels.forEach((k,j)=>add(use('level'+j,874+j*21,26+shift)))
    const firstX=64,lastX=1026,unit=(lastX-firstX)/(weeks.length-1),firstY=60+shift,gap=18
    const y=d=>firstY+gap*d
    for(const [day,n] of [['Mon',1],['Wed',3],['Fri',5]])add(text(15,y(n)+5,day,14,col))
    let lastMonth=-150
    weeks.forEach((w,i)=>{
      const x=+(firstX+unit*i).toFixed(1)
      if(w.month && (i===0||x-lastMonth>54)){
        add(text(x,201+shift,w.month,15,col,'text-anchor="middle"'))
        lastMonth=x
      }
      for(const {day,n} of w.days){
        const row=new Date(day).getUTCDay()
        const level=levels.filter(v=>n>=v).length-1
        add('<g transform="translate('+x+' '+y(row)+')"><title>'+day+' · '+n+' contributions</title>')
        if(night && level>=3)add('<circle class="lit" r="'+(diam[level]*.68)+'" fill="#ffde97" fill-opacity=".23" style="animation-delay:-'+int(0,34)/10+'s"/>')
        if(!night && level>=4) add('<ellipse class="lit" rx="9" ry="6" fill="#bffffa" fill-opacity=".21" style="animation-delay:-'+int(0,34)/10+'s"/>')
        add(use('level'+level,0,0),'</g>')
      }
    })
  }
  if(night) calendarMarks()
  seed=82
  // Night uses the sky for daily marks. Day uses the bay below the railway.
  add('<g transform="translate(0 '+pick(-71,117)+')" shape-rendering="crispEdges">')
  if(night) add('<path d="M782 95a17 17 0 1 0 21 23 21 21 0 0 1-21-23" fill="#ffeabd"/>')
  else {
    add('<circle cx="789" cy="104" r="23" fill="#fff4ba" fill-opacity=".3"/>',
        '<circle cx="789" cy="104" r="17" fill="#fff7ca"/>')
    for(const [x,y,s] of [[252,85,.7],[302,93,.86],[337,81,.5],[673,94,.65],[697,89,.47]]){
      add('<g transform="translate('+x+' '+y+') scale('+s+')">'+path('M-10-3h4v1h3v2h5v-2h3v-1h5v2H6v1H4v2H2v2h-4V2h-2V0h-3v-1h-3Z','#3d7b98')+'</g>')
    }
    for(const [x,y,k] of [[10,110,1.55],[140,97,.66],[416,110,1.86],[604,103,.84],[899,98,1.15]]){
      add('<g transform="translate('+x+' '+y+') scale('+k+')">'+use('cloud',0,0,'opacity=".9"')+use('cloud',21,4,'opacity=".8"')+'</g>')
    }
  }
  for(let i=0;i<7;i++)add(use('cloud',i*169-22,116+int(0,15),'opacity="'+pick('.7','.13')+'"'))

  function hills(y,amp,c){
    let d='M0 183V'+y
    for(let x=0;x<W;x+=6){
      const level=Math.round((y-amp*(.44*Math.sin(x/32)+.82*Math.cos(x/82)+.35*Math.sin(x/17))+int(-3,3))/3)*3
      d+='V'+level+'h6'
    }
    add(path(d+'V183Z',c))
  }
  hills(136,11,pick('#81b8cc','#405987'))
  hills(146,9,pick('#5096a3','#273e69'))
  hills(151,8,pick('#358383','#1c3152'))
  add(rect(0,151,W,pick(302,107),'url(#sea)'))
  for(let i=0;i<135;i++){
    const x=int(0,W),y=int(154,256)
    add(rect(x,y,int(3,28),int(1,2),pick('#dcffff','#86b4d2'),'opacity="'+pick(y<218?'.42':'.08','.30')+'"'))
  }
  for(let y=155;y<pick(215,256);y+=7)add(rect(789+int(-31,8),y,int(13,45),2,'#fff3bc','opacity=".65"'))
  if(!night){
    // The bay has its own random sequence, independent of the calendar.
    // Short wakes stay with the piers. Broad swells move under the data.
    seed=211
    add(`<style>
      @keyframes swell {to {transform:translateX(var(--distance))}}
      @keyframes lap {0%,100%{transform:translate(-3px,0);opacity:.55}50%{transform:translate(4px,1px);opacity:1}}
      @keyframes foam {0%,100%{opacity:.32}50%{opacity:1}}
      .swell{animation:swell 26s linear infinite}
      .lap{animation:lap 3.25s ease-in-out infinite}
      .foam{animation:foam 3.25s ease-in-out infinite}
      @media (prefers-reduced-motion:reduce){.swell,.lap,.foam{animation:none}}
    </style>`)
    // Repeat a short length of water precisely so that each loop is seamless.
    function band(id,period,draw,direction=1) {
      add('<defs><g id="'+id+'">')
      draw()
      add('</g></defs><g class="swell" style="--distance:'+direction*period+'px">')
      for(let x=-2*period;x<W+period*2;x+=period)add(use(id,x,0))
      add('</g>')
    }
    for(let x=-30;x<W;x+=72) {
      let reflection='',waterline=''
      for(let i=0;i<7;i++){
        const w=int(27,38)-2*i
        reflection+='M'+(x+36-Math.floor(w/2)+int(-5,5))+' '+(216+3*i)+'h'+w+'v2h-'+w+'Z'
      }
      for(let i=0;i<5;i++){
        const w=int(6,23)
        waterline+='M'+(x+int(6,50))+' '+(215+int(0,5))+'h'+w+'v1h-'+w+'Z'
      }
      add(path(reflection,'#104b69','opacity=".4"'),
        '<g class="lap" style="animation-delay:-'+int(0,32)/10+'s">'+path(waterline,'#95e7e5','opacity=".58"')+'</g>')
    }
    // Ambient wavelets are deliberately longer and dimmer than a day's glint.
    for(const [layer,length,dy,alpha] of [[0,316,1,'.09'],[1,432,2,'.074']]) {
      band('ripples'+layer,length,()=>{
        let light='',shade='',rims=''
        for(let i=0;i<29;i++) {
          const x=int(0,length-1),y=Math.floor(242+(i+rand())*146/29)
          const a=int(6,19),b=int(10,28),c=int(8,24),w=a+b+c
          const d='M'+x+' '+y+'h'+a+'v-'+dy+'h'+b+'v'+dy+'h'+c
          shade+=d+'v'+dy+'h-'+c+'v'+dy+'h-'+(w-c+4)+'v-'+dy+'h4Z'
          light+=d+'v-'+dy+'h-'+c+'v-'+dy+'h-'+b+'v'+dy+'h-'+a+'Z'
          if(i%3===0)rims+='M'+(x+a-2)+' '+(y-dy*2)+'h'+(b+4)+'v1h-'+(b+4)+'Z'
        }
        add(path(shade,'#043257','opacity=".16"'),path(light,'#35d8d4','opacity="'+alpha+'"'),path(rims,'#a3f3f4','opacity=".14"'))
      },layer===0?-1:1)
    }
    // The low foreground sits entirely below the month labels.
    // Sharper crests and longer, shallower troughs in the near water.
    function surf(id,period,y0,amplitude,colors,phase,direction) {
      band(id,period,()=>{
        const tau=2*Math.PI
        let silhouette='M0 460',edge='',caps='',spray='',deep=''
        const width=4
        for(let x=0;x<period;x+=width) {
          const t=tau*x/period
          const theta=3*t+phase+.54*Math.cos(2*t+phase)+.22*Math.cos(5*t)
          const height=.57*Math.cos(theta)+.21*Math.cos(theta*2-.55)+.12*Math.sin(theta*3)+.29*Math.sin(2*t)+.08*Math.sin(9*t)
          const y=y0-2*Math.round(height*amplitude/2)
          silhouette+='V'+y+'h'+width
          if(height>-.44)edge+='M'+x+' '+y+'h4v'+(height>.24?5:2)+'h-4Z'
          if(height>.3 && rand()>.12)caps+='M'+x+' '+(y-2)+'h4v'+int(1,3)*2+'h-4Z'
          if(height>.42 && rand()>.62)spray+='M'+(x+int(2,10))+' '+(y-int(4,8))+'h'+int(1,3)*2+'v2h-2Z'
          if(rand()>.6)deep+='M'+x+' '+(y+int(5,10))+'h'+int(6,25)+'v2h-6Z'
        }
        add(path(silhouette+'V460Z',colors[0]),path(deep,colors[1]),path(edge,colors[2]),path(caps,colors[3]),
          path(spray,colors[3],'class="foam" style="animation-delay:-'+phase+'s"'))
      },direction)
    }
    surf('far',392,422,6,['#0b7396','#105f82','#1a97ae','#58c7cc'],.9,-1)
    surf('near',636,433,12,['#0a90a8','#087797','#40c6cb','#cdf9ee'],1.4,1)
    surf('tide',792,448,12,['#07577e','#094a76','#0b7296','#30adb9'],2.7,1)
    seed=89
  }
  const crown=(x,y,r,palette)=>{
    const [outline,lo,mid,hi,light]=palette
    let d='M'+(x-r)+' '+y
    for(let i=-r;i<=r;i+=2)d+='V'+(y-Math.floor(Math.sqrt(r*r-i*i)*.87/2)*2+int(-1,1)*2)+'h2'
    for(let i=r;i>=-r;i-=2)d+='V'+(y+Math.floor(Math.sqrt(r*r-i*i)*.7/2)*2+int(0,1)*2)+'h-2'
    add(path(d+'Z',lo),path(d+'Z',mid,'transform="translate(0 -3)"'))
    for(let i=0;i<r*2;i++){
      const dx=int(-r+2,r-2),dy=int(-r*.7,r*.55)
      if(dx*dx+dy*dy>(r-1)**2)continue
      add(rect(x+dx,y+dy-3,int(2,5),int(2,4),dy<0?(i%4?hi:light):(i%3?lo:outline)))
    }
  }
  for(let i=0;i<60;i++){
    const x=int(0,W),w=int(6,20),h=int(3,14)
    if(x>650&&x<886) continue
    add(rect(x,151-h,w,h,pick('#efe2c6','#223860')),rect(x-2,148-h,w+4,4,pick('#4f6b82','#182854')))
    for(let k=3;k<w-1;k+=5)add(rect(x+k,152-h,2,3,pick('#6b8e9b','#ffdc99')))
  }
  for(const x of [6,38,61,98,160,195,496,525,861,915,952,982,1000,1041]){
    const h=int(27,51),y=180-h,r=int(12,17)
    add(rect(x,180-h,5,h,dark),line('M'+(x-12)+' '+(y+9)+'l14 14 14-16',dark,3))
    crown(x-10,y+8,r-2,rose)
    crown(x+12,y+6,r-2,rose)
    crown(x,y-1,r,rose)
  }
  for(let i=0;i<105;i++){
    const x=int(0,W),r=int(3,8)
    if(x>238&&x<446 || x>565&&x<812)continue
    add(rect(x,180-r*2,r*2,r*2,pick(i%2?'#326e68':'#428774',i%2?'#182649':'#243a58')),rect(x+1,178-r*2,r,3,pick('#80bc83','#41567a')))
  }

  for(let x=13;x<W+80;x+=210){
    add(rect(x,130,2,52,base),rect(x-4,134,15,2,base),rect(x+5,131,2,4,dark),
      line('M'+(x-209)+' 132q105 12 210 0',dark))
  }
  for(let x=-30;x<W;x+=72)add(use('pier',x,190))
  add(rect(0,183,W,9,dark),rect(0,188,W,3,pick('#7ca6ac','#4d597b')))
  for(let i=0;i<112;i++)add(rect(i*10,184,6,2,'#8b7c78'))
  add('<g class="train">',use('car',0,180),use('car',82,180),use('car',164,180),rect(77,173,7,4,dark),rect(159,173,7,4,dark),
    rect(241,171,5,4,'#fffbc2'),rect(0,171,4,3,'#ed5f63'),line('M101 148l11-11 12 11M101 137h21',dark,2),'</g>')
  add(rect(0,180,W,3,dark))
  if(night) for(let i=0;i<14;i++)add('<g class="bloom" style="animation-duration:'+int(9,17)+'s;animation-delay:-'+int(1,18)+'s">'+use('petal',int(28,W+90),int(145,172))+'</g>')
  add('</g>')
  if(!night) calendarMarks()
  add('</svg>')
  return out.join('\n')+'\n'
}
await mkdir(join(root,'assets'),{recursive:true})
for (const theme of ['light','dark']) {
  await writeFile(join(root,'assets','railway-'+theme+'.svg'),illustration(theme==='dark'))
}
console.log(JSON.stringify({total,active,weeks:weeks.length,from:weeks[0].start,to:weeks.at(-1).end}))
