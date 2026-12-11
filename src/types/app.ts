export type SectionId =
  | 'opening'
  | 'hello'
  | 'questions'
  | 'panipuri'
  | 'letters'
  | 'cake'
  | 'lovenote'
  | 'finale';

export interface SectionConfig {
  id: SectionId;
  label: string;
  enabled: boolean;
}

export interface QuestionOption {
  id: string;
  label: string;
  response: string;
}

export interface QuestionItem {
  id: string;
  prompt: string;
  options: QuestionOption[];
  isRevealCompliment?: boolean;
}

export interface EnvelopeDesign {
  id: string;
  name: string;
  subtitle: string;
  bgColor: string;
  flapColor: string;
  borderColor: string;
  pattern: 'solid' | 'gingham' | 'floral' | 'sunflower' | 'vintage' | 'lavender' | 'cat' | 'butterfly' | 'pearl' | 'gold';
  waxSealColor: string;
  waxSealSymbol: 'sunflower' | 'heart' | 'butterfly' | 'paw' | 'star' | 'rose' | 'crown';
  accentText: string;
  customArtworkAssetId?: string;
}

export type PaperStyle =
  | 'vintage-cream'
  | 'soft-pink'
  | 'butter-yellow'
  | 'white-floral'
  | 'lavender'
  | 'sunflower'
  | 'vintage-handwritten';

export type LetterFontFamily = 'hand' | 'serif' | 'script' | 'display' | 'body';
export type LetterBorderStyle = 'none' | 'gold-double' | 'floral-vine' | 'dashed-vintage' | 'scalloped-pink';

export interface LetterData {
  id: string;
  title: string;
  heading: string;
  body: string;
  signature: string;
  date: string;
  hiddenMessage: string;
  envelopeId: string;
  paperStyle: PaperStyle;
  fontFamily: LetterFontFamily;
  fontSize: 'sm' | 'md' | 'lg';
  textColor: string;
  textAlign: 'left' | 'center';
  borderStyle: LetterBorderStyle;
  decorations: string[];
  photoAssetId?: string;
  updatedAt: number;
}

export interface LetterTemplate {
  id: string;
  name: string;
  heading: string;
  body: string;
  signature: string;
  paperStyle: PaperStyle;
}

export type CakeShape = 'round' | 'heart' | 'square';
export type CakeFlavor = 'chocolate' | 'vanilla' | 'strawberry' | 'red-velvet' | 'butterscotch';
export type FrostingColor = 'white' | 'pastel-pink' | 'sunflower-yellow' | 'chocolate' | 'pastel-rainbow';
export type CandleStyle = 'number' | 'small' | 'heart' | 'sparkling';
export type PlateDesign = 'white-ceramic' | 'pink-vintage' | 'golden';

export interface CakeDecorationItem {
  id: string;
  type: 'sunflower' | 'rose' | 'heart' | 'pearl' | 'sprinkles' | 'butterfly' | 'star' | 'cat';
  label: string;
}

export interface CakeConfig {
  shape: CakeShape;
  tiers: 1 | 2 | 3;
  flavor: CakeFlavor;
  frosting: FrostingColor;
  decorations: string[];
  candleStyle: CandleStyle;
  candleNumber: string;
  cakeMessage: string;
  plateDesign: PlateDesign;
  finalMessage: string;
}

export interface PaniPuriConfig {
  gameTitle: string;
  difficulty: 'relaxed' | 'classic' | 'speedy';
  roundsTotal: number;
  fillings: { id: string; label: string; color: string }[];
  panis: { id: string; label: string; color: string; desc: string }[];
  toppings: { id: string; label: string; color: string }[];
  reactions: string[];
  completionMessage: string;
  bgTone: 'sunlit-yellow' | 'pastel-pink' | 'sage-garden';
}

export interface DesignConfig {
  bgColorPreset: 'butter-cream' | 'blush-ivory' | 'lavender-mist' | 'sage-meadow';
  bgPattern: 'butter-dots' | 'pink-gingham' | 'cream-linen' | 'watercolor-wash';
  sunflowerCount: number;
  showFloatingDecor: boolean;
  showButterflies: boolean;
  showSparkles: boolean;
  fontTheme: 'storybook' | 'editorial' | 'playful';
  buttonStyle: 'soft-pill' | 'scrapbook-tag' | 'rounded-card';
  borderStyle: 'delicate' | 'stitched' | 'vintage-double';
  animationIntensity: 'gentle' | 'lively' | 'reduced';
  stickerPack: 'sunflower-garden' | 'kittens-hearts' | 'botanical-vintage';
}

export interface AudioConfig {
  musicEnabled: boolean;
  sfxEnabled: boolean;
  volume: number;
  clickSoundStyle: 'chime' | 'pop' | 'musicbox';
  customMusicAssetId?: string;
  customMusicName?: string;
}

export interface PersonalizationConfig {
  recipientName: string;
  nickname: string;
  birthdayDate: string;
  openingHeading: string;
  openingSubheading: string;
  openingButtonText: string;
  helloHeading: string;
  helloMessage: string;
  helloButtonText: string;
  questionsHeading: string;
  questions: QuestionItem[];
  specialComplimentReveal: string;
  letterStudioHeading: string;
  letterStudioSubheading: string;
  cakeHeading: string;
  loveNoteHeading: string;
  loveNoteMessage: string;
  secretSunflowerMessage: string;
  compliments: string[];
  secretGiftBoxMessage: string;
  finalHeading: string;
  finalMessage: string;
  customSignature: string;
}

export interface AppConfig {
  adminPin: string;
  personalization: PersonalizationConfig;
  design: DesignConfig;
  audio: AudioConfig;
  sections: SectionConfig[];
  transitionStyle: 'fade-slide' | 'storybook-turn' | 'soft-zoom';
  questionsData: QuestionItem[];
  paniPuri: PaniPuriConfig;
  envelopes: EnvelopeDesign[];
  defaultEnvelopeId: string;
  letterTemplates: LetterTemplate[];
  savedLetters: LetterData[];
  activeLetterId: string;
  cake: CakeConfig;
}
