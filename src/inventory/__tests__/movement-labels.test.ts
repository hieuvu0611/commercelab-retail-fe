import { MOVEMENT_TYPES } from '@/types/inventory'
import { movementLabel } from '../scope'

const SERVICE_TYPES = [
  'OPENING',
  'RESERVE',
  'COMMIT',
  'RELEASE',
  'HANDOVER',
  'RETURN_RECEIVE',
  'QC_PASS',
  'ADJUST',
  'PO_RECEIVE_GOOD',
  'PO_RECEIVE_DAMAGED',
  'SUPPLIER_RETURN',
  'TRANSFER_OUT',
  'TRANSFER_IN_GOOD',
  'TRANSFER_IN_DAMAGED',
]

describe('stock movement labels', () => {
  it('knows every movement type of the inventory service', () => {
    expect([...MOVEMENT_TYPES]).toEqual(SERVICE_TYPES)
    for (const type of MOVEMENT_TYPES) expect(movementLabel(type)).toBeTruthy()
  })
})
