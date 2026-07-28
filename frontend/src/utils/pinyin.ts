/**
 * 拼音标注工具 — 为低年级学生在 AI 输出中给生僻字/专业词标注拼音
 * 使用 ruby 标签： <ruby>字<rt>pīn yīn</rt></ruby>
 */

// 常见 AI/编程相关生字的拼音映射（小学低年级可能不认识的字）
const PINYIN_DICT: Record<string, string> = {
  '智': 'zhì',
  '能': 'néng',
  '算': 'suàn',
  '法': 'fǎ',
  '序': 'xù',
  '码': 'mǎ',
  '编': 'biān',
  '程': 'chéng',
  '数': 'shù',
  '据': 'jù',
  '储': 'chǔ',
  '存': 'cún',
  '输': 'shū',
  '入': 'rù',
  '机': 'jī',
  '器': 'qì',
  '人': 'rén',
  '脑': 'nǎo',
  '网': 'wǎng',
  '络': 'luò',
  '模': 'mó',
  '型': 'xíng',
  '训': 'xùn',
  '练': 'liàn',
  '习': 'xí',
  '认': 'rèn',
  '识': 'shí',
  '感': 'gǎn',
  '知': 'zhī',
  '语': 'yǔ',
  '音': 'yīn',
  '别': 'bié',
  '搜': 'sōu',
  '索': 'suǒ',
  '排': 'pái',
  '列': 'liè',
  '循': 'xún',
  '环': 'huán',
  '条': 'tiáo',
  '件': 'jiàn',
  '判': 'pàn',
  '断': 'duàn',
  '执': 'zhí',
  '行': 'xíng',
  '变': 'biàn',
  '量': 'liàng',
  '函': 'hán',
  '参': 'cān',
  '返': 'fǎn',
  '回': 'huí',
  '调': 'diào',
  '试': 'shì',
  '错': 'cuò',
  '误': 'wù',
  '优': 'yōu',
  '化': 'huà',
  '复': 'fù',
  '杂': 'zá',
  '简': 'jiǎn',
  '单': 'dān',
  '比': 'bǐ',
  '较': 'jiào',
  '分': 'fēn',
  '析': 'xī',
  '逻': 'luó',
  '辑': 'jí',
  '思': 'sī',
  '维': 'wéi',
  '问': 'wèn',
  '题': 'tí',
  '答': 'dá',
  '案': 'àn',
  '解': 'jiě',
  '释': 'shì',
  '理': 'lǐ',
  '概': 'gài',
  '念': 'niàn',
  '学': 'xué',
  '考': 'kǎo',
  '验': 'yàn',
  '创': 'chuàng',
  '建': 'jiàn',
  '删': 'shān',
  '除': 'chú',
  '修': 'xiū',
  '改': 'gǎi',
  '查': 'chá',
  '找': 'zhǎo',
  '添': 'tiān',
  '加': 'jiā',
  '减': 'jiǎn',
  '少': 'shǎo',
  '计': 'jì',
  '统': 'tǒng',
  '图': 'tú',
  '形': 'xíng',
  '像': 'xiàng',
  '素': 'sù',
  '屏': 'píng',
  '幕': 'mù',
  '显': 'xiǎn',
  '示': 'shì',
  '隐': 'yǐn',
  '藏': 'cáng',
  '连': 'lián',
  '接': 'jiē',
  '开': 'kāi',
  '关': 'guān',
  '闭': 'bì',
  '打': 'dǎ',
  '印': 'yìn',
  '读': 'dú',
  '写': 'xiě',
  '文': 'wén',
  '本': 'běn',
  '字': 'zì',
  '符': 'fú',
  '串': 'chuàn',
  '表': 'biǎo',
  '典': 'diǎn',
  '集': 'jí',
  '合': 'hé',
  '元': 'yuán',
  '组': 'zǔ',
}

/**
 * 为文本添加拼音标注（仅低年级使用）
 * 只标注 PINYIN_DICT 中的字，其他字保持原样
 * 注意：只处理纯文本部分，不处理 markdown 语法和代码块
 */
export function annotatePinyin(text: string, gradeLevel: string): string {
  if (gradeLevel !== 'primary_low') return text

  // 按行处理，跳过代码块（``` 包裹的部分）
  const lines = text.split('\n')
  let inCodeBlock = false
  const result: string[] = []

  for (const line of lines) {
    if (line.trim().startsWith('```')) {
      inCodeBlock = !inCodeBlock
      result.push(line)
      continue
    }
    if (inCodeBlock) {
      result.push(line)
      continue
    }

    // 处理行内代码（`code`）——不标注拼音
    const parts = line.split(/(`[^`]+`)/g)
    const processedParts = parts.map((part) => {
      if (part.startsWith('`') && part.endsWith('`')) {
        return part // 行内代码不标注
      }
      // 为普通文本中的生字标注拼音
      return annotateChars(part)
    })
    result.push(processedParts.join(''))
  }

  return result.join('\n')
}

/**
 * 为字符串中的生字添加 ruby 标注
 */
function annotateChars(text: string): string {
  let result = ''
  for (const char of text) {
    const pinyin = PINYIN_DICT[char]
    if (pinyin) {
      result += `<ruby>${char}<rt>${pinyin}</rt></ruby>`
    } else {
      result += char
    }
  }
  return result
}
