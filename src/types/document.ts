import type { JSONContent } from '@tiptap/core';

export type PaperSize =
  | 'a0' | 'a1' | 'a2' | 'a3' | 'a4' | 'a5' | 'a6' | 'a7' | 'a8' | 'a9' | 'a10'
  | 'b0' | 'b1' | 'b2' | 'b3' | 'b4' | 'b5' | 'b6' | 'b7' | 'b8' | 'b9' | 'b10'
  | 'c0' | 'c1' | 'c2' | 'c3' | 'c4' | 'c5' | 'c6' | 'c7' | 'c8' | 'c9' | 'c10'
  | 'ra0' | 'ra1' | 'ra2' | 'ra3' | 'ra4'
  | 'sra0' | 'sra1' | 'sra2' | 'sra3' | 'sra4'
  | 'jis_b0' | 'jis_b1' | 'jis_b2' | 'jis_b3' | 'jis_b4' | 'jis_b5' | 'jis_b6' | 'jis_b7' | 'jis_b8' | 'jis_b9' | 'jis_b10'
  | 'f4' | 'letter' | 'legal' | 'executive' | 'statement' | 'quarto' | 'tabloid' | 'royal' | 'trade6x9' | 'dl'
  | 'custom'
  | (string & {});

export interface CustomPaperDimensions {
  widthIn: number;
  heightIn: number;
  unit: 'in' | 'mm';
}
export type Orientation = 'portrait' | 'landscape';
export type MarginPreset = 'normal' | 'narrow' | 'wide' | 'custom';
export type EditorMode = 'editing' | 'commenting' | 'viewing';
export type CollaboratorRole = 'owner' | 'editor' | 'commenter' | 'viewer';
export type GeneralAccess = 'restricted' | 'anyone';

export interface MarginsConfig {
  top: number; // inches
  right: number;
  bottom: number;
  left: number;
}

export interface PageSetup {
  paperSize: PaperSize;
  orientation: Orientation;
  marginPreset: MarginPreset;
  margins: MarginsConfig;
  customSize?: CustomPaperDimensions;
  pageColor: string;
  pageless: boolean;
  columns?: 1 | 2 | 3;
}

export type PageNumberFormat =
  | 'arabic'
  | 'arabic-padded'
  | 'roman-lower'
  | 'roman-upper'
  | 'alpha-lower'
  | 'alpha-upper';
export type HeaderFooterAlignment = 'left' | 'center' | 'right';

export interface HeaderFooterSlots {
  left: string;
  center: string;
  right: string;
}

export interface HeaderFooterConfig {
  showHeader: boolean;
  showFooter: boolean;
  headerText: string;
  footerText: string;
  headerSlots?: HeaderFooterSlots;
  footerSlots?: HeaderFooterSlots;
  differentFirstPage?: boolean;
  firstPageHeaderText?: string;
  firstPageFooterText?: string;
  firstPageHeaderAlign?: HeaderFooterAlignment;
  firstPageFooterAlign?: HeaderFooterAlignment;
  firstPageHeaderSlots?: HeaderFooterSlots;
  firstPageFooterSlots?: HeaderFooterSlots;
  showPageNumbers: boolean;
  pageNumberPosition: 'header' | 'footer';
  pageNumberFormat?: PageNumberFormat;
  pageNumberAlign?: HeaderFooterAlignment;
  pageNumberStart?: number;
  hidePageNumberOnFirstPage?: boolean;
  headerAlign?: HeaderFooterAlignment;
  footerAlign?: HeaderFooterAlignment;
}

export interface CommentReply {
  id: string;
  author: string;
  authorColor: string;
  content: string;
  createdAt: string;
}

export interface DocumentComment {
  id: string;
  quote: string;
  author: string;
  authorColor: string;
  content: string;
  createdAt: string;
  resolved: boolean;
  replies: CommentReply[];
}

export interface DocumentVersion {
  id: string;
  name?: string;
  summary?: string;
  author?: string;
  createdAt: string;
  wordCount: number;
  title: string;
  content: JSONContent;
}

export interface Collaborator {
  id: string;
  name: string;
  email: string;
  role: CollaboratorRole;
  avatarColor: string;
  addedAt: string;
}

export interface ShareSettings {
  generalAccess: GeneralAccess;
  linkRole: 'viewer' | 'commenter' | 'editor';
  collaborators: Collaborator[];
  allowDownload: boolean;
}

