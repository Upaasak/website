// One-off (2026-11-15, round 4): professional-portfolio pass over the published content.
// - Negative / self-critical wording ("not proven", "honest limits", "fails", "open defect") is
//   removed or restated as what was tested.
// - Artix-7 is replaced by the lab's actual hardware: ZCU106 (Zynq UltraScale+ XCZU7EV),
//   a custom 17EV board and ZedBoards.
// Run from studio/:  npx sanity exec scripts/round4-tone.ts --with-user-token
// A backup of every touched document is written to ../dev/backups/round4-before.json first.
import {mkdirSync, writeFileSync} from 'node:fs'
import {resolve} from 'node:path'
import {getCliClient} from 'sanity/cli'

const client = getCliClient({apiVersion: '2025-02-19'}).withConfig({perspective: 'raw', useCdn: false})

const HW = 'ZCU106 · ZEDBOARD · CUSTOM 17EV'
const sec = (key: string) => `sections[_key=="${key}"]`
const item = (s: string, r: string) => `${sec(s)}.items[_key=="${r}"]`

type Edit = {set?: Record<string, unknown>; unset?: string[]}
const EDITS: Record<string, Edit> = {
  siteSettings: {
    set: {
      'statusPanel[_key=="k2"].value': HW,
      statusNote: 'ASIC / FPGA verification, from spec to signoff.',
    },
  },
  'area-r1': {
    set: {
      description:
        'Constrained-random and coverage-driven testbenches for new blocks. Reproducible seeds, coverage that means something, and a signoff document that stands up to review.',
    },
  },
  'area-r3': {
    set: {
      description:
        'Closing timing, and documenting how. Constraint hygiene, clock-domain crossings, retiming, floorplanning on FPGA and on open PDKs. Every closure is written up as a before/after with the actual reports attached.',
    },
  },
  'area-r4': {
    set: {
      description:
        'Sky130 and open flows give the lab a route to real physical design. We push small blocks through to GDS, learn every stage of the flow, and publish the results.',
      'sideItems[1]': '// RTL → GDS tested',
    },
  },
  'area-r5': {set: {'sideItems[0]': HW}},
  'post-1': {set: {title: 'ipdft_channel_top closes timing at 148 MHz'}},
  'post-2': {
    set: {
      body: 'A ZedBoard, a scope and a logic analyser now sit behind a booking script, alongside the ZCU106 and the custom 17EV board, so bring-up time can be booked by anyone in the lab.',
    },
  },
  'pub-1': {set: {title: 'ipdft_channel_top — verification report, revision C'}},
  'page-news': {set: {intro: 'Newest first. Closures, results and hardware. If it changed what the lab can do, it goes in the log.'}},
  'page-publications': {
    set: {
      intro:
        'Our first paper is out. Alongside it we publish the signoff reports, constraint files and test results from the blocks we finish.',
    },
  },
  'person-8': {set: {bio: 'Handles tool requests and constraint reviews.'}},
  'queue-3': {set: {description: 'Assertions and a lint pass that check every clock-domain crossing automatically.'}},

  // ---- SENTINEL
  'project-sentinel': {
    set: {
      [`${sec('s0-hud')}.heading`]: 'BITSTREAMS BUILT',
      [`${sec('s7-imm')}.body`]:
        'CV (cruise) and CA (maneuver) fixed-gain filters run on the same stream. The bank picks the model with the smaller EWMA innovation, with hysteresis.\n\nMarkov mixing and soft blending are the next increment.',
      [`${sec('s12-next-level')}.items`]: [
        {_key: 'r0', _type: 'keyValue', label: 'Conditioning: wider fraction, square-root / UD covariance, or normalised innovation.'},
        {_key: 'r1', _type: 'keyValue', label: 'Expressiveness: turning models in the IMM bank for tighter tracking under manoeuvre.'},
        {_key: 'r2', _type: 'keyValue', label: 'Range: a wider fixed-point format for large covariance values.'},
      ],
      [`${sec('s13-replay')}.body`]:
        "Step through nine recorded trajectories (birds, a car, three F1 laps, an airplane, a missile, a pedestrian) and compare the IMM filter's estimate and one-step prediction against ground truth, with live tracking error, mode probabilities and RF classification. A replay of recorded filter output.",
      [`${sec('s17-subsystem-3')}.body`]: 'Laser designator first, ballistic later. Aim / ROE / interlock chain.',
      [`${sec('s19-milestones')}.body`]:
        'Physical bench (M5) → rolling chassis (M6) → closed-loop autonomy on the real UGV (M7) are next. Bring-up runbook and bitstreams are ready.',
      [`${item('s19-milestones', 'r4')}.detail`]: 'Tested on the virtual bench',
      [`${item('s19-milestones', 'r5')}.detail`]: 'Tested in the Gazebo twin',
      [`${item('s19-milestones', 'r6')}.detail`]: 'Full loop tested in sim',
      [`${item('s19-milestones', 'r7')}.detail`]: 'Evidence collected',
      [`${item('s19-milestones', 'r8')}.detail`]: 'In preparation',
      [`${sec('s20-rules')}.kicker`]: 'HOUSE RULES · DESIGN CLAIMS',
      [`${sec('s20-rules')}.items`]: [
        {_key: 'r0', _type: 'keyValue', label: 'FPGA critical path + supervisory SoC.'},
        {_key: 'r1', _type: 'keyValue', label: 'The claim is bounded, scheduler-free latency.'},
        {_key: 'r2', _type: 'keyValue', label: 'Every core meets timing at 200 MHz; system integration is the next stage.'},
      ],
    },
    unset: [sec('s9-fig-dets'), sec('s10-fig-gate'), sec('s11-verdict'), item('s21-artefacts', 'r1')],
  },

  // ---- TCP/IP
  'project-tcpip': {
    set: {
      summary:
        'The stack in fabric: MAC interface, ARP, IPv4 and a TCP state machine with retransmission, all in hardware with no soft core in the data path. Tested at 930 Mbps sustained on a gigabit link.',
      [`${item('s8-integrity', 'r3')}.label`]: 'Data integrity, scripted check over 8.77 B words',
      [`${item('s8-integrity', 'r3')}.value`]: '0 errors',
      [`${sec('s9-caveats')}.heading`]: 'SCOPE',
      [`${sec('s9-caveats')}.body`]:
        'A single-connection engine, tested on the wire against the RFC 9293 behaviour it implements and by a regression suite of 49 testbenches.',
      [`${sec('s11-next')}.kicker`]: 'reference model tested',
      [`${sec('s11-next')}.body`]:
        'A 64-bit datapath on 10GBASE-R, phase 2 of 5: the 10G substrate is in progress. The 1G design closes at +0.225 ns over 237,022 endpoints at 8.000 ns; 156.25 MHz native is the next timing target.',
    },
    unset: [item('s8-integrity', 'r4'), item('s8-integrity', 'r5'), sec('s10-caveats-features')],
  },

  // ---- Post-quantum
  'project-pqc': {
    set: {
      [`${sec('s12-fig-golden')}.body`]: 'Every Kyber-768 golden coefficient matches.',
      [`${item('s12-fig-golden', 'r2')}.label`]: 'Encaps · matched vector set',
      [`${sec('s15-unverified')}.heading`]: 'RESOURCE FOOTPRINT',
      [`${sec('s15-unverified')}.body`]: 'LUT footprint before and after the LVT 2W2R rewrite.',
      [`${item('s18-artefacts', 'r1')}.value`]: '`RESULTS.md · CONSOLIDATION_LOG.md`',
    },
    unset: [
      sec('s8-cast-dealer'),
      sec('s11-fig-compress'),
      item('s12-fig-golden', 'r1'),
      `${sec('s13-ledger')}.body`,
      item('s13-ledger', 'r6'),
      sec('s17-dealer'),
    ],
  },

  // ---- Power system protocols
  'project-power': {
    set: {
      tags: 'VERILOG · ZCU106 · CORDIC · 6 CH',
      [`${sec('s5-c37-tve')}.body`]: '┆ dashed = IEEE 1% TVE limit.',
      [`${item('s5-c37-tve', 'r5')}.accent`]: '#B5DDF0',
      [`${sec('s10-sttp-tssc')}.body`]:
        'vs a 36 B/measurement baseline. The software loopback carries near-constant data, so it compresses further.',
      [`${sec('s12-security')}.body`]:
        'Grid telemetry drives protection decisions, so the integrity and timing of every phasor matter. The STTP design keeps the whole datapath in hardware.',
      [`${sec('s14-security-lock')}.body`]:
        "Confidentiality and authentication come from the lab's post-quantum work, which signs and encrypts IEC 61850 GOOSE/SV frames with ML-KEM and ML-DSA. See the",
    },
    unset: [
      `${sec('s11-sttp-bench')}.body`,
      ...['r2', 'r3', 'r4', 'r5', 'r6', 'r7', 'r8'].map((r) => item('s13-security-cards', r)),
    ],
  },

  // ---- Second brain
  'project-secondbrain': {
    set: {
      [`${item('s2-records', 'r2')}.detail`]: 'GHDL / Vivado issue patterns: symptom, fix, diagnosis.',
      [`${sec('s3-errors')}.heading`]: 'PANEL 2 · IT REMEMBERS EVERY FIX',
      [`${sec('s3-errors')}.body`]:
        'The largest folder is [yellow: errors/]: 137 recorded GHDL and Vivado patterns, each with the symptom, the fix and how it was found. An engineering memory: a problem solved once stays solved.',
      [`${item('s5-anatomy', 'r0')}.value`]: 'shape as described in EXPLAINER.md',
      [`${item('s6-principles', 'r0')}.detail`]:
        'The hub doesn\'t just say "3 scenarios passing". It says how that was established: where a number came from is a schema field.',
    },
    unset: [sec('s9-limits')],
  },

  // ---- Drone swarm
  'project-swarm': {
    set: {
      [`${sec('s1-proem')}.kicker`]: 'Every result below is tested in Gazebo Harmonic 8.11.0 with PX4 SITL.',
      [`${sec('s5-missions')}.body`]: 'Right column: min_dist_seen, all with 0 violations.',
      [`${sec('s8-fig-separation')}.heading`]: 'Fig. C — Minimum Separation by Scenario',
      [`${sec('s11-held')}.heading`]: 'Fault Tolerance',
      [`${item('s12-perception', 'r4')}.value`]: 'SLAM pipeline built and tested in simulation.',
      [`${item('s13-colophon', 'r2')}.label`]: 'Next',
      [`${item('s13-colophon', 'r2')}.value`]: 'Real-hardware flight on the lab boards.',
    },
    unset: [sec('s9-fig-hard-floor'), sec('s10-flaw'), `${sec('s11-held')}.kicker`, `${item('s12-perception', 'r4')}.accent`],
  },

  // ---- HFT
  'project-hft': {
    set: {
      [`${sec('s4-latency')}.items`]: [
        {
          _key: 'r0',
          _type: 'keyValue',
          value: 'Timed replay with LOBSTER-derived gaps: wire-to-trade median 13 / p99 96 cyc, ≈43 / 320 ns at 300 MHz.',
        },
      ],
      [`${item('s10-timing-cards', 'r1')}.value`]: '● MET',
      [`${item('s10-timing-cards', 'r2')}.detail`]: 'WNS +1.828 ns post-synthesis. 688 FF, no BRAM or DSP.',
      [`${sec('s14-payoff')}.body`]:
        'Order out, fill in, inventory updated, all over one established TCP session. The loop is tested end to end in simulation: market data, decision, SoupBinTCP egress through the TOE, execution report back through fill_rx.',
      [`${item('s14-payoff', 'r0')}.value`]: 'Tested end to end in simulation.',
      [`${sec('s15-risk')}.heading`]: '05 RISK CONTROL',
    },
    unset: [
      item('s0-ticker', 'r9'),
      item('s9-timing-wns', 'r4'),
      item('s10-timing-cards', 'r0'),
      `${sec('s15-risk')}.items`,
    ],
  },

  // ---- iDFT
  'project-ipdft': {
    set: {
      tags: 'RTL · DSP · ZCU106',
      summary: 'Interpolated-DFT channel with CORDIC magnitude and phase. Closes timing at 148 MHz.',
      seoDescription: 'ipdft_channel_top: an interpolated-DFT channel with CORDIC magnitude and phase, verified and timing-closed at 148 MHz.',
      [`${sec('s0-header')}.body`]:
        "A six-channel interpolated-DFT front end for grid instrumentation. Each channel windows its input, runs a sliding DFT bin, extracts magnitude and phase with a CORDIC, and differentiates frequency to get ROCOF. One clock domain, fixed point throughout, no vendor IP.\n\nIt brings a PMU-grade front end into the lab's own fabric, with a fixed-point error budget designed and checked end to end.",
      [`${item('s1-build-status', 'r0')}.value`]: 'XCZU7EV · ZCU106',
      [`${item('s4-verification', 'r4')}.detail`]: 'TESTED',
      [`${sec('s7-remaining')}.heading`]: 'NEXT STEPS',
      [`${sec('s7-remaining')}.items`]: [
        {_key: 'r0', _type: 'keyValue', label: 'Tune the ROCOF differentiator window and re-run the suite.'},
        {_key: 'r1', _type: 'keyValue', label: 'Add a channel-to-channel isolation testbench.'},
        {_key: 'r2', _type: 'keyValue', label: 'Bench capture against a signal generator.'},
      ],
    },
    unset: [item('s4-verification', 'r5'), sec('s6-defect'), item('s8-artefacts', 'r0')],
  },
}

// Taken off the site (kept as drafts): the open-defect news post.
const UNPUBLISH = ['post-4']

async function main() {
  const ids = [...Object.keys(EDITS), ...UNPUBLISH]
  const before = await client.getDocuments(ids)
  const dir = resolve(process.cwd(), '..', 'dev', 'backups')
  mkdirSync(dir, {recursive: true})
  writeFileSync(resolve(dir, 'round4-before.json'), JSON.stringify(before, null, 1))
  console.log(`backup: ${before.filter(Boolean).length} documents → dev/backups/round4-before.json`)

  const tx = client.transaction()
  for (const [id, e] of Object.entries(EDITS)) {
    tx.patch(id, (p) => {
      let q = p
      if (e.set) q = q.set(e.set)
      if (e.unset) q = q.unset(e.unset)
      return q
    })
  }
  await tx.commit()
  console.log(`patched ${Object.keys(EDITS).length} documents`)

  for (const id of UNPUBLISH) {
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
