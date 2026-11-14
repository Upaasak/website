// One-off (2026-11-15): take every "join the lab" reference off the published site.
// Run from studio/:  npx sanity exec scripts/remove-join.ts --with-user-token
//
// Nothing is deleted for good: the intake post, the Join page text and the open positions are
// unpublished (kept as drafts), so they can be republished from the dashboard later.
import {getCliClient} from 'sanity/cli'

const client = getCliClient({apiVersion: '2025-02-19'}).withConfig({perspective: 'raw', useCdn: false})

async function unpublish(id: string) {
  const doc = await client.getDocument(id)
  if (!doc) return console.log(`skip ${id}: not published`)
  const {_rev, _createdAt, _updatedAt, ...rest} = doc
  await client.transaction().createIfNotExists({...rest, _id: `drafts.${id}`}).delete(id).commit()
  console.log(`unpublished ${id} (kept as draft)`)
}

async function main() {
  const tx = client.transaction()
  // Home: drop the "JOIN THE LAB" button and the "Join the lab / open positions" block.
  tx.patch('page-home', (p) => p.unset(['sections[_key=="k1"].links[href=="join.html"]', 'sections[key=="join"]']))
  // Projects: reword the queue line, drop the "Claim a block" box.
  tx.patch('page-projects', (p) =>
    p
      .set({'sections[key=="queue"].body': 'Proposed blocks with a written spec and no owner yet.'})
      .unset(['sections[key=="cta"]']),
  )
  // Research: drop the "Want one of these areas to be yours? / Join the lab" box.
  tx.patch('page-research', (p) => p.unset(['sections[key=="cta"]']))
  // Publications: the curriculum entry linked to the Join page.
  tx.patch('pub-3', (p) => p.unset(['url']))
  // The intake switch no longer shows anything; leave it off.
  tx.patch('siteSettings', (p) => p.set({intakeOpen: false}))
  await tx.commit()
  console.log('patched page-home, page-projects, page-research, pub-3, siteSettings')

  const positions: string[] = await client.fetch('*[_type == "openPosition" && !(_id in path("drafts.**"))]._id')
  for (const id of ['post-3', 'page-join', ...positions]) await unpublish(id)
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})
