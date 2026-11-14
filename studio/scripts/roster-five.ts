// 2026-11-15: the lab roster is five members, each holding one post.
// Run from studio/:  npx sanity exec scripts/roster-five.ts --with-user-token
// The old placeholder people (person-6 … person-10) are unpublished and kept as drafts.
import {getCliClient} from 'sanity/cli'

const client = getCliClient({apiVersion: '2025-02-19'}).withConfig({perspective: 'raw', useCdn: false})

// [post, member name]
const ROSTER = [
  ['SENEX', 'Whistleblower'],
  ['PROTAGONIST', 'FastTrack'],
  ['JESTER', 'NimbleNova'],
  ['USURPER', 'GrandPrix'],
  ['SCAPEGOAT', 'ZoomTrail'],
]

async function main() {
  const tx = client.transaction()
  ROSTER.forEach(([post, name], i) => {
    tx.createOrReplace({_id: `person-${i + 1}`, _type: 'person', name, status: 'member', tag: post, order: i + 1})
  })
  tx.patch('siteSettings', (p) => p.set({'statusPanel[_key=="k1"].value': '5 ACTIVE'}))
  tx.patch('page-people', (p) =>
    p
      .set({intro: 'Five members, five posts. Every block has exactly one owner and one reviewer, and the two are never the same person.'})
      .unset(['sections[key=="notice"]', 'sections[key=="alumni"]']),
  )
  tx.patch('post-5', (p) => p.set({title: 'Whistleblower starts with five members and one board'}))
  await tx.commit()
  console.log('roster set:', ROSTER.map(([post, name]) => `${name} (${post})`).join(', '))

  for (let n = 6; n <= 10; n++) {
    const id = `person-${n}`
    const doc = await client.getDocument(id)
    if (!doc) continue
    const {_rev, _createdAt, _updatedAt, ...rest} = doc
    await client.transaction().createIfNotExists({...rest, _id: `drafts.${id}`}).delete(id).commit()
    console.log(`unpublished ${id} (kept as draft)`)
  }
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})
