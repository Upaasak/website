import {defineField, defineType} from 'sanity'
import {figure, keyValue, link, pageSection} from './objects'
import {pageCopy} from './pageCopy'
import {person} from './person'
import {post} from './post'
import {project, queueItem} from './project'
import {publication} from './publication'
import {researchArea} from './researchArea'
import {siteSettings} from './siteSettings'

// A recruiting role. Retired 2026-11-15 (no longer shown on the site); kept so old drafts open.
const openPosition = defineType({
  name: 'openPosition',
  title: 'Open position',
  type: 'document',
  fields: [
    defineField({name: 'role', type: 'string', validation: (r) => r.required()}),
    defineField({name: 'slots', type: 'string', description: 'e.g. 3 SLOTS, FILLED'}),
    defineField({name: 'filled', type: 'boolean', initialValue: false}),
    defineField({name: 'order', type: 'number'}),
  ],
  orderings: [{title: 'Display order', name: 'order', by: [{field: 'order', direction: 'asc'}]}],
  preview: {select: {title: 'role', subtitle: 'slots'}},
})

export const SINGLETONS = new Set(['siteSettings', 'pageCopy'])

export const schemaTypes = [
  link,
  figure,
  keyValue,
  pageSection,
  siteSettings,
  pageCopy,
  post,
  project,
  queueItem,
  publication,
  person,
  researchArea,
  openPosition,
]
