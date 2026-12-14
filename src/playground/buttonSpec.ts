import fleurDeLisSvg from '../assets/icons/fleur-de-lis.svg?raw'

export type CornerStyle = 'round' | 'chamfer' | 'notch' | 'step'
export type CornerPattern = 'all' | 'diag-tl-br' | 'diag-tr-bl' | 'top-only'
export type EdgeNotchMode = 'none' | 'lr' | 'all' | 'asymmetric'
export type TailMode = 'none' | 'bottom-triangle' | 'bottom-diamond' | 'lr-diamond'
export type FillMode = 'solid' | 'gradient' | 'twotone-curve' | 'fade-x' | 'fade-y'
export type GradientDirection = 'vertical' | 'horizontal' | 'diagonal'
export type TextureMode = 'none' | 'paper' | 'stripes' | 'dots' | 'image'
export type TextureBlendMode = 'normal' | 'multiply' | 'overlay' | 'soft-light'
export type OrnamentMode = 'none' | 'arabesque' | 'arrow' | 'rivet' | 'bracket'
export type PreviewStateMode = 'interactive' | 'normal' | 'hover' | 'pressed' | 'disabled' | 'selected'
export type DisabledStyleMode = 'fade' | 'solid-gray'
export type EasingMode = 'standard' | 'bouncy' | 'snappy'
export type FontStyleMode = 'sans' | 'serif' | 'mono' | 'pixel'

export const BUILTIN_SVG_ICONS: { id: string; name: string; svg: string }[] = [
  {
    id: 'fleur-de-lis',
    name: 'ユリの紋章 (Target.svg)',
    svg: fleurDeLisSvg,
  },
  {
    id: 'star-crest',
    name: '四芒星',
    svg: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><path fill="currentColor" d="M50 4 L62 38 L96 50 L62 62 L50 96 L38 62 L4 50 L38 38 Z"/></svg>',
  },
  {
    id: 'sword-crest',
    name: '剣シンボル',
    svg: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><path fill="currentColor" d="M78 12 L88 22 L44 66 L54 76 L46 84 L32 70 L20 82 L14 76 L26 64 L12 50 L20 42 L30 52 Z"/></svg>',
  },
]

export interface CrossSlotsSpec {
  topTab: boolean
  topTabText: string
  closeBtn: boolean
  bottomBadge: boolean
  bottomBadgeText: string
  bottomRightBadge: boolean
  bottomRightBadgeIcon: 'video' | 'star' | 'lock'
}

export interface ButtonSpec {
  // 基本・テキスト
  width: number
  height: number
  label: string
  fontSize: number
  fontStyle: FontStyleMode
  fontWeight: 400 | 500 | 700
  textColor: string
  textStrokeWidth: number
  textStrokeColor: string

  // シルエット
  cornerStyle: CornerStyle
  cornerPattern: CornerPattern
  cornerSize: number
  cornerSizeAlt: number
  edgeNotch: EdgeNotchMode
  edgeNotchRadius: number
  tail: TailMode
  tailSize: number
  skewX: number
  pixelSize: number

  // 塗り・透過・テクスチャ
  fillMode: FillMode
  gradientDirection: GradientDirection
  bgColor: string
  bgColor2: string
  bgColor3: string
  radialHighlight: boolean
  bgOpacity: number
  texture: TextureMode
  textureImage: string
  textureScale: number
  textureOpacity: number
  textureBlend: TextureBlendMode
  paperTile: number
  paperGrainStd: number
  paperGrainWeight: number
  paperGrainScaleX: number
  paperMottleScaleX: number
  paperSeed: number

  // 装飾アイコン
  iconEnabled: boolean
  iconSvg: string
  iconPosition: 'left' | 'right'
  iconSize: number
  iconGap: number
  iconColor: string
  rightChevron: boolean
  rightChevronColor: string

