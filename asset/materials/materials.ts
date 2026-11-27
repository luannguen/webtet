import lacquerAlbedo from './lacquer-red/albedo.webp';
import lacquerNormal from './lacquer-red/normal.webp';
import lacquerRoughness from './lacquer-red/roughness.webp';

import bambooAlbedo from './woven-bamboo/albedo.webp';
import bambooNormal from './woven-bamboo/normal.webp';
import bambooRoughness from './woven-bamboo/roughness.webp';

import bronzeAlbedo from './antique-bronze/albedo.webp';
import bronzeNormal from './antique-bronze/normal.webp';
import bronzeRoughness from './antique-bronze/roughness.webp';
import bronzeMetalness from './antique-bronze/metalness.webp';

import goldAlbedo from './imperial-gold/albedo.webp';
import goldNormal from './imperial-gold/normal.webp';
import goldRoughness from './imperial-gold/roughness.webp';
import goldMetalness from './imperial-gold/metalness.webp';

import doPaperAlbedo from './do-paper/albedo.webp';
import doPaperNormal from './do-paper/normal.webp';
import doPaperRoughness from './do-paper/roughness.webp';

import redSilkAlbedo from './red-silk/albedo.webp';
import redSilkNormal from './red-silk/normal.webp';
import redSilkRoughness from './red-silk/roughness.webp';

import woodAlbedo from './natural-wood/albedo.webp';
import woodNormal from './natural-wood/normal.webp';
import woodRoughness from './natural-wood/roughness.webp';

export type HeritageMaterialId =
  | 'lacquer-red'
  | 'woven-bamboo'
  | 'antique-bronze'
  | 'imperial-gold'
  | 'do-paper'
  | 'red-silk'
  | 'natural-wood';

export interface MaterialMapSet {
  id: HeritageMaterialId;
  labelVi: string;
  albedo: string;
  normal: string;
  roughness: string;
  metalness?: string;
  defaultRoughness: number;
  defaultMetalness: number;
  clearcoat?: number;
  baseHex: string;
}

export const HERITAGE_MATERIALS: Record<HeritageMaterialId, MaterialMapSet> = {
  'lacquer-red': {
    id: 'lacquer-red',
    labelVi: 'Sơn mài đỏ',
    albedo: lacquerAlbedo,
    normal: lacquerNormal,
    roughness: lacquerRoughness,
    defaultRoughness: 0.22,
    defaultMetalness: 0.08,
    clearcoat: 0.85,
    baseHex: '#A51519',
  },
  'woven-bamboo': {
    id: 'woven-bamboo',
    labelVi: 'Mây tre đan sơn son',
    albedo: bambooAlbedo,
    normal: bambooNormal,
    roughness: bambooRoughness,
    defaultRoughness: 0.44,
    defaultMetalness: 0.04,
    clearcoat: 0.4,
    baseHex: '#9C1418',
  },
  'antique-bronze': {
    id: 'antique-bronze',
    labelVi: 'Đồng cổ Đông Sơn',
    albedo: bronzeAlbedo,
    normal: bronzeNormal,
    roughness: bronzeRoughness,
    metalness: bronzeMetalness,
    defaultRoughness: 0.34,
    defaultMetalness: 0.86,
    baseHex: '#B8893B',
  },
  'imperial-gold': {
    id: 'imperial-gold',
    labelVi: 'Vàng kim thếp lá',
    albedo: goldAlbedo,
    normal: goldNormal,
    roughness: goldRoughness,
    metalness: goldMetalness,
    defaultRoughness: 0.22,
    defaultMetalness: 0.94,
    baseHex: '#E9B84D',
  },
  'do-paper': {
    id: 'do-paper',
    labelVi: 'Giấy dó truyền thống',
    albedo: doPaperAlbedo,
    normal: doPaperNormal,
    roughness: doPaperRoughness,
    defaultRoughness: 0.88,
    defaultMetalness: 0.0,
    baseHex: '#FFF1D6',
  },
  'red-silk': {
    id: 'red-silk',
    labelVi: 'Lụa đỏ Hà Đông',
    albedo: redSilkAlbedo,
    normal: redSilkNormal,
    roughness: redSilkRoughness,
    defaultRoughness: 0.38,
    defaultMetalness: 0.06,
    baseHex: '#C51B23',
  },
  'natural-wood': {
    id: 'natural-wood',
    labelVi: 'Gỗ trầm tự nhiên',
    albedo: woodAlbedo,
    normal: woodNormal,
    roughness: woodRoughness,
    defaultRoughness: 0.56,
    defaultMetalness: 0.02,
    baseHex: '#5A2918',
  },
};
