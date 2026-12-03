// File name of the local copy of one Google Fonts stylesheet URL.
import {createHash} from 'node:crypto'

export const fontSheet = (url) => createHash('sha1').update(url.replace(/&amp;/g, '&')).digest('hex').slice(0, 10) + '.css'
