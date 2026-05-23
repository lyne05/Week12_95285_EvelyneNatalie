import { combineReducers } from "@reduxjs/toolkit";
import notificationStatsReducer from "./notificationStats.slice";

const rootReducer = combineReducers({
  notificationStats: notificationStatsReducer,
});

export default rootReducer;
