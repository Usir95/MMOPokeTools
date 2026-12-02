const ITEM_SPRITES = 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/items';

/** Plantas cuyo sprite no sigue el patrón "<id>-berry.png". */
const SPRITE_OVERRIDES: Record<string, string> = {
  gracidea: 'gracidea',
};

/** Sprite de objeto de PokéAPI. Los identificadores locales coinciden con los nombres ingleses. */
export const berrySprite = (id: string) =>
  `${ITEM_SPRITES}/${SPRITE_OVERRIDES[id] ?? `${id}-berry`}.png`;
