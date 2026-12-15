import './style.css'
import { categories } from './catalog.js'
import {
  createIcons,
  Blocks,
  BookOpen,
  Lightbulb,
  Volume2,
  VolumeX,
  FolderOpen,
  Undo2,
  Redo2,
  Trash2,
  Save,
  Box,
  RotateCw,
  Eraser,
  Plus,
  Minus,
  Scan,
  Hand,
  Shapes,
  Palette,
  X,
  Check,
  PawPrint,
  Flower2,
  CarFront,
  Castle,
  Rocket,
  Star,
  ChevronLeft,
} from 'lucide'
import { colors, names, shapes, place, remove, cottage, starters, challenges } from './models.js'
import { render, preview } from './render.js'
const $ = (id) => document.getElementById(id),
  scene = $('scene'),
  dialog = document.querySelector('dialog'),
  article = dialog.querySelector('article')
const icons = () =>
  createIcons({
    icons: {
      Blocks,
      BookOpen,
      Lightbulb,
      Volume2,
      VolumeX,
      FolderOpen,
      Undo2,
      Redo2,
      Trash2,
      Save,
      Box,
      RotateCw,
      Eraser,
      Plus,
      Minus,
      Scan,
      Hand,
      Shapes,
      Palette,
      X,
      Check,
      PawPrint,
      Flower2,
      CarFront,
      Castle,
      Rocket,
      Star,
      ChevronLeft,
    },
  })
const ico = (n) => '<i data-lucide="' + n + '"></i>'
const listen = (id, f) => ($(id).onclick = f)
function read(key, fallback) {
  try {
    return JSON.parse(localStorage.getItem('park.' + key)) ?? fallback
  } catch {
    return fallback
  }
}
function store(key, value) {
  try {
    localStorage.setItem('park.' + key, JSON.stringify(value))
    return true
  } catch {
    toast('存储空间不足，作品没能保存')
    return false
  }
}
let parts = read('current', cottage),
  works = read('works', []),
  sound = read('sound', true)
let pick,
  tool = 'put',
  col = 0,
  shape = 2,
  rot = false,
  task = null,
  pointer = null,
  audio,
  toastTimer,
  frame
const undo = [],
  redo = [],
  defaults = { angle: 0.46, pitch: 0.5, zoom: 1, panX: 0, panY: 0 },
  view = { ...defaults }
