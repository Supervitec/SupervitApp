import { createSlice } from '@reduxjs/toolkit';

const initialState = {
  isLoading: false,
  theme: 'light', // 'dark' también posible
  modalVisible: false,
  modalType: null,
  errorMessage: null,
  notificationCount: 0, // badges en UI
};

const uiSlice = createSlice({
  name: 'ui',
  initialState,
  reducers: {
    setLoading: (state, action) => {
      state.isLoading = action.payload;
    },
    toggleTheme: (state) => {
      state.theme = state.theme === 'light' ? 'dark' : 'light';
    },
    showModal: (state, action) => {
      state.modalVisible = true;
      state.modalType = action.payload; // Ej: 'alert', 'confirm', etc.
    },
    hideModal: (state) => {
      state.modalVisible = false;
      state.modalType = null;
    },
    setErrorMessage: (state, action) => {
      state.errorMessage = action.payload; // Texto de error
    },
    clearErrorMessage: (state) => {
      state.errorMessage = null;
    },
    incrementNotification: (state) => {
      state.notificationCount += 1;
    },
    clearNotifications: (state) => {
      state.notificationCount = 0;
    },
  },
});

export const {
  setLoading,
  toggleTheme,
  showModal,
  hideModal,
  setErrorMessage,
  clearErrorMessage,
  incrementNotification,
  clearNotifications,
} = uiSlice.actions;

export default uiSlice.reducer;
