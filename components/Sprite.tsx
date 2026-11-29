import { SPRITE, BRAND_SPRITE } from './sprite';
export function Sprite() {
  return (<svg width="0" height="0" style={{ position: 'absolute' }} aria-hidden="true" focusable="false"
    dangerouslySetInnerHTML={{ __html: SPRITE + BRAND_SPRITE.replace(/^/, '<defs>').replace(/$/, '</defs>') }} />);
}