function toast(message) {
  clearTimeout(toastTimer)
  $('toast').textContent = message
  $('toast').hidden = false
  toastTimer = setTimeout(() => ($('toast').hidden = true), 2000)
}
function play(notes = [570, 850]) {
  if (!sound || !window.AudioContext) return
  try {
    audio ??= new AudioContext()
    if (audio.state === 'suspended') audio.resume()
    notes.forEach((freq, i) => {
      let o = audio.createOscillator(),
        g = audio.createGain(),
        at = audio.currentTime + i * 0.083
      o.frequency.value = freq
      g.gain.setValueAtTime(0.07, at)
      g.gain.exponentialRampToValueAtTime(0.001, at + 0.15)
      o.connect(g)
      g.connect(audio.destination)
      o.start(at)
      o.stop(at + 0.16)
    })
  } catch {}
}
function say(text) {
  if (!sound || !window.speechSynthesis) return
  const speech = new SpeechSynthesisUtterance(text)
  speech.lang = 'zh-CN'
  speech.rate = 0.87
  speechSynthesis.cancel()
  speechSynthesis.speak(speech)
}
function updateSound() {
  $('sound').innerHTML = ico(sound ? 'volume-2' : 'volume-x')
  icons()
}
listen('sound', () => {
  sound = !sound
  store('sound', sound)
  updateSound()
  window.speechSynthesis?.cancel()
  play()
  toast(sound ? '声音已开启' : '声音已关闭')
})
let hoverPoint
function draw() {
  const lesson = task?.lesson
  const pos = hoverPoint
  hoverPoint = null
  if (pos && !lesson && !pointer) {
    const ghost = tool === 'put' ? [place(parts, pos.x, pos.z, shape, col, rot)] : []
    render(scene, parts, { ...view, ghost, hover: true, focus: tool === 'erase' ? pos.part : null })
    return
  }
  pick = render(scene, parts, { ...view, ghost: lesson?.steps[task.index]?.parts || [] })
  $('undo').disabled = task?.lesson ? !task.index : !undo.length
  $('redo').disabled = task?.lesson ? false : !redo.length
  $('plus').disabled = view.zoom >= 2.25
  $('minus').disabled = view.zoom <= 0.55
}
function schedule() {
  if (frame) return
  frame = requestAnimationFrame(() => {
    frame = null
    draw()
  })
}
new ResizeObserver(schedule).observe(scene)
if (!CSS.supports('height', '100dvh')) {
  const fit = () => (document.body.style.height = window.innerHeight + 'px')
  window.addEventListener('resize', fit)
  fit()
}
function commit(next) {
  undo.push(parts)
  if (undo.length > 80) undo.shift()
  parts = next
  redo.length = 0
  store('current', parts)
  draw()
}
function rewind(from, to) {
  if (!from.length) return
  to.push(parts)
  parts = from.pop()
  store('current', parts)
  draw()
  play([440])
}
listen('undo', () => (task?.lesson ? step(-1) : rewind(undo, redo)))
listen('redo', () => (task?.lesson ? step(1) : rewind(redo, undo)))
function zoom(factor) {
  const next = Math.max(0.55, Math.min(2.25, view.zoom * factor))
  const ratio = view.zoom > 1 ? Math.max(0, next - 1) / (view.zoom - 1) : 0
  view.panX *= Math.min(1, ratio)
  view.panY *= Math.min(1, ratio)
  view.zoom = next
  schedule()
}
listen('plus', () => zoom(1.17))
listen('minus', () => zoom(1 / 1.17))
function home() {
  Object.assign(view, defaults)
  draw()
}
listen('home', home)
scene.onwheel = (e) => {
  e.preventDefault()
  zoom(e.deltaY > 0 ? 0.92 : 1.087)
}
const putHint = navigator.maxTouchPoints ? '轻点放积木，单指旋转，双指缩放' : '拖动转视角，点击放积木'
$('hint').querySelector('span').textContent = putHint
function selectTool(next) {
  tool = next
  for (const id of ['put', 'erase']) $(id).classList.toggle('active', tool === id)
  $('hint').querySelector('span').textContent = next === 'put' ? putHint : '点一下，拆掉这块积木'
}
function toolbox() {
  $('shapes').innerHTML = shapes
    .map(([w, d, kind], i) => {
      let label = kind ? '圆形' : Math.min(w, d) + ' × ' + Math.max(w, d)
      let image = preview([place([], 6, 6, i, col, rot)], 200, 122, 0.58, 0.5)
      return (
        '<button class="' +
        (shape === i ? 'chosen' : '') +
        '" aria-pressed="' +
        (shape === i) +
        '"><img alt="" draggable="false" src="' +
        image +
        '">' +
        label +
        '</button>'
      )
    })
    .join('')
  $('colors').innerHTML = colors
    .map(
      (color, i) =>
        '<button style="--color:' +
        color +
        '" title="' +
        names[i] +
        '" aria-label="' +
        names[i] +
        '" aria-pressed="' +
        (i === col) +
        '" class="' +
        (i === col ? 'chosen' : '') +
        '">' +
        (i === col ? ico('check') : '') +
        '</button>',
    )
    .join('')
  icons()
}
function freeEdit() {
  if (task?.lesson) {
    toast('先跟着搭，点 × 可以自由拼搭')
    return false
  }
  return true
}
for (const id of ['colors', 'shapes'])
  listen(id, (e) => {
    const i = [...$(id).children].indexOf(e.target.closest('button'))
    if (i < 0 || !freeEdit()) return
    if (id === 'colors') col = i
    else {
      shape = i
      rot = false
    }
    selectTool('put')
    toolbox()
    play([500 + i * 45])
  })
listen('rotate', () => {
  if (!freeEdit()) return
  selectTool('put')
  if (shapes[shape][0] === shapes[shape][1]) return toast('选一块长积木，就能转方向啦')
  rot = !rot
  toolbox()
  play([660])
  toast(rot ? '积木竖过来啦' : '积木横过来啦')
})
for (const id of ['put', 'erase'])
  listen(id, () => {
    if (freeEdit()) {
      selectTool(id)
      play([520])
    }
  })
