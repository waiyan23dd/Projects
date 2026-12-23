import { configureStore } from "@reduxjs/toolkit";

import AuthReducer from "../reducers/AuthSlice";
import BookingReducer from "../reducers/BookingSlice";
import FareReducer from "../reducers/FareSlice";
import paymentReducer from "../reducers/PaymentSlice";

const store = configureStore({
    reducer: {
        auth: AuthReducer,
        booking: BookingReducer,
        fare: FareReducer,
        payment: paymentReducer,
    },
    middleware: (getDefaultMiddleware) =>
        getDefaultMiddleware({
            serializableCheck: {
                warnAfter: 100,
            },
        }),
});

export default store;