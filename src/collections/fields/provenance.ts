import type { Field } from 'payload'
import { CONFIDENCE_OPTIONS } from '@/lib/constants'

export function provenanceField(): Field {
  return {
    name: 'provenance',
    type: 'group',
    admin: {
      description: 'Origin and verification level for catalog metadata.',
    },
    fields: [
      {
        name: 'sourceName',
        type: 'text',
        index: true,
        admin: {
          placeholder: 'e.g. cpdl, wikidata, manual',
        },
      },
      {
        name: 'sourceExternalId',
        type: 'text',
        index: true,
      },
      {
        name: 'sourceUrl',
        type: 'text',
      },
      {
        name: 'confidenceStatus',
        type: 'select',
        defaultValue: 'sourced',
        options: [...CONFIDENCE_OPTIONS],
        index: true,
      },
      {
        name: 'importBatch',
        type: 'text',
        index: true,
      },
    ],
  }
}
