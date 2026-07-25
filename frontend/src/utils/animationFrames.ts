/**
 * [G-04 动画差异化] 每个算法的独立帧构建器与帧类型。
 * - 帧由算法原理驱动，确保前端渲染"形态即原理"，避免所有算法套同一套柱状图。
 * - buildVizFrames 依据动画 id -> viz 注册表返回强类型的 VizFrames 联合。
 */
import type { NetStructure } from '@/components/animation/NeuralNetworkViz'

/* ----------------------------- 帧类型 ----------------------------- */
export interface SortBarFrame {
  data: number[]
  comparing?: number[]
  swapping?: number[]
  sorted?: number[]
  pointers?: { idx: number; tone: 'scan' | 'min' | 'pivot' }[]
  range?: { left: number; right: number } | null
  divider?: number | null
  lifted?: number | null
  indent?: number
  label?: string
}
export interface HeapFrame {
  data: number[]
  comparing?: [number, number] | null
  swapping?: [number, number] | null
  sorted?: number[]
  label?: string
}
export interface LinearFrame {
  cursor: number
  checked: number[]
  found: boolean | null
}
export interface BinaryFrame {
  data: number[]
  range: { left: number; right: number }
  mid: number
  found: boolean | null
  checked: number[]
}
export interface NeuralFrame {
  highlight: { layer: number; index: number } | null
}
export interface MLFrame {
  epoch: number
  loss: number
  phase: string
}
export interface DataFlowFrame {
  stage: number
}
export interface CNNFrame {
  layer: number
  kernel?: { r: number; c: number } | null
}
export interface RNNFrame {
  step: number
  gradientOk: boolean
}
export interface DTreeFrame {
  activePath: number[]
}
export interface KMeansFrame {
  iteration: number
  centroids: { x: number; y: number; cluster: number }[]
  points: { x: number; y: number; cluster: number }[]
}

export type VizType =
  | 'bubble'
  | 'selection'
  | 'insertion'
  | 'quick'
  | 'merge'
  | 'heap'
  | 'linear'
  | 'binary'
  | 'neural-network'
  | 'ml-training'
  | 'data-flow'
  | 'cnn'
  | 'rnn'
  | 'decision-tree'
  | 'kmeans'

export const VIZ_BY_ID: Record<string, VizType> = {
  'bubble-sort': 'bubble',
  'selection-sort': 'selection',
  'insertion-sort': 'insertion',
  'quick-sort': 'quick',
  'merge-sort': 'merge',
  'heap-sort': 'heap',
  'linear-search': 'linear',
  'binary-search': 'binary',
  'neural-network': 'neural-network',
  'ml-training': 'ml-training',
  'data-flow': 'data-flow',
  'cnn': 'cnn',
  'rnn': 'rnn',
  'decision-tree': 'decision-tree',
  'kmeans': 'kmeans',
}

/* 概念算法示例数据（用于驱动可视化，不伪造真实训练/聚类结果） */
export const CNN_LAYERS = [
  { name: '输入图像', r: 4, c: 4, tone: 'input' as const },
  { name: '卷积层', r: 3, c: 3, tone: 'conv' as const },
  { name: '池化层', r: 2, c: 2, tone: 'pool' as const },
  { name: '卷积层', r: 2, c: 2, tone: 'conv' as const },
  { name: '全连接', r: 1, c: 2, tone: 'fc' as const },
]
export const DECISION_TREE = {
  nodes: [
    { id: 0, label: '下雨?', x: 0.5, y: 0.1, children: [1, 2] },
    { id: 1, label: '带伞?', x: 0.28, y: 0.5, children: [3, 4] },
    { id: 2, label: '去散步', x: 0.78, y: 0.5, children: [] },
    { id: 3, label: '坐公交', x: 0.16, y: 0.9, children: [] },
    { id: 4, label: '骑车', x: 0.42, y: 0.9, children: [] },
  ],
}

