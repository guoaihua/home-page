import './style.css'
import { profile, projects } from './projects'

const el = <T extends HTMLElement = HTMLElement>(selector: string) =>
  document.querySelector<T>(selector)!
document.title = profile.name + ' · 作品集'
el('[data-description]').textContent = profile.description
const params = new URLSearchParams(location.search)
const styles = ['minimal', 'ink', 'orbit']
const intro = el('.intro')
const title = el('#title')
const variants = ['A · 极简', 'B · 错落', 'C · 星轨']
const picker = document.createElement('div')
picker.className = 'variants'
function switchStyle(i: number) {
  intro.dataset.style = styles[i]
  title.textContent = profile.verse
  if (i === 1) {
    title.replaceChildren()
    for (const line of profile.verse.replace(/。$/, '').split('，')) {
      const span = document.createElement('span')
      span.textContent = line
      title.append(span)
    }
  }
  Array.from(picker.children).forEach((button, index) =>
    button.setAttribute('aria-pressed', String(index === i)),
  )
}
if (params.has('compare')) {
  variants.forEach((name, i) => {
    const button = document.createElement('button')
    button.textContent = name
    button.onclick = () => switchStyle(i)
    picker.append(button)
  })
  el('.hero').append(picker)
}
const requested = styles.indexOf(params.get('style') ?? '')
switchStyle(requested < 0 ? 1 : requested)
el('.eyebrow').textContent = profile.tagline
el('#note').textContent = profile.about
el('#count').textContent = String(projects.length).padStart(2, '0')
el('#copyright').textContent =
  '© ' + new Date().getFullYear() + ' ' + profile.name
const gallery = el('#projects')
gallery.classList.toggle('single', projects.length === 1)
el('.switch').hidden = projects.length < 2
for (const project of projects) {
  const link = document.createElement('a')
  link.href = project.url
  link.target = '_blank'
  link.rel = 'noopener noreferrer'
  link.innerHTML = `<div class="image"><img alt="" width="729" height="377"></div>
    <div class="caption"><h3></h3><p></p><div class="tags"></div>
    <span class="repo">查看 GitHub 仓库 <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 19 19 5M6 5h13v13"/></svg></span>
    <svg class="arrow" aria-hidden="true" viewBox="0 0 24 24"><path d="M5 19 19 5M6 5h13v13"/></svg></div>
    <span class="sr-only">在新标签页打开</span>`
  link.querySelector('img')!.src = project.cover
  link.querySelector('h3')!.textContent = project.title
  link.querySelector('p')!.textContent = project.description
  link.querySelector('img')!.alt = project.alt
  for (const tag of project.tags) {
    const label = document.createElement('span')
    label.textContent = tag
    link.querySelector('.tags')!.append(label)
  }
  gallery.append(link)
}

const layouts = document.querySelectorAll<HTMLButtonElement>('.switch button')
layouts.forEach(
  (button, i) =>
    (button.onclick = () => {
      gallery.classList.toggle('list', i === 1)
      layouts.forEach((b) =>
        b.setAttribute('aria-pressed', String(b === button)),
      )
    }),
)

const dialog = el<HTMLDialogElement>('dialog')
el('#about').onclick = () => dialog.showModal()
dialog.onclick = (event) => {
  if (event.target !== dialog) return
  const rect = dialog.getBoundingClientRect()
  if (
    event.clientX < rect.left ||
    event.clientX > rect.right ||
    event.clientY < rect.top ||
    event.clientY > rect.bottom
  )
    dialog.close()
}
const links = document.querySelectorAll('nav a')
const works = el('#works')
function updateNav() {
  const atWorks =
    works.getBoundingClientRect().top < 130 ||
    (window.scrollY > 5 &&
      window.innerHeight + window.scrollY >=
        document.documentElement.scrollHeight - 2)
  links.forEach((a, i) => {
    if (i === Number(atWorks)) a.setAttribute('aria-current', 'location')
    else a.removeAttribute('aria-current')
  })
}
window.addEventListener('scroll', updateNav, { passive: true })
updateNav()

// 页面内容独立加载。WebGL 不可用时仍保留静态背景和作品链接。
const space = el('#space')
const motion = el<HTMLButtonElement>('#motion')
const reduced = matchMedia('(prefers-reduced-motion: reduce)')
async function initBackground() {
  if (reduced.matches) return
  try {
    const { createNetwork } = await import('./network')
    const network = createNetwork(space)
    if (!network) return
    motion.hidden = false
    const setPaused = (paused: boolean) => {
      network.pause(paused)
      motion.classList.toggle('paused', paused)
      motion.title = paused ? '播放动效' : '暂停动效'
      motion.setAttribute('aria-label', motion.title)
    }
    motion.onclick = () => setPaused(!motion.classList.contains('paused'))
    reduced.onchange = () => setPaused(reduced.matches)
    if (reduced.matches) setPaused(true)
  } catch (err) {
    console.warn('粒子背景已切换为静态模式', err)
  }
}
reduced.onchange = initBackground
void initBackground()
