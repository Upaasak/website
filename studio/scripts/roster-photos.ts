// 2026-11-15: member icons. Uploads assets/people/<post>.jpg as each member's photo.
// Run from studio/:  npx sanity exec scripts/roster-photos.ts --with-user-token
import {createReadStream} from 'node:fs'
import {resolve} from 'node:path'
import {getCliClient} from 'sanity/cli'

const client = getCliClient({apiVersion: '2025-02-19'}).withConfig({useCdn: false})
const DIR = resolve(process.cwd(), '..', 'assets', 'people')

// person id, image file, alt text
const PHOTOS: [string, string, string][] = [
  ['person-1', 'senex.jpg', 'Senex: an engraving of an elder holding stone tablets under a stormy sky'],
  ['person-2', 'protagonist.jpg', 'Protagonist: a figure rising through dark clouds toward a burst of light'],
  ['person-3', 'jester.jpg', 'Jester: a court jester in red slumped in a chair'],
  ['person-4', 'usurper.jpg', 'Usurper: a woodcut of a crowned king deep in thought'],
  ['person-5', 'scapegoat.jpg', 'Scapegoat: a white lamb before a red sun, surrounded by wolves'],
]

async function main() {
  for (const [id, file, alt] of PHOTOS) {
    const asset = await client.assets.upload('image', createReadStream(resolve(DIR, file)), {filename: file})
    await client.patch(id).set({photo: {_type: 'figure', alt, asset: {_type: 'reference', _ref: asset._id}}}).commit()
    console.log(`${id}: ${file}`)
  }
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})