// Once a second finger touches the board, suppress taps until both fingers lift.
const contacts = new Map()
let pinch
function measure() {
  const [a, b] = contacts.values()
  return {
    distance: Math.max(1, Math.hypot(a.x - b.x, a.y - b.y)),
    x: (a.x + b.x) / 2,
    y: (a.y + b.y) / 2,
  }
}
function beginGesture() {
  if (contacts.size >= 2) pinch = { ...measure(), ...view }
  else pinch = null
}
scene.onpointerdown = (e) => {
  if (e.button !== 0) return
  scene.setPointerCapture(e.pointerId)
  contacts.set(e.pointerId, { x: e.clientX, y: e.clientY })
  if (contacts.size === 1) pointer = { id: e.pointerId, x: e.clientX, y: e.clientY, ...view }
  else {
    pointer = null
    beginGesture()
  }
}
const hit = (e) => {
  const rect = scene.getBoundingClientRect()
  return pick?.(e.clientX - rect.left, e.clientY - rect.top)
}
scene.onpointermove = (e) => {
  if (contacts.has(e.pointerId)) contacts.set(e.pointerId, { x: e.clientX, y: e.clientY })
  if (pinch) {
    const now = measure()
    const scale = Math.min(2.25, Math.max(0.55, (pinch.zoom * now.distance) / pinch.distance))
    // Keep the brick between the fingers in place while zooming.
    const rect = scene.getBoundingClientRect()
    const shift = (start, pos, center, offset, length) => {
      const limit = (Math.max(0, scale - 1) * length) / 2
      const target = pos - center - ((start - center - offset * length) * scale) / pinch.zoom
      return Math.max(-limit, Math.min(limit, target)) / length
    }
    view.panX = shift(pinch.x, now.x, rect.left + rect.width / 2, pinch.panX, rect.width)
    view.panY = shift(pinch.y, now.y, rect.top + rect.height / 2, pinch.panY, rect.height)
    view.zoom = scale
    schedule()
    return
  }
  if (!pointer) {
    if (e.pointerType === 'mouse' && !task?.lesson) {
      const pos = hit(e)
      scene.style.cursor = pos ? 'pointer' : 'grab'
      hoverPoint = pos
      schedule()
    }
    return
  }
  if (pointer.id !== e.pointerId) return
  const dx = e.clientX - pointer.x,
    dy = e.clientY - pointer.y
  if (Math.hypot(dx, dy) > (e.pointerType === 'touch' ? 10 : 6)) pointer.drag = true
  if (!pointer.drag) return
  view.angle = pointer.angle - dx * 0.011
  view.pitch = Math.max(0.23, Math.min(1.36, pointer.pitch + dy * 0.008))
  schedule()
}
scene.onpointerleave = () => {
  hoverPoint = null
  if (!pointer) schedule()
}
function release(e) {
  if (!contacts.delete(e.pointerId)) return
  if (pointer?.id === e.pointerId) pointer = null
  beginGesture()
}
scene.onlostpointercapture = scene.onpointercancel = release
scene.onpointerup = (e) => {
  const tapped = pointer?.id === e.pointerId && !pointer.drag
  release(e)
  if (!tapped) return

  if (task?.lesson) return step(1)
  const pos = hit(e)
  if (!pos) return
  if (tool === 'erase') {
    if (!pos.part) return toast('点一块想拆掉的积木')
    commit(remove(parts, pos.part))
    play([420, 290])
  } else {
    if (parts.length >= 500) return toast('底板满啦，保存作品再开一块吧')
    const p = place(parts, pos.x, pos.z, shape, col, rot)
    if (p.y >= 24) return toast('好高呀！试试往旁边搭')
    commit([...parts, p])
    play()
  }
}
function modal(title, html) {
  dialog.querySelector('h1').textContent = title
  article.innerHTML = html
  icons()
  if (!dialog.open) {
    if (dialog.showModal) dialog.showModal()
    else dialog.setAttribute('open', '')
  }
  dialog.scrollTop = 0
}
const close = () => (dialog.close ? dialog.close() : dialog.removeAttribute('open'))
listen('close', close)
dialog.onclick = (e) => {
  const r = dialog.getBoundingClientRect()
  if (
    e.target === dialog &&
    (e.clientY < r.top || e.clientY > r.bottom || e.clientX < r.left || e.clientX > r.right)
  )
    close()
}
function confirmBox(title, text, label, cb) {
  modal(
    title,
    '<p>' +
      text +
      '</p><div class="row"><button class="soft" id="no">再想想</button><button id="yes" class="primary">' +
      label +
      '</button></div>',
  )
  listen('yes', () => {
    close()
    cb()
  })
  listen('no', close)
}
function leaveTask() {
  window.speechSynthesis?.cancel()
  if (task?.lesson) parts = task.before
  task = null
  guide()
  draw()
}
function newBoard(next) {
  leaveTask()
  commit(next)
  home()
  selectTool('put')
}
listen('clear', () =>
  confirmBox('清空底板？', '想重新搭一个吗？清空后还可以撤销。', '清空底板', () => newBoard([])),
)
listen('free', () => {
  if (task) {
    leaveTask()
    home()
    return
  }
  modal(
    '自由拼搭',
    '<div class="row"><button class="primary" id="resume">接着搭</button><button class="soft" id="blank">空白底板</button><button class="soft" id="starter">红顶小屋</button></div>',
  )
  listen('resume', close)
  listen('blank', () => {
    close()
    newBoard([])
  })
  listen('starter', () => {
    close()
    newBoard(cottage)
  })
})
listen('save', () => {
  if (!parts.length) return toast('先搭几块积木吧')
  const work = {
    parts,
    name: '作品 ' + (works.reduce((m, a) => Math.max(m, a.id), 0) + 1),
    id: (works[0]?.id || 0) + 1,
  }
  if (store('works', [work, ...works])) {
    works.unshift(work)
    toast('已保存在这台设备的「我的作品」')
    play([523, 659, 784, 1047])
  }
})
function gallery() {
  modal(
    '我的作品',
    (works.length
      ? '<div class="grid">' +
        works
          .map(
            (a, i) =>
              '<button data-work="' +
              i +
              '"><img alt="" src="' +
              preview(a.parts) +
              '">' +
              a.name +
              '</button>',
          )
          .join('') +
        '</div>'
      : '<p>还没有作品，搭好后点「保存作品」吧！</p>') + '<p><small>作品保存在这个浏览器里</small></p>',
  )
  article.querySelectorAll('[data-work]').forEach(
    (el, i) =>
      (el.onclick = () => {
        const a = works[i]
        modal(
          a.name,
          '<img class="hero" src="' +
            preview(a.parts) +
            '" alt=""><div class="row"><button class="soft" id="delete">删除</button><button class="primary" id="open">接着搭</button></div>',
        )
        listen('open', () => {
          close()
          newBoard(a.parts)
        })
        listen('delete', () =>
          confirmBox('删除作品？', '删除后就找不回来了。', '确定删除', () => {
            const next = works.filter((o) => o !== a)
            if (store('works', next)) works = next
            gallery()
          }),
        )
      }),
  )
}
listen('gallery', gallery)
const thumbnails = new Map()
function thumb(model) {
  if (!thumbnails.has(model.parts)) thumbnails.set(model.parts, preview(model.parts))
  return thumbnails.get(model.parts)
}
const completed = new Set(read('completed', []))
const lastTopic = read('topic', '动物')
let topic = Math.max(
  0,
  categories.findIndex((c) => c.name === lastTopic),
)
function progress(model) {
  const value = read('step.' + model.name, 0)
  return Number.isInteger(value) && value > 0 && value < model.steps.length ? value : 0
}
function setStage(lesson, index) {
  parts = lesson.steps.slice(0, index).flatMap((step) => step.parts)
  store('step.' + lesson.name, index === lesson.steps.length ? 0 : index)
}
function chooseLessons(i = topic) {
  topic = i
  const category = categories[i]
  store('topic', category.name)
  const tabs = categories
    .map(
      ({ name, icon }, j) =>
        `<button data-topic="${j}" aria-pressed="${j === i}">${ico(icon)}${name}</button>`,
    )
    .join('')
  const cards = category.items
    .map((model, j) => {
      const done = completed.has(model.name),
        saved = progress(model)
      return `<button class="model" data-model="${j}">
       <span class="rank">${j + 1}</span>
       ${done ? '<span class="earned" aria-label="已完成">' + ico('star') + '</span>' : ''}
       <img alt="" src="${thumb(model)}">
       ${model.name}
       <small>${saved ? '已搭 ' + saved + '/' + model.steps.length + ' 步' : ['入门', '简单', '进阶', '高手', '挑战'][j] + ' · ' + model.steps.length + ' 步'}</small>
    </button>`
    })
    .join('')
  modal(
    '跟着搭',
    `<div class="topics">${tabs}</div>
    <div class="course-info"><span>从易到难</span><span>${ico('star')} 已完成 ${category.items.filter((m) => completed.has(m.name)).length} / ${category.items.length}</span></div>
    <div class="models">${cards}</div>`,
  )
  article.querySelectorAll('[data-topic]').forEach((button, j) => (button.onclick = () => chooseLessons(j)))
  article
    .querySelectorAll('[data-model]')
    .forEach((button, j) => (button.onclick = () => details(category.items[j])))
}
function details(lesson) {
  const saved = progress(lesson)
  modal(
    lesson.name,
    `<button class="soft back" id="back">${ico('chevron-left')}换一个</button>
  <img class="hero" alt="" src="${thumb(lesson)}">
  <div class="numbers">${lesson.steps.length} 步 · ${lesson.parts.length} 块积木</div>
  <p>${lesson.trick} <button id="listen" aria-label="听窍门" class="round">${ico('volume-2')}</button></p>
  <div class="row"><button class="soft" id="example">直接玩成品</button>${saved ? '<button class="soft" id="restart">从头搭</button>' : ''}<button class="primary" id="start">${saved ? '接着搭 · 第 ' + (saved + 1) + ' 步' : '一步步搭'}</button></div>`,
  )
  listen('back', () => chooseLessons())
  listen('listen', () => say(lesson.trick))
  listen('example', () => {
    close()
    newBoard(lesson.parts)
  })
  function begin(index) {
    close()
    leaveTask()
    task = { lesson, index, before: parts }
    setStage(lesson, index)
    guide()
    home()
    say('点一下半透明的积木。' + lesson.steps[index].text)
  }
  listen('start', () => begin(saved))
  if (saved) listen('restart', () => begin(0))
}
function chooseChallenge() {
  modal(
    '创意挑战',
    '<div class="grid">' +
      challenges
        .map(
          ([name, index]) =>
            `<button><img alt="" src="${thumb(starters[index])}">${name}<small>试一试</small></button>`,
        )
        .join('') +
      '</div>',
  )
  article.querySelectorAll('button').forEach(
    (button, i) =>
      (button.onclick = () => {
        const [name, index, text, ...tips] = challenges[i]
        modal(
          name,
          `<img class="hero" alt="" src="${thumb(starters[index])}"><p>${text}</p>
      <div class="row"><button id="listen" class="soft">${ico('volume-2')}听一听</button>
      <button id="start" class="primary">开始挑战</button></div>`,
        )
        listen('listen', () => say(text))
        listen('start', () => {
          close()
          newBoard(starters[index].parts)
          task = { tips, index: 0, name }
          guide()
          say(tips[0])
        })
      }),
  )
}
listen('learn', () => chooseLessons())
listen('ideas', chooseChallenge)

