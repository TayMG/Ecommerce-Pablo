import bathroomImage from '../assets/images/bathroom.jpg';
import concreteImage from '../assets/images/concrete.jpg';
import constructionImage from '../assets/images/construction-site.jpg';
import diningRoomImage from '../assets/images/dining-room.jpg';
import drillImage from '../assets/images/drill.jpg';
import faucetImage from '../assets/images/faucet.jpg';
import hammerImage from '../assets/images/hammer.jpg';
import heroHouseImage from '../assets/images/hero-house.jpg';
import livingRoomImage from '../assets/images/living-room.jpg';
import marbleImage from '../assets/images/marble.jpg';
import paintImage from '../assets/images/paint.jpg';
import pendantGoldImage from '../assets/images/pendant-gold.jpg';
import pendantWhiteImage from '../assets/images/pendant-white.jpg';
import plansImage from '../assets/images/plans.jpg';
import showerImage from '../assets/images/shower.jpg';
import toolKitImage from '../assets/images/tool-kit.jpg';
import woodFloorImage from '../assets/images/wood-floor.jpg';

/**
 * Imagens que acompanham o projeto.
 * O conteúdo salvo referencia cada uma pelo token `asset:<chave>`,
 * então o caminho real continua válido mesmo depois de um novo build.
 */
export const ASSET_IMAGES = {
  bathroom: bathroomImage,
  concrete: concreteImage,
  construction: constructionImage,
  diningRoom: diningRoomImage,
  drill: drillImage,
  faucet: faucetImage,
  hammer: hammerImage,
  heroHouse: heroHouseImage,
  livingRoom: livingRoomImage,
  marble: marbleImage,
  paint: paintImage,
  pendantGold: pendantGoldImage,
  pendantWhite: pendantWhiteImage,
  plans: plansImage,
  shower: showerImage,
  toolKit: toolKitImage,
  woodFloor: woodFloorImage,
} as const;

export type AssetImageKey = keyof typeof ASSET_IMAGES;

export const assetImageOptions: Array<{ key: AssetImageKey; label: string }> = [
  { key: 'heroHouse', label: 'Casa iluminada (hero)' },
  { key: 'drill', label: 'Furadeira' },
  { key: 'hammer', label: 'Martelo' },
  { key: 'toolKit', label: 'Kit de ferramentas' },
  { key: 'pendantGold', label: 'Pendente dourada' },
  { key: 'pendantWhite', label: 'Pendente branca' },
  { key: 'faucet', label: 'Torneira' },
  { key: 'shower', label: 'Chuveiro / ducha' },
  { key: 'marble', label: 'Mármore' },
  { key: 'woodFloor', label: 'Piso de madeira' },
  { key: 'paint', label: 'Pintura' },
  { key: 'concrete', label: 'Concreto' },
  { key: 'livingRoom', label: 'Sala de estar' },
  { key: 'diningRoom', label: 'Sala de jantar' },
  { key: 'bathroom', label: 'Banheiro' },
  { key: 'construction', label: 'Obra' },
  { key: 'plans', label: 'Plantas / projetos' },
];

export function resolveImage(source: string): string {
  if (source.startsWith('asset:')) {
    const key = source.slice('asset:'.length) as AssetImageKey;
    return ASSET_IMAGES[key] ?? ASSET_IMAGES.heroHouse;
  }
  return source;
}
