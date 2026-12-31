// Opens the Kitchen's solid room for tests in Node, as the browser does while it loads.
import fs from 'node:fs'
import {openSolid} from '../ridgeline/app/roomsolid.js'
const b=fs.readFileSync(new URL('../ridgeline/app/kitchen-solid.bin',import.meta.url));openSolid(b.buffer.slice(b.byteOffset,b.byteOffset+b.length))