  // 枠線・立体感・影
  outerWidth: number
  outerColor: string
  outerColor2: string
  outerGradientDirection: GradientDirection
  outerBottomExtra: number
  bevelLighting: boolean
  innerGlow: boolean
  glossHighlight: boolean
  glossPosition: 'tl' | 'tr'
  innerWidth: number
  innerOffset: number
  innerColor: string
  innerColor2: string
  innerGradientDirection: GradientDirection
  shadowOffsetX: number
  shadowHeight: number
  shadowBlur: number
  shadowOpacity: number
  shadowColor: string

  // オーナメント・はみ出し
  cornerOrnament: OrnamentMode
  ornamentSize: number
  ornamentOffset: number
  ornamentColor: string
  edgeDiamond: boolean
  crossSlots: CrossSlotsSpec

  // アニメーション・状態・SE
  previewState: PreviewStateMode
  disabledStyle: DisabledStyleMode
  hoverScale: number
  hoverLift: number
  hoverGlow: boolean
  pressSink: number
  pressScale: number
  easing: EasingMode
  sheenSweep: boolean
  disabledShake: boolean
  soundEnabled: boolean
}

export const DEFAULT_BUTTON_SPEC: ButtonSpec = {
  width: 240,
  height: 76,
  label: '決定する',
  fontSize: 18,
  fontStyle: 'serif',
  fontWeight: 500,
  textColor: '#503210',
  textStrokeWidth: 0,
  textStrokeColor: '#000000',

  cornerStyle: 'chamfer',
  cornerPattern: 'all',
  cornerSize: 14,
  cornerSizeAlt: 3,
  edgeNotch: 'none',
  edgeNotchRadius: 12,
  tail: 'none',
  tailSize: 12,
  skewX: 0,
  pixelSize: 0,

  fillMode: 'solid',
  gradientDirection: 'vertical',
  bgColor: '#fcf9f0',
  bgColor2: '#f0e6d0',
  bgColor3: '',
  radialHighlight: false,
  bgOpacity: 1,
  texture: 'paper',
  textureImage: '',
  textureScale: 64,
  textureOpacity: 0.35,
  textureBlend: 'multiply',
  paperTile: 256,
  paperGrainStd: 1,
  paperGrainWeight: 0.45,
  paperGrainScaleX: 0.5,
  paperMottleScaleX: 0.02,
  paperSeed: 3,

  iconEnabled: false,
  iconSvg: fleurDeLisSvg,
  iconPosition: 'left',
  iconSize: 22,
  iconGap: 8,
  iconColor: '#a62917',
  rightChevron: false,
  rightChevronColor: '#7a8799',

  outerWidth: 4,
  outerColor: '#503210',
  outerColor2: '',
  outerGradientDirection: 'vertical',
  outerBottomExtra: 0,
  bevelLighting: true,
  innerGlow: false,
  glossHighlight: false,
  glossPosition: 'tl',
  innerWidth: 1.5,
  innerOffset: 7,
  innerColor: '#a67b48',
  innerColor2: '',
  innerGradientDirection: 'diagonal',
  shadowOffsetX: 0,
  shadowHeight: 5,
  shadowBlur: 6,
  shadowOpacity: 0.55,
  shadowColor: '#1f1206',

  cornerOrnament: 'none',
  ornamentSize: 28,
  ornamentOffset: 4,
  ornamentColor: '#b88948',
  edgeDiamond: false,
  crossSlots: {
    topTab: false,
    topTabText: 'タブ',
    closeBtn: false,
    bottomBadge: false,
    bottomBadgeText: '決定ボタン',
    bottomRightBadge: false,
    bottomRightBadgeIcon: 'video',
  },

  previewState: 'interactive',
  disabledStyle: 'fade',
  hoverScale: 1.04,
  hoverLift: 3,
  hoverGlow: true,
  pressSink: 4,
  pressScale: 0.96,
  easing: 'bouncy',
  sheenSweep: true,
  disabledShake: true,
  soundEnabled: true,
}

export type PresetTier = 'featured' | 'prototype'

export interface ButtonPreset {
  id: string
  name: string
  tier: PresetTier
  category: string
  description: string
  spec: Partial<ButtonSpec>
}

