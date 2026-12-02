import authService from "@/services/Auth";
import userService from "@/services/User";
import { create } from "zustand";
import handleInternalError from "@utils/handleInternalError";
import { ROLES } from "@utils/constants";
import studentStore from "@stores/StudentStore";

const userStore = create((set, get) => ({
  user: null,
  // { action: scope } from the server (server/lib/rbac.js) — read via hooks/useCan
  permissions: {},
  loading: false,
  authLoading: true,
  submitLoading: false,
  isAuthenticated: false,
  summary: {},
  // Filters of the last getSummary call, so the "Enrolled Students" list matches the count
  summaryFilters: null,
  // Set on every successful login; the convocation popup (hooks/useConvocationPopup) reads it
  convocationPopupOpen: false,
  login: async ({ email, password }) => {
    try {
      if (!email || !password) throw new Error("Please provide username or password")
      set({ loading: true })
      const { user, token, permissions } = await authService.Login({ email, password })
      localStorage.setItem('jwt_token', token);
      set({ user: user, permissions, isAuthenticated: true, convocationPopupOpen: true })
    } catch (error) {
      throw new Error(error)
    } finally {
      set({ loading: false })
    }
  },
  checkAuth: async () => {
    try {
      set({ authLoading: true })
      const { user, loggedIn, permissions } = await authService.checkAuth()
      set({ user: user, permissions: permissions || {}, isAuthenticated: loggedIn })
      if (user.role === ROLES.STUDENT) {
        studentStore.getState().setActiveStudent(user)
      }
    } catch (error) {
      set({ user: null, permissions: {}, isAuthenticated: false })
      console.error('Failed to check authentication:', error);
    } finally {
      set({ authLoading: false })
    }
  },
  // Must NOT touch push: don't call subscription.unsubscribe() or remove the server
  // link. The browser's push endpoint is shared by every account that has logged in
  // here, and each keeps receiving (labelled by account) after logging out.
  closeConvocationPopup: () => set({ convocationPopupOpen: false }),
  logOut: async () => {
    localStorage.removeItem("jwt_token")
    set({
      user: null,
      permissions: {},
      isAuthenticated: false
    })
  },
  getSummary: async (filters) => {
    try {
      set({ loading: true, summaryFilters: filters })
      const data = await userService.getSummary(filters)
      set({
        summary: data
      })
    } catch (error) {
      handleInternalError(error)
    } finally {
      set({ loading: false })
    }
  },
  // Paged list of the students counted in the summary. Kept out of the shared
  // loading flag — the caller (useEnrolledStudents) tracks its own loading state.
  getSummaryStudents: async (params) => {
    return userService.getSummaryStudents(params)
  }
}))

export default userStore