import { configureStore, combineReducers } from "@reduxjs/toolkit";
import authReducer from "../reducers/authReducer";
import bookingsReducer from "../reducers/bookingsReducer";
import customersReducer from "../reducers/customersReducer";
import driversReducer from "../reducers/driversReducer";
import vehiclesReducer from "../reducers/vehiclesReducer";
import vehicleQueueReducer from "../reducers/vehicleQueueReducer";
import tripsReducer from "../reducers/tripsReducer";
import paymentsReducer from "../reducers/paymentsReducer";
import faresReducer from "../reducers/faresReducer";
import notificationsReducer from "../reducers/notificationsReducer";

// Keep all operational data under state.gate while separating each domain reducer.
const gateReducer = combineReducers({
  bookings: bookingsReducer,
  customers: customersReducer,
  drivers: driversReducer,
  vehicles: vehiclesReducer,
  queues: vehicleQueueReducer,
  trips: tripsReducer,
  payments: paymentsReducer,
  fares: faresReducer,
  notifications: notificationsReducer
});

export const store = configureStore({
  reducer: {
    auth: authReducer,
    gate: gateReducer
  }
});

export default store;