/* ----------------------------- 排序：冒泡 ----------------------------- */
function buildBubble(initial: number[]): SortBarFrame[] {
  const a = [...initial]
  const n = a.length
  const sorted = new Set<number>()
  const frames: SortBarFrame[] = [
    { data: [...a], sorted: [], comparing: [], swapping: [], label: '初始数组' },
  ]
  for (let i = 0; i < n - 1; i++) {
    for (let j = 0; j < n - 1 - i; j++) {
      frames.push({ data: [...a], comparing: [j, j + 1], swapping: [], sorted: [...sorted] })
      if (a[j] > a[j + 1]) {
        frames.push({ data: [...a], comparing: [], swapping: [j, j + 1], sorted: [...sorted] })
        ;[a[j], a[j + 1]] = [a[j + 1], a[j]]
      }
    }
    sorted.add(n - 1 - i)
  }
  sorted.add(0)
  frames.push({ data: [...a], comparing: [], swapping: [], sorted: [...sorted], label: '排序完成' })
  return frames
}

/* ----------------------------- 排序：选择 ----------------------------- */
function buildSelection(initial: number[]): SortBarFrame[] {
  const a = [...initial]
  const n = a.length
  const sorted = new Set<number>()
  const frames: SortBarFrame[] = [
    { data: [...a], sorted: [], comparing: [], swapping: [], pointers: [], label: '初始数组' },
  ]
  for (let i = 0; i < n - 1; i++) {
    let minIdx = i
    frames.push({
      data: [...a],
      sorted: [...sorted],
      pointers: [{ idx: i, tone: 'scan' }, { idx: minIdx, tone: 'min' }],
      label: `第 ${i + 1} 轮：扫描找最小值`,
    })
    for (let j = i + 1; j < n; j++) {
      frames.push({
        data: [...a],
        sorted: [...sorted],
        pointers: [{ idx: j, tone: 'scan' }, { idx: minIdx, tone: 'min' }],
        comparing: [j, minIdx],
      })
      if (a[j] < a[minIdx]) minIdx = j
    }
    if (minIdx !== i) {
      frames.push({
        data: [...a],
        sorted: [...sorted],
        pointers: [{ idx: i, tone: 'scan' }, { idx: minIdx, tone: 'min' }],
        swapping: [i, minIdx],
        label: `交换最小值到位置 ${i}`,
      })
      ;[a[i], a[minIdx]] = [a[minIdx], a[i]]
    }
    sorted.add(i)
  }
  sorted.add(n - 1)
  frames.push({ data: [...a], sorted: [...sorted], pointers: [], label: '排序完成' })
  return frames
}

/* ----------------------------- 排序：插入 ----------------------------- */
function buildInsertion(initial: number[]): SortBarFrame[] {
  const a = [...initial]
  const n = a.length
  const sorted = new Set<number>([0])
  const frames: SortBarFrame[] = [
    { data: [...a], sorted: [...sorted], label: '初始：首元素已有序' },
  ]
  for (let i = 1; i < n; i++) {
    const key = a[i]
    let j = i - 1
    frames.push({
      data: [...a],
      sorted: [...sorted],
      lifted: i,
      comparing: [i],
      label: `取出 a[${i}]=${key} 向前插入`,
    })
    while (j >= 0 && a[j] > key) {
      frames.push({
        data: [...a],
        sorted: [...sorted],
        lifted: j + 1,
        comparing: [j],
        label: `a[${j}]=${a[j]} > ${key}，右移`,
      })
      a[j + 1] = a[j]
      j--
    }
    a[j + 1] = key
    frames.push({ data: [...a], sorted: [...sorted], label: `插入到位置 ${j + 1}` })
    for (let k = 0; k <= i; k++) sorted.add(k)
  }
  frames.push({ data: [...a], sorted: [...sorted], label: '排序完成' })
  return frames
}