export function resolvePresetSpec(preset: ButtonPreset): ButtonSpec {
  return structuredClone({
    ...DEFAULT_BUTTON_SPEC,
    ...preset.spec,
    crossSlots: {
      ...DEFAULT_BUTTON_SPEC.crossSlots,
      ...(preset.spec.crossSlots ?? {}),
    },
  })
}

export const BUTTON_PRESETS: ButtonPreset[] = [
  {
    id: 'crest-challenge',
    name: '紋章付き挑戦ボタン',
    tier: 'featured',
    category: 'はみ出し',
    description: 'ユリの紋章SVGアイコン＋円弧切り欠き＋赤枠のクラシックボタン',
    spec: {
      ...DEFAULT_BUTTON_SPEC,
      width: 246,
      height: 70,
      label: '挑戦する',
      fontSize: 19,
      fontStyle: 'serif',
      textColor: '#2d241c',
      cornerStyle: 'notch',
      cornerSize: 12,
      fillMode: 'solid',
      bgColor: '#fcf9f0',
      bgColor2: '#ede9df',
      texture: 'paper',
      outerWidth: 3.5,
      outerColor: '#a62917',
      bevelLighting: false,
      innerWidth: 0.8,
      innerOffset: 5,
      innerColor: '#d9cfc0',
      shadowHeight: 4,
      shadowBlur: 0,
      shadowColor: '#69190e',
      iconEnabled: true,
      iconSvg: fleurDeLisSvg,
      iconPosition: 'left',
      iconSize: 22,
      iconGap: 10,
      iconColor: '#a62917',
  rightChevron: false,
  rightChevronColor: '#7a8799',
    },
  },
  {
    id: 'chamfer-bevel',
    name: '角落とし・面取り',
    tier: 'prototype',
    category: 'シルエット',
    description: '8角形の面取りカット＋立体ベベル枠の定番リッチボタン',
    spec: {
      ...DEFAULT_BUTTON_SPEC,
    },
  },
  {
    id: 'step-antique',
    name: 'ステップ角欠き',
    tier: 'prototype',
    category: 'シルエット',
    description: '四隅が階段状に欠けたクラシカルなアンティーク枠',
    spec: {
      ...DEFAULT_BUTTON_SPEC,
      width: 260,
      height: 88,
      label: 'クエスト受注',
      cornerStyle: 'step',
      cornerSize: 16,
      outerWidth: 4,
      outerColor: '#694420',
      innerWidth: 1.5,
      innerOffset: 8,
    },
  },
  {
    id: 'arabesque-ornate',
    name: '対角・四隅はみ出し',
    tier: 'prototype',
    category: 'はみ出し',
    description: '四隅に唐草オーナメントが枠外へ張り出す装飾スタイル',
    spec: {
      ...DEFAULT_BUTTON_SPEC,
      width: 260,
      height: 92,
      label: '物語をはじめる',
      cornerStyle: 'notch',
      cornerSize: 12,
      cornerOrnament: 'arabesque',
      ornamentSize: 38,
      ornamentOffset: 6,
      ornamentColor: '#b88844',
      outerWidth: 3.5,
      outerColor: '#6f4a24',
    },
  },
  {
    id: 'ticket-bubble',
    name: 'チケット・フキダシ',
    tier: 'prototype',
    category: 'シルエット',
    description: '左右の半円えぐれ＋下辺のフキダシしっぽを持つ形状',
    spec: {
      ...DEFAULT_BUTTON_SPEC,
      width: 248,
      height: 86,
      label: '詳細を見る',
      cornerStyle: 'round',
      cornerSize: 10,
      edgeNotch: 'lr',
      edgeNotchRadius: 12,
      tail: 'bottom-triangle',
      tailSize: 13,
      outerWidth: 4,
      outerColor: '#7a542c',
      innerWidth: 1,
      innerOffset: 7,
    },
  },
  {
    id: 'ticket-asymmetric',
    name: '切手・非対称えぐれ',
    tier: 'prototype',
    category: 'シルエット',
    description: '左辺2つ・右辺1つの切り欠き＋下尖りの変形シルエット',
    spec: {
      ...DEFAULT_BUTTON_SPEC,
      width: 256,
      height: 92,
      label: 'チケット交換',
      cornerStyle: 'round',
      cornerSize: 8,
      edgeNotch: 'asymmetric',
      edgeNotchRadius: 10,
      tail: 'bottom-triangle',
      tailSize: 12,
      outerWidth: 3.5,
      outerColor: '#6e4a27',
    },
  },
  {
    id: 'crest-symbol',
    name: '飾り罫・記号融合',
    tier: 'prototype',
    category: 'はみ出し',
    description: '四隅の矢印記号と辺中央のダイヤが枠線と一体化した表現',
    spec: {
      ...DEFAULT_BUTTON_SPEC,
      width: 264,
      height: 92,
      label: 'スキル発動',
      cornerStyle: 'chamfer',
      cornerSize: 10,
      edgeNotch: 'lr',
      edgeNotchRadius: 10,
      tail: 'none',
      edgeDiamond: true,
      cornerOrnament: 'arrow',
      ornamentSize: 24,
      ornamentOffset: 5,
      ornamentColor: '#9c7138',
      outerWidth: 3,
      outerColor: '#6b4723',
      innerWidth: 1.5,
      innerOffset: 7,
    },
  },
  {
    id: 'cross-slot',
    name: 'パーツ枠跨ぎ配置',
    tier: 'prototype',
    category: 'はみ出し',
    description: '上タブ・右上×ボタン・下部バッジが枠線を跨いで重なる構成',
    spec: {
      ...DEFAULT_BUTTON_SPEC,
      width: 280,
      height: 112,
      label: '装備を変更しますか？',
      fontSize: 16,
      cornerStyle: 'round',
      cornerSize: 10,
      outerWidth: 4,
      outerColor: '#6d4824',
      innerWidth: 0,
      crossSlots: {
        topTab: true,
        topTabText: '確認',
        closeBtn: true,
        bottomBadge: true,
        bottomBadgeText: '決定する',
        bottomRightBadge: false,
        bottomRightBadgeIcon: 'video',
      },
    },
  },
  {
    id: 'fade-glass',
    name: '透過フェード・微細陰影',
    tier: 'prototype',
    category: '質感',
    description: '左右に向かって透過フェードし、背景と馴染む面取り枠',
    spec: {
      ...DEFAULT_BUTTON_SPEC,
      width: 256,
      height: 78,
      label: '次へ進む',
      cornerStyle: 'chamfer',
      cornerSize: 14,
      fillMode: 'fade-x',
      bgColor: '#f5ebd6',
      bgColor2: '#ffffff',
      bgOpacity: 0.92,
      texture: 'none',
      outerWidth: 2,
      outerColor: '#d9ccb2',
      bevelLighting: false,
      innerWidth: 0,
      shadowHeight: 2,
      shadowBlur: 10,
    },
  },
  {
    id: 'succubus-crystal',
    name: '黒鉄プレート',
    tier: 'featured',
    category: 'はみ出し',
    description: 'ドット絵のダークプレート＋L字コーナー金具＋マルモニカ書体',
    spec: {
      ...DEFAULT_BUTTON_SPEC,
      width: 340,
      height: 86,
      label: '結晶を採掘する',
      fontSize: 28,
      fontStyle: 'pixel',
      fontWeight: 400,
      textColor: '#ffffff',
      textStrokeWidth: 0,
      cornerStyle: 'chamfer',
      cornerPattern: 'all',
      cornerSize: 4,
      pixelSize: 2,
      fillMode: 'solid',
      bgColor: '#1f1e23',
      texture: 'none',
      outerWidth: 2,
      outerColor: '#121115',
      outerColor2: '',
      outerBottomExtra: 0,
      bevelLighting: false,
      innerGlow: false,
      glossHighlight: false,
      innerWidth: 4,
      innerOffset: 4,
      innerColor: '#696670',
      innerColor2: '#423f48',
      innerGradientDirection: 'vertical',
      cornerOrnament: 'bracket',
      ornamentSize: 24,
      ornamentOffset: 2,
      ornamentColor: '#75727d',
      shadowOffsetX: 0,
      shadowHeight: 3,
      shadowBlur: 4,
      shadowOpacity: 0.7,
      shadowColor: '#000000',
      hoverScale: 1.03,
      hoverLift: 2,
      pressSink: 2,
      pressScale: 0.98,
      easing: 'snappy',
      sheenSweep: false,
    },
  },
  {
    id: 'pixel-stone',
    name: 'ドット石板',
    tier: 'featured',
    category: 'シルエット',
    description: '低解像度ピクセル化＋ステップ角＋太めの中間縁＋ハードシャドウ',
    spec: {
      ...DEFAULT_BUTTON_SPEC,
      width: 240,
      height: 84,
      label: 'やりなおす',
      fontSize: 24,
      fontStyle: 'pixel',
      fontWeight: 400,
      textColor: '#ffffff',
      textStrokeWidth: 2,
      textStrokeColor: '#4c3f41',
      cornerStyle: 'step',
      cornerPattern: 'all',
      cornerSize: 12,
      pixelSize: 4,
      fillMode: 'solid',
      bgColor: '#827375',
      texture: 'none',
      outerWidth: 4,
      outerColor: '#1c1718',
      outerColor2: '',
      outerBottomExtra: 0,
      bevelLighting: false,
      innerGlow: false,
      glossHighlight: false,
      innerWidth: 5,
      innerOffset: 5,
      innerColor: '#b8a7a7',
      innerColor2: '#9a8989',
      innerGradientDirection: 'vertical',
      shadowHeight: 6,
      shadowBlur: 0,
      shadowOpacity: 1,
      shadowColor: '#2a2122',
      hoverScale: 1.03,
      hoverLift: 2,
      pressSink: 4,
      pressScale: 0.98,
      easing: 'snappy',
      sheenSweep: false,
    },
  },
  {
    id: 'leaf-claim',
    name: 'リーフ（対角角丸）',
    tier: 'featured',
    category: 'シルエット',
    description: '対角角丸＋暗縁・斜めベベル中間線・上下グラデ・不透明グレーDisabled',
    spec: {
      ...DEFAULT_BUTTON_SPEC,
      width: 180,
      height: 58,
      label: '受け取る',
      fontSize: 19,
      fontStyle: 'sans',
      fontWeight: 500,
      textColor: '#ffffff',
      cornerStyle: 'round',
      cornerPattern: 'diag-tl-br',
      cornerSize: 22,
      cornerSizeAlt: 4,
      fillMode: 'gradient',
      gradientDirection: 'vertical',
      bgColor: '#03a004',
      bgColor2: '#028f03',
      texture: 'none',
      outerWidth: 1,
      outerColor: '#027c03',
      outerColor2: '#015e02',
      outerGradientDirection: 'vertical',
      innerWidth: 1,
      innerOffset: 1.5,
      innerColor: '#1eb21f',
      innerColor2: '#027a03',
      innerGradientDirection: 'diagonal',
      bevelLighting: false,
      shadowOffsetX: 2.5,
      shadowHeight: 3.5,
      shadowBlur: 2,
      shadowOpacity: 0.82,
      shadowColor: '#000000',
      disabledStyle: 'solid-gray',
      hoverScale: 1.05,
      hoverLift: 2,
      pressSink: 3,
      pressScale: 0.96,
      easing: 'snappy',
      sheenSweep: true,
    },
  },
  {
    id: 'casual-twotone',
    name: 'カジュアル2トーン',
    tier: 'featured',
    category: '質感',
    description: '斜めカーブの2トーン光沢＋黒外枠＋袋文字＋右下動画バッジ',
    spec: {
      ...DEFAULT_BUTTON_SPEC,
      width: 236,
      height: 76,
      label: 'Double Collect',
      fontSize: 21,
      fontStyle: 'sans',
      textColor: '#ffffff',
      textStrokeWidth: 4,
      textStrokeColor: '#1a1412',
      cornerStyle: 'round',
      cornerSize: 16,
      fillMode: 'twotone-curve',
      bgColor: '#ffd845',
      bgColor2: '#f3b724',
      texture: 'none',
      outerWidth: 3.5,
      outerColor: '#1f1916',
      bevelLighting: false,
      innerGlow: false,
      glossHighlight: true,
      glossPosition: 'tr',
      innerWidth: 2,
      innerOffset: 3.5,
      innerColor: '#fff6cc',
      shadowHeight: 3,
      shadowBlur: 4,
      shadowColor: '#000000',
      crossSlots: {
        topTab: false,
        topTabText: 'タブ',
        closeBtn: false,
        bottomBadge: false,
        bottomBadgeText: '決定ボタン',
        bottomRightBadge: true,
        bottomRightBadgeIcon: 'video',
      },
      hoverScale: 1.05,
      hoverLift: 3,
      pressSink: 4,
      pressScale: 0.96,
      easing: 'bouncy',
      sheenSweep: true,
    },
  },
  {
    id: 'jelly-pop',
    name: 'ぷっくりゼリー',
    tier: 'featured',
    category: '質感',
    description: '全周の内側発光・左上グロス・袋文字を組み合わせたキャンディ質感',
    spec: {
      ...DEFAULT_BUTTON_SPEC,
      width: 186,
      height: 82,
      label: '保存する',
      fontSize: 20,
      fontStyle: 'sans',
      textColor: '#ffffff',
      textStrokeWidth: 3.5,
      textStrokeColor: '#e03e79',
      cornerStyle: 'round',
      cornerSize: 38,
      fillMode: 'gradient',
      bgColor: '#ff85b4',
      bgColor2: '#f43f7f',
      texture: 'none',
      outerWidth: 5,
      outerColor: '#ffffff',
      bevelLighting: false,
      innerGlow: true,
      glossHighlight: true,
      innerWidth: 2,
      innerOffset: 4,
      innerColor: '#e8437f',
      shadowHeight: 5,
      shadowBlur: 1,
      shadowColor: '#8d5b2d',
      hoverScale: 1.06,
      hoverLift: 3,
      pressSink: 4,
      pressScale: 0.96,
      easing: 'bouncy',
      sheenSweep: true,
    },
  },
  {
    id: 'premium-pass',
    name: 'プレミアムピル',
    tier: 'featured',
    category: '質感',
    description: '横方向の面＆縁グラデーション＋完全半円ピル＋青み拡散シャドウ',
    spec: {
      ...DEFAULT_BUTTON_SPEC,
      width: 306,
      height: 78,
      label: 'プレミアムパス',
      fontSize: 17,
      fontStyle: 'sans',
      fontWeight: 500,
      textColor: '#364458',
      textStrokeWidth: 0,
      cornerStyle: 'round',
      cornerPattern: 'all',
      cornerSize: 39,
      fillMode: 'gradient',
      gradientDirection: 'horizontal',
      bgColor: '#f7ea5e',
      bgColor2: '#ffd4a8',
      bgColor3: '#fffbe2',
      radialHighlight: true,
      texture: 'none',
      outerWidth: 2.5,
      outerColor: '#ffffff',
      outerColor2: '#fff0d8',
      outerGradientDirection: 'horizontal',
      outerBottomExtra: 0,
      bevelLighting: false,
      innerGlow: false,
      glossHighlight: false,
      innerWidth: 3,
      innerOffset: 2.5,
      innerColor: '#f5d832',
      innerColor2: '#f4b56a',
      innerGradientDirection: 'horizontal',
      rightChevron: true,
      rightChevronColor: '#7a8799',
      shadowOffsetX: 0,
      shadowHeight: 5,
      shadowBlur: 12,
      shadowOpacity: 0.36,
      shadowColor: '#7b9bc4',
      hoverScale: 1.03,
      hoverLift: 3,
      pressSink: 3,
      pressScale: 0.98,
      easing: 'bouncy',
      sheenSweep: true,
    },
  },
  {
    id: 'clean-cyan',
    name: 'クリーンシアン',
    tier: 'featured',
    category: '質感',
    description: '明るい外周＋段差を表す斜めグラデ内枠＋上暗下明の面グラデーション',
    spec: {
      ...DEFAULT_BUTTON_SPEC,
      width: 240,
      height: 78,
      label: '再生',
      fontSize: 22,
      fontStyle: 'sans',
      fontWeight: 400,
      textColor: '#ffffff',
      textStrokeWidth: 0,
      cornerStyle: 'round',
      cornerPattern: 'all',
      cornerSize: 6,
      fillMode: 'gradient',
      gradientDirection: 'vertical',
      bgColor: '#1ca6e8',
      bgColor2: '#35c2fa',
      texture: 'none',
      outerWidth: 2,
      outerColor: '#5bd3fd',
      outerColor2: '#c9f6ff',
      outerGradientDirection: 'vertical',
      outerBottomExtra: 0,
      bevelLighting: false,
      innerGlow: false,
      glossHighlight: false,
      innerWidth: 1.2,
      innerOffset: 2,
      innerColor: '#1382bd',
      innerColor2: '#7ee0ff',
      innerGradientDirection: 'diagonal',
      shadowHeight: 3,
      shadowBlur: 10,
      shadowOpacity: 0.28,
      shadowColor: '#000000',
      hoverScale: 1.03,
      hoverLift: 2,
      pressSink: 2,
      pressScale: 0.98,
      easing: 'snappy',
      sheenSweep: true,
    },
  },
  {
    id: 'juicy-pop',
    name: 'ぷにっと弾力カプセル',
    tier: 'featured',
    category: 'アニメ',
    description: '厚めの下部シャドウとバネ感のある沈み込み・光沢スイープ',
    spec: {
      ...DEFAULT_BUTTON_SPEC,
      width: 220,
      height: 64,
      label: 'PLAY!',
      fontSize: 20,
      fontStyle: 'sans',
      textColor: '#ffffff',
      cornerStyle: 'round',
      cornerSize: 32,
      fillMode: 'gradient',
      bgColor: '#38bdf8',
      bgColor2: '#0284c7',
      texture: 'none',
      outerWidth: 3,
      outerColor: '#e0f2fe',
      bevelLighting: true,
      innerWidth: 0,
      shadowHeight: 7,
      shadowBlur: 0,
      shadowColor: '#0369a1',
      hoverScale: 1.07,
      hoverLift: 4,
      pressSink: 6,
      pressScale: 0.95,
      easing: 'bouncy',
      sheenSweep: true,
    },
  },
  {
    id: 'slash-cyber',
    name: '斜めスラッシュ',
    tier: 'featured',
    category: 'シルエット',
    description: '平行四辺形の鋭角シルエットでスピード感を出すアクション系',
    spec: {
      ...DEFAULT_BUTTON_SPEC,
      width: 230,
      height: 60,
      label: 'ATTACK',
      fontSize: 19,
      fontStyle: 'sans',
      textColor: '#fef08a',
      cornerStyle: 'chamfer',
      cornerSize: 10,
      skewX: -16,
      fillMode: 'gradient',
      bgColor: '#be123c',
      bgColor2: '#881337',
      texture: 'stripes',
      outerWidth: 2.5,
      outerColor: '#fda4af',
      bevelLighting: true,
      innerWidth: 1,
      innerOffset: 5,
      innerColor: '#fb7185',
      shadowHeight: 5,
      shadowBlur: 0,
      shadowColor: '#4c0519',
      hoverScale: 1.05,
      pressSink: 4,
      easing: 'snappy',
      sheenSweep: true,
    },
  },
]
