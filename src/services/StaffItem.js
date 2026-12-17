import { get, post, patch, del } from "@utils/Requests"

// Errors are not swallowed here: the store decides how to report them.
class StaffItemService {
  async listTypes() {
    const response = await get('/v2/staff-items/types')
    return response?.data ?? []
  }

  async listForStaff(staffId) {
    const response = await get(`/v2/staff-items/staff/${staffId}`)
    return response?.data ?? { staff: null, items: [] }
  }

  assign(staffId, payload) {
    return post(`/v2/staff-items/staff/${staffId}`, payload)
  }

  update(id, payload) {
    return patch(`/v2/staff-items/${id}`, payload)
  }

  markReturned(id, payload) {
    return post(`/v2/staff-items/${id}/return`, payload)
  }

  reopen(id) {
    return post(`/v2/staff-items/${id}/reopen`, {})
  }

  remove(id) {
    return del(`/v2/staff-items/${id}`)
  }
}

const staffItemService = new StaffItemService()
export default staffItemService