/* ----------------------------- 排序：快排 ----------------------------- */
function buildQuick(initial: number[]): SortBarFrame[] {
  const a = [...initial]
  const n = a.length
  const frames: SortBarFrame[] = []
  const sorted = new Set<number>()
  const swap = (i: number, j: number) => {
    const t = a[i]
    a[i] = a[j]
    a[j] = t
  }
  const qs = (lo: number, hi: number, depth: number) => {
    if (lo > hi) return
    if (lo === hi) {
      sorted.add(lo)
      frames.push({
        data: [...a],
        sorted: [...sorted],
        range: { left: lo, right: hi },
        indent: depth,
        label: `单元素 ${a[lo]} 归位`,
      })
      return
    }
    const pivot = hi
    frames.push({
      data: [...a],
      sorted: [...sorted],
      pointers: [{ idx: pivot, tone: 'pivot' }],
      range: { left: lo, right: hi },
      indent: depth,
      label: `选基准 a[${hi}]=${a[hi]}`,
    })
    let i = lo - 1
    for (let j = lo; j < hi; j++) {
      frames.push({
        data: [...a],
        sorted: [...sorted],
        pointers: [{ idx: pivot, tone: 'pivot' }],
        range: { left: lo, right: hi },
        indent: depth,
        comparing: [j],
      })
      if (a[j] < a[pivot]) {
        i++
        if (i !== j) {
          frames.push({
            data: [...a],
            sorted: [...sorted],
            pointers: [{ idx: pivot, tone: 'pivot' }],
            range: { left: lo, right: hi },
            indent: depth,
            swapping: [i, j],
          })
          swap(i, j)
        }
      }
    }
    frames.push({
      data: [...a],
      sorted: [...sorted],
      pointers: [{ idx: pivot, tone: 'pivot' }],
      range: { left: lo, right: hi },
      indent: depth,
      swapping: [i + 1, hi],
    })
    swap(i + 1, hi)
    sorted.add(i + 1)
    frames.push({
      data: [...a],
      sorted: [...sorted],
      range: { left: lo, right: hi },
      indent: depth,
      divider: i + 1,
      label: `基准 ${a[i + 1]} 就位，划分左右`,
    })
    qs(lo, i, depth + 1)
    qs(i + 2, hi, depth + 1)
  }
  qs(0, n - 1, 0)
  for (let k = 0; k < n; k++) sorted.add(k)
  frames.push({ data: [...a], sorted: [...sorted], label: '排序完成' })
  return frames
}

/* ----------------------------- 排序：归并 ----------------------------- */
function buildMerge(initial: number[]): SortBarFrame[] {
  const a = [...initial]
  const n = a.length
  const frames: SortBarFrame[] = []
  const sorted = new Set<number>()
  const tmp = [...a]
  const merge = (lo: number, mid: number, hi: number) => {
    frames.push({ data: [...a], range: { left: lo, right: hi }, divider: mid, label: `归并 [${lo}..${hi}]` })
    for (let k = lo; k <= hi; k++) tmp[k] = a[k]
    let i = lo
    let j = mid + 1
    for (let k = lo; k <= hi; k++) {
      if (i > mid) a[k] = tmp[j++]
      else if (j > hi) a[k] = tmp[i++]
      else if (tmp[i] <= tmp[j]) a[k] = tmp[i++]
      else a[k] = tmp[j++]
      frames.push({
        data: [...a],
        range: { left: lo, right: hi },
        divider: mid,
        comparing: [k],
        label: `归并 [${lo}..${hi}]：写入位置 ${k}`,
      })
    }
  }
  const sort = (lo: number, hi: number) => {
    if (lo >= hi) return
    const mid = Math.floor((lo + hi) / 2)
    sort(lo, mid)
    sort(mid + 1, hi)
    merge(lo, mid, hi)
  }
  sort(0, n - 1, 0)
  for (let k = 0; k < n; k++) sorted.add(k)
  frames.push({ data: [...a], sorted: [...sorted], label: '排序完成' })
  return frames
}

/* ----------------------------- 排序：堆 ----------------------------- */
function buildHeap(initial: number[]): HeapFrame[] {
  const a = [...initial]
  const n = a.length
  const frames: HeapFrame[] = []
  const sorted = new Set<number>()
  const swap = (i: number, j: number) => {
    const t = a[i]
    a[i] = a[j]
    a[j] = t
  }
  const heapify = (size: number, root: number) => {
    let largest = root
    const l = 2 * root + 1
    const r = 2 * root + 2
    if (l < size) {
      frames.push({ data: [...a], comparing: [largest, l], sorted: [...sorted] })
      if (a[l] > a[largest]) largest = l
    }
    if (r < size) {
      frames.push({ data: [...a], comparing: [largest, r], sorted: [...sorted] })
      if (a[r] > a[largest]) largest = r
    }
    if (largest !== root) {
      frames.push({ data: [...a], swapping: [root, largest], sorted: [...sorted] })
      swap(root, largest)
      heapify(size, largest)
    }
  }
  frames.push({ data: [...a], sorted: [...sorted], label: '构建大顶堆' })
  for (let i = Math.floor(n / 2) - 1; i >= 0; i--) heapify(n, i)
  frames.push({ data: [...a], sorted: [...sorted], label: '堆构建完成' })
  for (let i = n - 1; i > 0; i--) {
    frames.push({ data: [...a], swapping: [0, i], sorted: [...sorted] })
    swap(0, i)
    sorted.add(i)
    frames.push({ data: [...a], sorted: [...sorted], label: `取出堆顶 ${a[i]} 放到末尾` })
    heapify(i, 0)
  }
  sorted.add(0)
  frames.push({ data: [...a], sorted: [...sorted], label: '排序完成' })
  return frames
}

