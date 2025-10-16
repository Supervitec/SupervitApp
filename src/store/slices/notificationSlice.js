import { createSlice } from '@reduxjs/toolkit';

const initialState = {
  notifications: [], // array de notificaciones recibidas
  lastNotification: null,
  isFetching: false,
  error: null,
  badgeCount: 0,
};

const notificationSlice = createSlice({
  name: 'notification',
  initialState,
  reducers: {
    addNotification: (state, action) => {
      state.notifications.push(action.payload);
      state.lastNotification = action.payload;
      state.badgeCount += 1;
    },
    clearNotifications: (state) => {
      state.notifications = [];
      state.badgeCount = 0;
    },
    setFetching: (state, action) => {
      state.isFetching = action.payload;
    },
    setError: (state, action) => {
      state.error = action.payload;
    },
    resetError: (state) => {
      state.error = null;
    },
    setBadgeCount: (state, action) => {
      state.badgeCount = action.payload;
    },
  },
});

export const {
  addNotification,
  clearNotifications,
  setFetching,
  setError,
  resetError,
  setBadgeCount,
} = notificationSlice.actions;

export default notificationSlice.reducer;
