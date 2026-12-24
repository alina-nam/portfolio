const portrait = document.querySelector('.portrait')
const reduce = matchMedia('(prefers-reduced-motion: reduce)')
if(portrait){
let frameId, position = 74
function scanTo(next, duration = 180) {
  cancelAnimationFrame(frameId)
  const from = position, start = performance.now()
  function move(t) {
    const fraction = Math.min(1, Math.max(0, (t - start) / duration))
    position = from + (next - from) * (1 - (1 - fraction) ** 3)
    portrait.style.setProperty('--y', position + '%')
    if (fraction < 1) frameId = requestAnimationFrame(move)
  }
  frameId = requestAnimationFrame(move)
}
if (!reduce.matches) {
  position = 6
  scanTo(74, 1550)
}
portrait.addEventListener('pointermove', e => {
  if (reduce.matches || e.pointerType === 'touch') return
  const box = portrait.getBoundingClientRect()
  scanTo(Math.max(1, Math.min(99, (e.clientY - box.top) * 100 / box.height)))
})
portrait.addEventListener('pointerleave', () => scanTo(74, 670))

}
const one = (selector, root=document) => root.querySelector(selector)
const all = (selector, root=document) => [...root.querySelectorAll(selector)]
const filters = one('.filters')
if (filters) {
  filters.hidden=false
  const cards=all('[data-tags]')
  for(const button of all('button',filters)){
    button.addEventListener('click',()=>{
      for(const b of all('button',filters)) b.setAttribute('aria-pressed',String(b===button))
      const category=button.textContent
      for(const card of cards)card.hidden=category!=='Все'&&!card.dataset.tags.split(' ').includes(category)
      one('#total').textContent=String(cards.filter(c=>!c.hidden).length).padStart(2,'0')
    })
  }
  window.addEventListener('hashchange',()=>{
    const target=document.getElementById(location.hash.slice(1))
    if (target?.hidden && target.matches('[data-tags]')) {
      one('button',filters).click()
      target.scrollIntoView()
    }
  })
}
let timer
const notice=one('.notice')
for (const button of all('[data-share]')) {
  button.onclick=async()=>{
    const local=location.protocol==='file:'
    const base=local?one('[property="og:url"]').content:location.href
    const url=new URL(button.dataset.share,base).href
    try {
      await navigator.clipboard.writeText(url)
      notice.textContent=local?'Ссылка скопирована · после публикации':'Ссылка скопирована'
      notice.hidden=false
      clearTimeout(timer)
      timer=setTimeout(()=>notice.hidden=true,2300)
    } catch {window.prompt('Скопируйте ссылку',url)}
  }
}
const viewer=one('dialog'),stage=one('.stage'),zoom=one('.zoom'),title=one('#viewer-title')
const nav=one('.control',viewer)
const thumbnails=all('.gallery a'),main=one('.main-image'),steps=one('.display .control')
const number=n=>String(n).padStart(2,'0')
let current=0
function caption(index){return number(index+1)+' / '+number(thumbnails.length)}
function mark(index) {
  current=(index+thumbnails.length)%thumbnails.length
  const item=thumbnails[current]
  thumbnails.forEach(a=>a.setAttribute('aria-current',String(a===item)))
  const row=one('.gallery')
  row.scrollLeft+=item.getBoundingClientRect().left-row.getBoundingClientRect().left-(row.clientWidth-item.offsetWidth)/2
  if(main){
    main.href=item.href
    one('img',main).src=item.href
    one('img',main).alt=one('img',item).alt
    one('span',steps).textContent=caption(current)
  }
}
function resizePhoto(x,y){
  const b=stage.getBoundingClientRect()
  const u=x==null ? .5 : (x-b.left)/b.width
  const v=y==null ? .5 : (y-b.top)/b.height
  const large=stage.classList.toggle('enlarged')
  zoom.textContent=large?'Уменьшить':'Увеличить'
  stage.scrollLeft=large?u*stage.scrollWidth-b.width/2:0
  stage.scrollTop=large?v*stage.scrollHeight-b.height/2:0
}
function showPhoto(src,alt,project){
  viewer.classList.remove('tall')
  stage.classList.remove('enlarged')
  zoom.hidden=false
  zoom.textContent='Увеличить'
  const img=new Image()
  img.src=src
  img.alt=alt
  img.onclick=e=>resizePhoto(e.clientX,e.clientY)
  stage.replaceChildren(img)
  nav.hidden=!project
  if(project)one('span',nav).textContent=caption(current)
  if(!viewer.open)viewer.showModal()
}
function showSlide(index){
  if(one('video',one('.display')))one('.display video').pause()
  mark(index)
  title.textContent=one('.caption h1').textContent
  showPhoto(thumbnails[current].href,one('img',thumbnails[current]).alt,true)
}
function usable(e) {
  return !e.ctrlKey&&!e.metaKey&&!e.shiftKey&&!e.altKey&&viewer.showModal
}
function swipe(node,go){
  let x=0,y=0,moved=false,active=false
  node.addEventListener('touchstart',e=>{
    moved=false
    active=e.touches.length===1 && !node.classList.contains('enlarged')
    x=e.touches[0].clientX;y=e.touches[0].clientY
  },{passive:true})
  node.addEventListener('touchend',e=>{
    if(!active||e.touches.length)return
    const d=e.changedTouches[0].clientX-x
    if(Math.abs(d)>45&&Math.abs(d)>1.5*Math.abs(e.changedTouches[0].clientY-y)){
      moved=true;go(d<0?1:-1)
    }
  },{passive:true})
  node.addEventListener('click',e=>{if(moved){moved=false;e.preventDefault();e.stopPropagation()}},true)
}
if(main){
  steps.hidden=false
  mark(0)
  for(const button of all('[data-step]'))button.onclick=()=>mark(current+Number(button.dataset.step))
  main.onclick=e=>{if(usable(e)){e.preventDefault();showSlide(current)}}
  swipe(main,d=>mark(current+d))
}
for(const [i,a] of thumbnails.entries()){
  a.onclick=e=>{
    if(!usable(e))return
    e.preventDefault()
    if(!main||i===current)showSlide(i)
    else mark(i)
  }
}
swipe(stage,d=>{if(!nav.hidden)showSlide(current+d)})
for(const b of all('[data-move]'))b.onclick=()=>showSlide(current+Number(b.dataset.move))
document.addEventListener('keydown',e=>{
  if(!['ArrowLeft','ArrowRight'].includes(e.key)||e.altKey||e.ctrlKey||e.metaKey||stage.classList.contains('enlarged'))return
  const d=e.key==='ArrowRight'?1:-1
  if(viewer.open&&!nav.hidden){e.preventDefault();showSlide(current+d)}
  else if(!viewer.open&&main){e.preventDefault();mark(current+d)}
})
zoom.onclick=()=>resizePhoto()
one('.close',viewer).onclick=()=>viewer.close()
viewer.addEventListener('click',e=>{if(e.target===viewer||e.target===stage)viewer.close()})
viewer.addEventListener('close',()=>{
  const video=one('video',stage)
  if(video){video.pause();video.removeAttribute('src');video.load()}
  stage.replaceChildren()
  stage.classList.remove('enlarged')
  nav.hidden=true
})
for(const a of all('[data-video],[data-image]')){
  a.onclick=e=>{
    if(!usable(e))return
    e.preventDefault()
    title.textContent=one('h3',a.closest('article')).textContent
    if(a.hasAttribute('data-image'))return showPhoto(a.href,one('img',a).alt,false)
    const player=document.createElement('video')
    const tall=a.hasAttribute('data-tall')
    viewer.classList.toggle('tall',tall)
    player.controls=true;player.playsInline=true
    player.style.aspectRatio=tall?'9/16':'16/9'
    player.style.width='100%'
    player.src=a.href
    zoom.hidden=true
    nav.hidden=true
    stage.replaceChildren(player)
    viewer.showModal()
    player.play().catch(()=>{})
  }
}