/* ----------------------------- 查找：顺序 ----------------------------- */
function buildLinear(data: number[], target: number): LinearFrame[] {
  const frames: LinearFrame[] = []
  for (let i = 0; i < data.length; i++) {
    const found = data[i] === target
    frames.push({
      cursor: i,
      checked: Array.from({ length: i }, (_, k) => k),
      found: found ? true : null,
    })
    if (found) return frames
  }
  frames.push({
    cursor: -1,
    checked: Array.from({ length: data.length }, (_, k) => k),
    found: false,
  })
  return frames
}

/* ----------------------------- 查找：二分 ----------------------------- */
function buildBinary(data: number[], target: number): BinaryFrame[] {
  const arr = [...data].sort((x, y) => x - y)
  const frames: BinaryFrame[] = []
  let lo = 0
  let hi = arr.length - 1
  let foundIdx = -1
  while (lo <= hi) {
    const mid = Math.floor((lo + hi) / 2)
    frames.push({ data: arr, range: { left: lo, right: hi }, mid, found: null, checked: [] })
    if (arr[mid] === target) {
      foundIdx = mid
      frames.push({ data: arr, range: { left: mid, right: mid }, mid, found: true, checked: [] })
      break
    }
    if (arr[mid] < target) lo = mid + 1
    else hi = mid - 1
  }
  if (foundIdx < 0) frames.push({ data: arr, range: { left: 0, right: arr.length - 1 }, mid: -1, found: false, checked: [] })
  return frames
}

/* ----------------------------- 神经网络（沿用原结构高亮） ----------------------------- */
function buildNeural(structure: NetStructure): NeuralFrame[] {
  const layers = [structure.input_nodes, ...structure.hidden_layers, structure.output_nodes]
  const frames: NeuralFrame[] = []
  for (let l = 0; l < layers.length; l++) {
    for (let idx = 0; idx < layers[l]; idx++) {
      frames.push({ highlight: { layer: l, index: idx } })
    }
  }
  return frames
}

/* ----------------------------- 概念：模型训练（损失曲线） ----------------------------- */
function buildMLTraining(): MLFrame[] {
  const frames: MLFrame[] = []
  const epochs = 12
  for (let e = 1; e <= epochs; e++) {
    const loss = 0.2 + 2.2 * Math.exp(-e / 3)
    const phase = e === epochs ? '收敛' : loss > 1.2 ? '高损失' : '损失下降'
    frames.push({ epoch: e, loss: Number(loss.toFixed(3)), phase })
  }
  return frames
}

/* ----------------------------- 概念：数据流（流水线） ----------------------------- */
function buildDataFlow(): DataFlowFrame[] {
  const stages = ['数据采集', '数据预处理', '特征提取', '模型推理', '结果输出']
  return stages.map((_, i) => ({ stage: i }))
}

/* ----------------------------- 概念：CNN（卷积层堆叠+滑窗） ----------------------------- */
function buildCNN(): CNNFrame[] {
  const frames: CNNFrame[] = []
  for (let r = 0; r < 3; r++) {
    for (let c = 0; c < 3; c++) frames.push({ layer: 0, kernel: { r, c } })
  }
  for (let l = 1; l < CNN_LAYERS.length; l++) frames.push({ layer: l })
  return frames
}

/* ----------------------------- 概念：RNN（时间步时间线） ----------------------------- */
function buildRNN(): RNNFrame[] {
  const frames: RNNFrame[] = []
  for (let t = 0; t < 6; t++) frames.push({ step: t, gradientOk: t <= 3 })
  return frames
}

/* ----------------------------- 概念：决策树（路径高亮） ----------------------------- */
function buildDecisionTree(): DTreeFrame[] {
  return [{ activePath: [0] }, { activePath: [0, 1] }, { activePath: [0, 1, 3] }]
}

