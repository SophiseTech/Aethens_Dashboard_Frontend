
import sessionService from "@/services/Session"
import centersStore from "@stores/CentersStore"
import slotStore from "@stores/SlotStore"
import userStore from "@stores/UserStore"
import handleInternalError from "@utils/handleInternalError"
import handleSuccess from "@utils/handleSuccess"
import { notification } from "antd"
import { create } from "zustand"

const SessionStore = create((set, get) => ({
  availableSessions: [],
  loading: false,
  sessions: [],
  allocationHistory: [],
  loadingHistory: false,
  batchCapacity: [],
  loadingBatchCapacity: false,
  getBatchCapacity: async () => {
    try {
      set({ loadingBatchCapacity: true })
      const data = await sessionService.getBatchCapacity()
      set({ batchCapacity: data || [] })
      return data
    } catch (error) {
      handleInternalError(error)
    } finally {
      set({ loadingBatchCapacity: false })
    }
  },
  getAllocationHistory: async (studentId) => {
    try {
      set({ loadingHistory: true })
      const data = await sessionService.getAllocationHistory(studentId)
      set({ allocationHistory: data || [] })
      return data
    } catch (error) {
      handleInternalError(error)
    } finally {
      set({ loadingHistory: false })
    }
  },
  getAllSessions: async (date) => {
    try {
      set({ loading: true })
      const data = await sessionService.getAllSessions(date)
      set({ sessions: data })
      return data
    } catch (error) {
      handleInternalError(error)
    } finally {
      set({ loading: false })
    }
  },
  getAvailableSessions: async (date, center_id, sessionDisabledModule, onlyAvailable = true) => {
    try {
      set({ loading: true })
      let effectiveCenterId = center_id
      if (!effectiveCenterId) {
        const { user } = userStore.getState()
        const { selectedCenter } = centersStore.getState()
        if ((user?.role === 'admin' || user?.role === 'operations_manager') && selectedCenter) {
          effectiveCenterId = selectedCenter
        }
      }
      const { data } = await sessionService.getAvailableSessionByDate(date, effectiveCenterId, sessionDisabledModule, onlyAvailable)
      set({ availableSessions: data })
    } catch (error) {
      handleInternalError(error)
    } finally {
      set({ loading: false })
    }
  },
  bookSession: async (data) => {
    try {
      set({ loading: true })
      console.log(data);

      if (!data || !data.sessions) throw new Error("Bad Data")
      const slots = await sessionService.bookSession(data)
      const { slots: prevSlots } = slotStore.getState()
      slotStore.setState({ slots: [...prevSlots, ...slots] })
      handleSuccess("Slot(s) booked succesfully.")
    } catch (error) {
      handleInternalError(error)
    } finally {
      set({ loading: false })
    }
  },
  bookAdditionalSession: async (data) => {
    try {
      set({ loading: true })
      console.log(data);

      if (!data || !data.sessions) throw new Error("Bad Data")
      const slots = await sessionService.bookAdditionalSession(data)
      const { slots: prevSlots } = slotStore.getState()
      slotStore.setState({ slots: [...prevSlots, ...slots] })
      handleSuccess("Slot(s) booked succesfully.")
    } catch (error) {
      handleInternalError(error)
    } finally {
      set({ loading: false })
    }
  }
}))

export default SessionStore