function guide() {
  const bar = $('guide')
  $('workspace').classList.toggle('guided', !!task)
  $('workspace').classList.toggle('lesson', !!task?.lesson)
  for (const id of ['learn', 'free', 'ideas'])
    $(id).classList.toggle('active', id === (task ? (task.lesson ? 'learn' : 'ideas') : 'free'))
  bar.hidden = !task
  if (!task) return
  const { lesson, tips, index } = task,
    items = lesson?.steps || tips,
    text = lesson ? items[index].text : items[index]
  bar.innerHTML =
    (lesson ? '<img alt="" src="' + preview(items[index].parts, 150, 110) + '">' : '') +
    '<button class="round" aria-label="朗读" id="speak">' +
    ico('volume-2') +
    '</button><span><small>' +
    (lesson ? lesson.name : task.name) +
    '　' +
    (index + 1) +
    ' / ' +
    items.length +
    '</small>' +
    text +
    '</span><button class="primary" id="next">' +
    (lesson ? '搭上去' : index === items.length - 1 ? '完成' : '下一步') +
    '</button><button class="round" id="exit" aria-label="退出">' +
    ico('x') +
    '</button>'
  icons()
  listen('speak', () => say(text))
  listen('next', () => step(1))
  listen('exit', leaveTask)
}
function step(dir) {
  const { lesson, tips } = task
  task.index = Math.max(0, task.index + dir)
  if (lesson) setStage(lesson, task.index)
  if (task.index === (lesson?.steps || tips).length) {
    const finished = parts
    leaveTask()
    if (lesson) {
      commit(finished)
      completed.add(lesson.name)
      store('completed', [...completed])
    }
    const group = categories.find((c) => c.items.includes(lesson))
    const nextLesson = group?.items[group.items.indexOf(lesson) + 1]
    selectTool('put')
    play([523, 659, 784, 1047])
    const praise = lesson ? lesson.tip : '试着换几种颜色，看看还有什么新发现。'
    modal(
      '搭好啦！',
      '<img alt="" class="hero" src="' +
        preview(parts) +
        '"><p>' +
        praise +
        '</p><div class="row">' +
        (lesson
          ? '<button class="soft" id="another">' +
            (nextLesson ? '下一关 · ' + nextLesson.name : '再选一个') +
            '</button>'
          : '') +
        '<button id="continue" class="primary">继续创作</button></div>',
    )
    listen('continue', close)
    if (lesson)
      listen('another', () => {
        if (nextLesson) {
          topic = categories.indexOf(group)
          details(nextLesson)
        } else chooseLessons(categories.indexOf(group))
      })
    say('搭好啦！' + praise)
    return
  }
  play()
  guide()
  draw()
  say(lesson ? lesson.steps[task.index].text : tips[task.index])
}
toolbox()
updateSound()
draw()
