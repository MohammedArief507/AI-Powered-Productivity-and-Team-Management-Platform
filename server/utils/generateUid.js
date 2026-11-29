import { randomInt } from 'crypto';

const CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

const generateUid = () => {
  let code = '';
  for (let i = 0; i < 6; i++) {
    code += CHARS[randomInt(CHARS.length)];
  }
  return `UH-${code}`;
};

export default generateUid;