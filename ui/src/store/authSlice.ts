import { createSlice, type PayloadAction } from "@reduxjs/toolkit"

export const TOKEN_KEY = "ims.token"

interface AuthState {
  token: string | null
}

const authSlice = createSlice({
  name: "auth",
  initialState: { token: localStorage.getItem(TOKEN_KEY) } as AuthState,
  reducers: {
    setToken(state, action: PayloadAction<string>) {
      state.token = action.payload
      localStorage.setItem(TOKEN_KEY, action.payload)
    },
    clearToken(state) {
      state.token = null
      localStorage.removeItem(TOKEN_KEY)
    },
  },
})

export const { setToken, clearToken } = authSlice.actions
export default authSlice.reducer
