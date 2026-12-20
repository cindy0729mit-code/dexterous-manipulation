const one = s=>document.querySelector(s), all=s=>[...document.querySelectorAll(s)]
const nav=one('nav'), menu=one('.menu'), links=all('nav a')
function showNav(on){
  nav.classList.toggle('open',on)
  menu.setAttribute('aria-expanded',String(on))
}
menu.onclick=()=>showNav(!nav.classList.contains('open'))
document.addEventListener('click',e=>{if(!menu.contains(e.target))showNav(false)})
document.addEventListener('keydown',e=>{if(e.key==='Escape')showNav(false)})
function setActive(){
  const atEnd = window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 2
  const active=atEnd ? links[links.length - 1] : links.filter(link=>one(link.hash).getBoundingClientRect().top<=window.innerHeight*.29).pop()||links[0]
  links.forEach(a=>a===active?a.setAttribute('aria-current','location'):a.removeAttribute('aria-current'))
}
addEventListener('scroll',setActive,{passive:true})
addEventListener('resize',setActive)
setActive()
const dialog=one('dialog'), stage=one('.stage'), options=one('.options')
const clips=all('.clip'), previews=all('.shot video')
const videos=[...previews,...clips]
const motion=matchMedia('(prefers-reduced-motion: reduce)')
const visible=new Set(), pausedByUser=new Set(), autoPaused=new Set()
function play(v){v.play().catch(()=>{})}
function pauseForPage(v){
  if(v.paused)return
  autoPaused.add(v)
  v.pause()
}
function refresh(){
  for(const v of videos){
    if(dialog.open || document.hidden || !visible.has(v)){
      pauseForPage(v)
    }else if(v.paused && !motion.matches && !pausedByUser.has(v)){
      play(v)
    }
  }
}
const observer=new IntersectionObserver(entries=>{
  for(const entry of entries){
    if(entry.intersectionRatio>=.15)visible.add(entry.target)
    else visible.delete(entry.target)
  }
  refresh()
},{threshold:.15})
for(const v of videos){
  v.muted=true
  v.loop=true
  v.addEventListener('pause',()=>{
    if(!autoPaused.delete(v) && v.paused)pausedByUser.add(v)
  })
  v.addEventListener('play',()=>pausedByUser.delete(v))
  observer.observe(v)
}
for(const v of previews){
  const shot=v.closest('.shot'), toggle=shot.querySelector('.toggle')
  const name=shot.querySelector('span').textContent
  const update=()=>{
    toggle.setAttribute('aria-label',(v.paused?'Play ':'Pause ')+name)
    toggle.querySelector('use').setAttribute('href',v.paused?'#play':'#pause')
  }
  v.onplay=v.onpause=update
  toggle.onclick=()=>v.paused?play(v):v.pause()
}
motion.addEventListener('change',()=>{
  if(motion.matches)videos.forEach(pauseForPage)
  else refresh()
})
document.addEventListener('visibilitychange',refresh)
function openStage(title,el,isMovie){
  one('#mediaTitle').textContent=title
  stage.replaceChildren(el)
  options.hidden=!isMovie
  if(!dialog.open)dialog.showModal()
  refresh()
}
function watch(key,from=0){
  const vid=document.createElement('video')
  vid.controls=true;vid.playsInline=true;vid.muted=true;vid.loop=true
  vid.poster=key+'.jpg'
  vid.src=key+'.mp4'
  if(from)vid.currentTime=from
  const label=one('.options [data-demo="'+key+'"]').textContent
  all('.options button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.demo===key)))
  openStage(label,vid,true)
  play(vid)
}
all('[data-demo]').forEach(b=>b.onclick=()=>watch(b.dataset.demo,b.querySelector('video')?.currentTime||0))
one('.open-frame img').parentElement.onclick=()=>{
  const pic=one('.open-frame img'), full=new Image()
  full.src=pic.src;full.alt=pic.alt
  openStage('HaMeR reconstruction overlaid on a pen-spinning trial',full,false)
}
all('figure:not(.framework) img').forEach(pic=>{
  pic.tabIndex=0;pic.setAttribute('role','button');pic.setAttribute('aria-label','Enlarge image. '+pic.alt)
  pic.onclick=()=>{
    const full=new Image();full.src=pic.src;full.alt=pic.alt
    openStage(pic.nextElementSibling.textContent,full,false)
  }
  pic.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();pic.click()}}
})
one('.close').onclick=()=>dialog.close()
dialog.onclick=e=>{if(e.target===dialog)dialog.close()}
dialog.onclose=()=>{stage.replaceChildren();refresh()}
