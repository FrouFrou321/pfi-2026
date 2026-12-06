import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = fileURLToPath(new URL('.', import.meta.url));

export const FOLDERS = {
    ROOT: join(__dirname, '..'),
    TMP: join(__dirname, '..', '..', 'tmp'),
    PUBLIC: join(__dirname, '..', '..', 'public'),
    SRC: join(__dirname, '..', '..', 'src'),
};