export type DocumentKind = 'document' | 'presentation' | 'spreadsheet' | 'spec';

export type SpreadsheetNumberFormat = 'general' | 'currency' | 'percent' | 'number';

export interface SpreadsheetCellBorders {
  top?: boolean;
  right?: boolean;
  bottom?: boolean;
  left?: boolean;
  color?: string;
  style?: 'solid' | 'dashed' | 'dotted';
  width?: number;
}

export interface SpreadsheetCellStyle {
  bold?: boolean;
  italic?: boolean;
  underline?: boolean;
  strike?: boolean;
  align?: 'left' | 'center' | 'right';
  verticalAlign?: 'top' | 'middle' | 'bottom';
  wrap?: 'overflow' | 'wrap' | 'clip';
  bg?: string;
  color?: string;
  fontFamily?: string;
  fontSize?: number;
  decimals?: number;
  border?: boolean;
  borders?: SpreadsheetCellBorders;
  rotation?: number;
  numFormat?: SpreadsheetNumberFormat;
}

export interface SpreadsheetMergeRange {
  r1: number;
  c1: number;
  r2: number;
  c2: number;
}

export interface SpreadsheetCell {
  raw: string;
  style?: SpreadsheetCellStyle;
}

export interface SpreadsheetData {
  colCount: number;
  rowCount: number;
  colWidths: Record<number, number>;
  rowHeights: Record<number, number>;
  frozenRows?: number;
  merges?: SpreadsheetMergeRange[];
  cells: Record<string, SpreadsheetCell>;
}

export type SlideDecorTheme =
  | 'none'
  | 'bauhaus-cobalt'
  | 'executive-navy'
  | 'obsidian-grid'
  | 'editorial-arch'
  | 'emerald-scholar'
  | 'botanical-sage'
  | 'amber-boardroom'
  | 'monograph-ivory'
  | 'swiss-minimal';

export type SlideTransitionEffect =
  | 'none'
  | 'fade'
  | 'slide'
  | 'flash'
  | 'zoom'
  | 'flip'
  | 'wipe'
  | 'bounce';

export interface SlideSubtitleCue {
  id: string;
  startSec: number;
  text: string;
  slideNumber?: number;
  isQuestion?: boolean;
}

export interface PresentationMeta {
  aspectRatio?: '16:9' | '4:3';
  transition?: SlideTransitionEffect;
  slideTransitions?: SlideTransitionEffect[];
  decorTheme?: SlideDecorTheme;
  slideDecorThemes?: SlideDecorTheme[];
  slideNames?: string[];
  slideSubtitles?: SlideSubtitleCue[][];
}

export interface EditActivityEntry {
  id: string;
  author: string;
  authorColor?: string;
  editedAt: string;
  summary: string;
}

export interface DocumentTask {
  id: string;
  assignee?: string;
  assigneeEmail?: string;
  assigneeColor?: string;
  time: string;
  day: number;
  month: number;
  year: number;
  note: string;
  author: string;
  authorColor?: string;
  createdAt: string;
  completed: boolean;
}

export interface UserProfile {
  name: string;
  email: string;
  role: string;
  avatarColor: string;
}

export interface DocumentRecord {
  id: string;
  title: string;
  docKind?: DocumentKind;
  content: JSONContent;
  spreadsheet?: SpreadsheetData;
  presentationMeta?: PresentationMeta;
  starred: boolean;
  trashed: boolean;
  createdAt: string;
  updatedAt: string;
  lastEditedBy?: string;
  editHistory?: EditActivityEntry[];
  tasks?: DocumentTask[];
  pageSetup: PageSetup;
  headerFooter: HeaderFooterConfig;
  comments: DocumentComment[];
  versions: DocumentVersion[];
  share: ShareSettings;
}

export interface DocumentStats {
  words: number;
  characters: number;
  charactersNoSpaces: number;
  paragraphs: number;
  sentences: number;
  readingTimeMinutes: number;
  estimatedPages: number;
}

export interface HeadingOutlineItem {
  id: string;
  level: number;
  text: string;
  pos: number;
}

export interface DocumentTemplate {
  id: string;
  name: string;
  description: string;
  category: 'General' | 'Work' | 'Personal';
  docKind?: DocumentKind;
  title: string;
  content: JSONContent;
  pageSetup?: Partial<PageSetup>;
  headerFooter?: Partial<HeaderFooterConfig>;
}