/* ----------------------------- 概念：K-Means（真实聚类模拟） ----------------------------- */
function buildKMeans(): KMeansFrame[] {
  const points0 = [
    [20, 30], [25, 35], [30, 25], [22, 40],
    [70, 75], [75, 70], [80, 80], [72, 82],
    [50, 20], [55, 25], [48, 18], [52, 28],
  ]
  const centroids0 = [
    { x: 24, y: 32, cluster: 0 },
    { x: 74, y: 77, cluster: 1 },
    { x: 51, y: 22, cluster: 2 },
  ]
  const points = points0.map((p) => ({ x: p[0], y: p[1], cluster: 0 }))
  const centroids = centroids0.map((c) => ({ ...c }))
  const frames: KMeansFrame[] = []
  const push = (iter: number) => {
    frames.push({
      iteration: iter,
      centroids: centroids.map((c) => ({ ...c })),
      points: points.map((p) => ({ ...p })),
    })
  }
  push(0)
  for (let iter = 1; iter <= 5; iter++) {
    points.forEach((p) => {
      let best = 0
      let bestD = Infinity
      centroids.forEach((c, ci) => {
        const d = (c.x - p.x) ** 2 + (c.y - p.y) ** 2
        if (d < bestD) {
          bestD = d
          best = ci
        }
      })
      p.cluster = best
    })
    centroids.forEach((c, ci) => {
      const members = points.filter((p) => p.cluster === ci)
      if (members.length) {
        c.x = members.reduce((s, p) => s + p.x, 0) / members.length
        c.y = members.reduce((s, p) => s + p.y, 0) / members.length
      }
    })
    push(iter)
  }
  return frames
}

/* ----------------------------- 统一构建入口 ----------------------------- */
export interface AnimationDetailLike {
  id: string
  data?: number[]
  target?: number
  structure?: NetStructure
}

export type VizFrames =
  | { viz: 'bubble'; frames: SortBarFrame[] }
  | { viz: 'selection'; frames: SortBarFrame[] }
  | { viz: 'insertion'; frames: SortBarFrame[] }
  | { viz: 'quick'; frames: SortBarFrame[] }
  | { viz: 'merge'; frames: SortBarFrame[] }
  | { viz: 'heap'; frames: HeapFrame[] }
  | { viz: 'linear'; frames: LinearFrame[] }
  | { viz: 'binary'; frames: BinaryFrame[] }
  | { viz: 'neural-network'; frames: NeuralFrame[] }
  | { viz: 'ml-training'; frames: MLFrame[] }
  | { viz: 'data-flow'; frames: DataFlowFrame[] }
  | { viz: 'cnn'; frames: CNNFrame[] }
  | { viz: 'rnn'; frames: RNNFrame[] }
  | { viz: 'decision-tree'; frames: DTreeFrame[] }
  | { viz: 'kmeans'; frames: KMeansFrame[] }

export function buildVizFrames(detail: AnimationDetailLike): VizFrames {
  const viz = VIZ_BY_ID[detail.id] ?? 'bubble'
  switch (viz) {
    case 'bubble':
      return { viz, frames: buildBubble(detail.data ?? []) }
    case 'selection':
      return { viz, frames: buildSelection(detail.data ?? []) }
    case 'insertion':
      return { viz, frames: buildInsertion(detail.data ?? []) }
    case 'quick':
      return { viz, frames: buildQuick(detail.data ?? []) }
    case 'merge':
      return { viz, frames: buildMerge(detail.data ?? []) }
    case 'heap':
      return { viz, frames: buildHeap(detail.data ?? []) }
    case 'linear':
      return { viz, frames: buildLinear(detail.data ?? [], detail.target ?? 0) }
    case 'binary':
      return { viz, frames: buildBinary(detail.data ?? [], detail.target ?? 0) }
    case 'neural-network':
      return { viz, frames: buildNeural(detail.structure ?? { input_nodes: 3, hidden_layers: [4], output_nodes: 2 }) }
    case 'ml-training':
      return { viz, frames: buildMLTraining() }
    case 'data-flow':
      return { viz, frames: buildDataFlow() }
    case 'cnn':
      return { viz, frames: buildCNN() }
    case 'rnn':
      return { viz, frames: buildRNN() }
    case 'decision-tree':
      return { viz, frames: buildDecisionTree() }
    case 'kmeans':
      return { viz, frames: buildKMeans() }
  }
}
