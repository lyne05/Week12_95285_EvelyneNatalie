import { createSlice } from "@reduxjs/toolkit";

type NotificationStatsState = {
  firestoreSuccess: number;
  firestoreFailed: number;
  fcmSuccess: number;
  fcmFailed: number;
};

const initialState: NotificationStatsState = {
  firestoreSuccess: 0,
  firestoreFailed: 0,
  fcmSuccess: 0,
  fcmFailed: 0,
};

const notificationStatsSlice = createSlice({
  name: "notificationStats",
  initialState,
  reducers: {
    addFirestoreSuccess(state) {
      state.firestoreSuccess += 1;
    },
    addFirestoreFailed(state) {
      state.firestoreFailed += 1;
    },
    addFcmSuccess(state) {
      state.fcmSuccess += 1;
    },
    addFcmFailed(state) {
      state.fcmFailed += 1;
    },
  },
});

export const {
  addFirestoreSuccess,
  addFirestoreFailed,
  addFcmSuccess,
  addFcmFailed,
} = notificationStatsSlice.actions;

export default notificationStatsSlice.reducer;
